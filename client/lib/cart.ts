import { useMutation } from "lakebed/client";
import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { CartLine } from "../../shared/types";
import { parseHarga } from "./format";
import { lakebed } from "./lakebed";
import { useActiveStoreId } from "./store";

// Shared UI state for cart drawer (module-level so every useCart() sees the same value).
let cartOpenState = false;
const cartOpenListeners = new Set<(open: boolean) => void>();

function setCartOpenState(open: boolean) {
  cartOpenState = open;
  for (const listener of cartOpenListeners) {
    listener(open);
  }
}

function useCartOpen() {
  const [open, setOpen] = useState(cartOpenState);
  useEffect(() => {
    cartOpenListeners.add(setOpen);
    setOpen(cartOpenState);
    return () => {
      cartOpenListeners.delete(setOpen);
    };
  }, []);
  return open;
}

// ---------------------------------------------------------------------------
// Optimistic cart overlay.
//
// Every plus/minus tap used to wait for a full roundtrip (mutation -> server
// re-runs cartItems -> result pushed back), which feels laggy. Instead we keep
// a module-level overlay of in-flight changes: the UI shows server data +
// pending patches immediately, then drops each patch once the server push
// for that mutation lands (inflight reaches 0 and a fresh result arrives).
// ---------------------------------------------------------------------------

type OverlayPatch = {
  itemId: string;
  variantId: string;
  nama: string;
  namaVarian: string;
  harga: string;
  qty: number;
};

const overlayMap = new Map<string, Map<string, OverlayPatch>>();
const inflightMap = new Map<string, Map<string, number>>();

let overlayTick = 0;
const overlayListeners = new Set<() => void>();

function bumpOverlayTick() {
  overlayTick++;
  for (const listener of overlayListeners) {
    listener();
  }
}

function useOverlayTick() {
  const [tick, setTick] = useState(overlayTick);
  useEffect(() => {
    const listener = () => setTick(overlayTick);
    overlayListeners.add(listener);
    setTick(overlayTick);
    return () => {
      overlayListeners.delete(listener);
    };
  }, []);
  return tick;
}

export function useCart() {
  const storeId = useActiveStoreId();
  const storeKey = typeof storeId === "string" ? storeId : null;
  const storeIdArg = storeKey ?? undefined;

  const serverLines = lakebed.useQuery<CartLine[]>(
    "cartItems",
    storeIdArg ? { storeId: storeIdArg } : undefined,
  ) ?? [];
  const addToCartMut = useMutation<
    [
      storeId: string,
      itemId: string,
      variantId: string,
      nama: string,
      namaVarian: string,
      harga: string,
      delta: number,
    ],
    void
  >("addToCart");
  const setCartQtyMut = useMutation<
    [storeId: string, cartId: string, qty: number],
    void
  >("setCartQty");
  const clearCartMut = useMutation<[storeId: string], void>("clearCart");

  const cartOpen = useCartOpen();
  const tick = useOverlayTick();

  const serverQtyRef = useRef<Map<string, number>>(new Map());
  serverQtyRef.current = new Map(serverLines.map((l) => [l.variantId, Number(l.qty)]));

  // Server pushed fresh data. The server is the single source of truth:
  // - in-flight mutations keep their optimistic patch (nothing to correct yet)
  // - settled mutations (inflight === 0) with a server value <= target: drop
  //   the patch, the server number is authoritative
  // - server already ahead of the patch (e.g. commit that lost its ack during
  //   a reconnect): adopt the server number so UI never "pops up" later
  useEffect(() => {
    if (!storeKey) return;
    const patch = overlayMap.get(storeKey);
    const inflight = inflightMap.get(storeKey);
    if (!patch) return;
    const serverQty = new Map(serverLines.map((l) => [l.variantId, Number(l.qty)]));
    let dirty = false;
    for (const [variantId, p] of [...patch.entries()]) {
      const inFlight = inflight?.get(variantId) ?? 0;
      const server = serverQty.get(variantId);
      if (inFlight === 0) {
        if (server === undefined || server <= p.qty) {
          patch.delete(variantId);
        }
      } else if (server !== undefined && server > p.qty) {
        p.qty = server;
      }
      if (patch.size === 0 || inFlight === 0 || (server !== undefined && server > p.qty)) {
        dirty = true;
      }
    }
    if (patch.size === 0) overlayMap.delete(storeKey);
    if (dirty) bumpOverlayTick();
  }, [serverLines, storeKey]);

  const lines = useMemo(() => {
    if (!storeKey) return serverLines;
    const patch = overlayMap.get(storeKey);
    if (!patch) return serverLines;
    const present = new Set<string>();
    const merged = serverLineOf(serverLines, patch, present);
    for (const [variantId, p] of patch) {
      if (p.qty > 0 && !present.has(variantId)) {
        merged.push({
          id: `opt:${variantId}`,
          userId: "",
          storeId: storeKey,
          itemId: p.itemId,
          variantId,
          nama: p.nama,
          namaVarian: p.namaVarian,
          harga: p.harga,
          qty: String(p.qty),
          createdAt: "",
          updatedAt: "",
        });
        present.add(variantId);
      }
    }
    return merged;
  }, [serverLines, storeKey, tick]);

  const total = useMemo(
    () =>
      lines.reduce(
        (sum, line) => sum + parseHarga(line.harga) * Number(line.qty),
        0,
      ),
    [lines],
  );

  const count = useMemo(
    () => lines.reduce((sum, line) => sum + Number(line.qty), 0),
    [lines],
  );

  const qtyByVariant = useMemo(() => {
    const map: Record<string, number> = {};
    for (const line of lines) {
      map[line.variantId] = Number(line.qty);
    }
    return map;
  }, [lines]);

  const add = useCallback(
    async (
      payload: {
        itemId: string;
        variantId: string;
        nama: string;
        namaVarian: string;
        harga: string;
      },
      delta = 1,
    ) => {
      if (!storeId) return;
      const patch = overlayMap.get(storeId) ?? new Map<string, OverlayPatch>();
      if (!overlayMap.has(storeId)) overlayMap.set(storeId, patch);
      const inflight = inflightMap.get(storeId) ?? new Map<string, number>();
      if (!inflightMap.has(storeId)) inflightMap.set(storeId, inflight);

      const base =
        patch.get(payload.variantId)?.qty ??
        serverQtyRef.current.get(payload.variantId) ??
        0;
      const next = base + delta;
      if (next > 0) {
        patch.set(payload.variantId, { ...payload, qty: next });
      } else {
        patch.set(payload.variantId, { ...payload, qty: 0 });
      }
      inflight.set(payload.variantId, (inflight.get(payload.variantId) ?? 0) + 1);
      bumpOverlayTick();

      try {
        await addToCartMut(
          storeId,
          payload.itemId,
          payload.variantId,
          payload.nama,
          payload.namaVarian,
          payload.harga,
          delta,
        );
      } catch {
        const rollback = overlayMap.get(storeId)?.get(payload.variantId);
        if (rollback) {
          rollback.qty -= delta;
          if (rollback.qty <= 0) {
            overlayMap.get(storeId)?.delete(payload.variantId);
          }
          bumpOverlayTick();
        }
      } finally {
        const cur = inflightMap.get(storeId)?.get(payload.variantId) ?? 1;
        if (cur <= 1) {
          inflightMap.get(storeId)?.delete(payload.variantId);
        } else {
          inflightMap.get(storeId)?.set(payload.variantId, cur - 1);
        }
        bumpOverlayTick();
      }
    },
    [addToCartMut, storeId],
  );

  const setQty = useCallback(
    async (cartId: string, qty: number) => {
      if (!storeId) return;
      await setCartQtyMut(storeId, cartId, qty);
    },
    [setCartQtyMut, storeId],
  );

  const clear = useCallback(async () => {
    if (!storeId) return;
    overlayMap.delete(storeId);
    inflightMap.delete(storeId);
    bumpOverlayTick();
    await clearCartMut(storeId);
  }, [clearCartMut, storeId]);

  return {
    lines,
    count,
    total,
    qtyByVariant,
    add,
    setQty,
    clear,
    cartOpen,
    openCart: () => setCartOpenState(true),
    closeCart: () => setCartOpenState(false),
    storeId,
  };
}

function serverLineOf(
  serverLines: CartLine[],
  patch: Map<string, OverlayPatch>,
  present: Set<string>,
): CartLine[] {
  return serverLines.map((line) => {
    present.add(line.variantId);
    const p = patch.get(line.variantId);
    return p ? { ...line, qty: String(p.qty) } : line;
  });
}
