import { capsule, endpoint, id, json, mutation, query, string, table } from "lakebed/server";

function requireAuth(ctx: {
  auth: { isGuest: boolean; isAuthenticated?: boolean; userId: string };
}) {
  if (ctx.auth.isGuest || ctx.auth.isAuthenticated === false) {
    return false;
  }
  return true;
}

function randomInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function membership(
  ctx: {
    auth: { userId: string };
    db: {
      members: {
        withIndex: (
          name: string,
          fn: (q: { eq: (f: string, v: string) => unknown }) => unknown,
        ) => {
          collect: () => Promise<
            {
              id: string;
              storeId: string;
              userId: string;
              role: string;
              displayName: string;
              email: string;
            }[]
          >;
        };
      };
    };
  },
  storeId: string,
) {
  const rows = await ctx.db.members
    .withIndex("by_store_user", (q) =>
      q.eq("storeId", storeId).eq("userId", ctx.auth.userId),
    )
    .collect();
  return rows[0] ?? null;
}

async function requireMember(
  ctx: {
    auth: { userId: string; isGuest: boolean; isAuthenticated?: boolean };
    db: {
      members: {
        withIndex: (
          name: string,
          fn: (q: { eq: (f: string, v: string) => unknown }) => unknown,
        ) => {
          collect: () => Promise<
            {
              id: string;
              storeId: string;
              userId: string;
              role: string;
              displayName: string;
              email: string;
            }[]
          >;
        };
      };
    };
  },
  storeId: string,
) {
  if (!requireAuth(ctx)) return null;
  return membership(ctx, storeId);
}

async function requireOwner(
  ctx: {
    auth: { userId: string; isGuest: boolean; isAuthenticated?: boolean };
    db: {
      members: {
        withIndex: (
          name: string,
          fn: (q: { eq: (f: string, v: string) => unknown }) => unknown,
        ) => {
          collect: () => Promise<
            {
              id: string;
              storeId: string;
              userId: string;
              role: string;
              displayName: string;
              email: string;
            }[]
          >;
        };
      };
    };
  },
  storeId: string,
) {
  const m = await requireMember(ctx, storeId);
  if (!m || m.role !== "owner") return null;
  return m;
}

function memberCanEditItems(
  m: { role: string; canEditItems?: string },
  store: { employeeCanEdit: string } | null,
) {
  if (m.role === "owner") return true;
  if (m.canEditItems === "true") return true;
  if (m.canEditItems === "false") return false;
  return store?.employeeCanEdit === "true";
}

async function canEditItems(
  ctx: {
    auth: { userId: string; isGuest: boolean; isAuthenticated?: boolean };
    db: {
      members: {
        withIndex: (
          name: string,
          fn: (q: { eq: (f: string, v: string) => unknown }) => unknown,
        ) => {
          collect: () => Promise<
            {
              id: string;
              storeId: string;
              userId: string;
              role: string;
              displayName: string;
              email: string;
              nickname?: string;
              canEditItems?: string;
            }[]
          >;
        };
      };
      stores: {
        get: (
          id: string,
        ) => Promise<{ employeeCanEdit: string } | null>;
      };
    };
  },
  storeId: string,
) {
  const m = await membership(ctx, storeId);
  if (!m) return false;
  const store = await ctx.db.stores.get(storeId);
  return memberCanEditItems(m, store);
}

export default capsule({
  name: "hargabarang",

  endpoints: {
    manifest: endpoint({ method: "GET", path: "/manifest.webmanifest" }, () =>
      json(
        {
          name: "hargabarang",
          short_name: "hargabarang",
          start_url: "/",
          scope: "/",
          display: "standalone",
          background_color: "#f6faf6",
          theme_color: "#f6faf6",
          icons: [
            {
              src: "/favicon.svg",
              sizes: "any",
              type: "image/svg+xml",
              purpose: "any maskable",
            },
          ],
        },
        { headers: { "Content-Type": "application/manifest+json" } },
      ),
    ),
  },

  schema: {
    stores: table({
      name: string(),
      ownerId: string(),
      inviteCode: string(),
      employeeCanEdit: string(),
      qrisUrl: string().default(""),
    })
      .index("by_owner", ["ownerId"])
      .index("by_invite", ["inviteCode"]),

    members: table({
      storeId: id("stores"),
      userId: string(),
      role: string(),
      displayName: string(),
      email: string(),
      nickname: string().default(""),
      canEditItems: string().default(""),
    })
      .index("by_user", ["userId"])
      .index("by_store", ["storeId"])
      .index("by_store_user", ["storeId", "userId"]),

    items: table({
      storeId: id("stores").default(""),
      nama: string(),
      deskripsi: string().default(""),
      kategori: string().default(""),
      foto: string().default(""),
    })
      .index("by_store", ["storeId"])
      .index("by_nama", ["nama"])
      .index("by_kategori", ["kategori"]),

    bookEntries: table({
      storeId: id("stores"),
      nama: string(),
      nomor: string(),
      kategori: string().default(""),
    }).index("by_store", ["storeId"]),

    variants: table({
      itemId: id("items"),
      namaVarian: string(),
      harga: string(),
    }).index("by_item", ["itemId"]),

    variantPhotos: table({
      variantId: id("variants"),
      foto: string(),
    }).index("by_variant", ["variantId"]),

    carts: table({
      userId: string(),
      storeId: id("stores").default(""),
      itemId: id("items"),
      variantId: id("variants"),
      nama: string(),
      namaVarian: string(),
      harga: string(),
      qty: string(),
    })
      .index("by_user", ["userId"])
      .index("by_user_store", ["userId", "storeId"]),

    sales: table({
      storeId: id("stores"),
      cashierId: string(),
      cashierName: string(),
      total: string(),
      lines: string(),
      soldAt: string(),
      paymentMethod: string().default("Tunai"),
    }).index("by_store", ["storeId"]),

    // Client preference: which store is active for this user.
    activeStores: table({
      userId: string(),
      storeId: id("stores"),
    }).index("by_user", ["userId"]),
  },

  queries: {
    bookEntries: query(async (ctx, args?: { storeId?: string }) => {
      const storeId = args?.storeId;
      if (!requireAuth(ctx) || !storeId || !(await membership(ctx, storeId))) return [];
      return await ctx.db.bookEntries
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .collect();
    }),
    myStores: query(async (ctx) => {
      if (!requireAuth(ctx)) return [];

      const memberships = await ctx.db.members
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();

      const result = [];
      for (const m of memberships) {
        const store = await ctx.db.stores.get(m.storeId);
        if (!store) continue;
        result.push({
          storeId: m.storeId,
          name: store.name,
          role: m.role,
          employeeCanEdit: store.employeeCanEdit,
          inviteCode: m.role === "owner" ? store.inviteCode : "",
          qrisUrl: store.qrisUrl ?? "",
        });
      }
      return result;
    }),

    store: query(async (ctx, args?: { storeId?: string }) => {
      if (!requireAuth(ctx)) return null;
      const storeId = args?.storeId;
      if (!storeId) return null;

      const m = await membership(ctx, storeId);
      if (!m) return null;

      const store = await ctx.db.stores.get(storeId);
      if (!store) return null;

      return {
        id: store.id,
        name: store.name,
        role: m.role,
        employeeCanEdit: store.employeeCanEdit,
        inviteCode: m.role === "owner" ? store.inviteCode : "",
        qrisUrl: store.qrisUrl ?? "",
        canEditItems: memberCanEditItems(m, store),
      };
    }),

    members: query(async (ctx, args?: { storeId?: string }) => {
      if (!requireAuth(ctx)) return [];
      const storeId = args?.storeId;
      if (!storeId) return [];

      const m = await membership(ctx, storeId);
      if (!m) return [];

      const rows = await ctx.db.members
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .collect();

      return rows.map((row) => ({
        ...row,
        nickname: row.nickname ?? "",
        canEditItems: row.canEditItems ?? "",
      }));
    }),

    activeStoreId: query(async (ctx) => {
      if (!requireAuth(ctx)) return null;

      const rows = await ctx.db.activeStores
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();

      if (rows.length > 0) {
        const preferred = rows[0];
        const stillMember = await membership(ctx, preferred.storeId);
        if (stillMember) return preferred.storeId;
      }

      // Fallback: first membership
      const memberships = await ctx.db.members
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();
      return memberships[0]?.storeId ?? null;
    }),

    items: query(async (ctx, args?: { storeId?: string }) => {
      if (!requireAuth(ctx)) return [];
      const storeId = args?.storeId;
      if (!storeId) return [];

      const m = await membership(ctx, storeId);
      if (!m) return [];

      const items = await ctx.db.items
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .order("desc")
        .collect();

      const allVariants = await ctx.db.variants
        .withIndex("by_creation", (q) => q)
        .collect();
      const allVariantPhotos = await ctx.db.variantPhotos
        .withIndex("by_creation", (q) => q)
        .collect();
      const photoByVariant = new Map<string, string>();
      for (const photo of allVariantPhotos) photoByVariant.set(photo.variantId, photo.foto);

      const variantsByItem = new Map<string, typeof allVariants>();
      for (const v of allVariants) {
        const list = variantsByItem.get(v.itemId) ?? [];
        list.push(v);
        variantsByItem.set(v.itemId, list);
      }

      return items.map((item) => ({
        ...item,
        variants: (variantsByItem.get(item.id) ?? []).map((variant) => ({
          ...variant,
          // Keep compatibility with variants created before photos moved into
          // the variantPhotos table. New rows use the normalized table, while
          // older rows may still carry the URL directly on the variant.
          foto:
            photoByVariant.get(variant.id) ??
            ((variant as typeof variant & { foto?: string }).foto ?? ""),
        })),
      }));
    }),

    item: query(async (ctx, args?: { itemId?: string; storeId?: string }) => {
      if (!requireAuth(ctx)) return null;
      const itemId = args?.itemId;
      const storeId = args?.storeId;
      if (!itemId || !storeId) return null;

      const m = await membership(ctx, storeId);
      if (!m) return null;

      const item = await ctx.db.items.get(itemId);
      if (!item || item.storeId !== storeId) return null;

      const variants = await ctx.db.variants
        .withIndex("by_item", (q) => q.eq("itemId", itemId))
        .collect();
      const variantsWithPhotos = [];
      for (const variant of variants ?? []) {
        const photos = await ctx.db.variantPhotos
          .withIndex("by_variant", (q) => q.eq("variantId", variant.id))
          .collect();
        variantsWithPhotos.push({
          ...variant,
          foto:
            photos[0]?.foto ??
            ((variant as typeof variant & { foto?: string }).foto ?? ""),
        });
      }
      return { ...item, variants: variantsWithPhotos };
    }),

    stats: query(async (ctx, args?: { storeId?: string }) => {
      const storeId = args?.storeId;
      if (!requireAuth(ctx) || !storeId) {
        return {
          itemCount: 0,
          variantCount: 0,
          kategoriCount: 0,
          employeeCount: 0,
        };
      }

      const m = await membership(ctx, storeId);
      if (!m) {
        return {
          itemCount: 0,
          variantCount: 0,
          kategoriCount: 0,
          employeeCount: 0,
        };
      }

      const members = await ctx.db.members
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .collect();
      const employeeCount = members.filter((row) => row.role === "employee").length;

      const items = await ctx.db.items
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .collect();

      let variantCount = 0;
      for (const item of items) {
        const vs = await ctx.db.variants
          .withIndex("by_item", (q) => q.eq("itemId", item.id))
          .collect();
        variantCount += vs.length;
      }

      const kategoriSet = new Set(
        items.map((i) => i.kategori.trim()).filter(Boolean),
      );
      return {
        itemCount: items.length,
        variantCount,
        kategoriCount: kategoriSet.size,
        employeeCount,
      };
    }),

    cartItems: query(async (ctx, args?: { storeId?: string }) => {
      if (!requireAuth(ctx)) return [];
      const storeId = args?.storeId;
      if (!storeId) return [];

      const m = await membership(ctx, storeId);
      if (!m) return [];

      return ctx.db.carts
        .withIndex("by_user_store", (q) =>
          q.eq("userId", ctx.auth.userId).eq("storeId", storeId),
        )
        .order("desc")
        .collect();
    }),

    cartCount: query(async (ctx, args?: { storeId?: string }) => {
      if (!requireAuth(ctx)) return 0;
      const storeId = args?.storeId;
      if (!storeId) return 0;

      const m = await membership(ctx, storeId);
      if (!m) return 0;

      const items = await ctx.db.carts
        .withIndex("by_user_store", (q) =>
          q.eq("userId", ctx.auth.userId).eq("storeId", storeId),
        )
        .collect();
      return items.reduce((sum, item) => sum + Number(item.qty), 0);
    }),

    salesSummary: query(async (ctx, args?: { storeId?: string }) => {
      if (!requireAuth(ctx) || !args?.storeId) return { count: 0, total: 0, todayCount: 0, todayTotal: 0 };
      const m = await membership(ctx, args.storeId);
      if (!m) return { count: 0, total: 0, todayCount: 0, todayTotal: 0 };
      const rows = await ctx.db.sales.withIndex("by_store", (q) => q.eq("storeId", args.storeId!)).collect();
      const today = new Date().toISOString().slice(0, 10);
      return rows.reduce((sum, sale) => {
        const amount = Number(sale.total) || 0;
        sum.count++;
        sum.total += amount;
        if (sale.soldAt.slice(0, 10) === today) { sum.todayCount++; sum.todayTotal += amount; }
        return sum;
      }, { count: 0, total: 0, todayCount: 0, todayTotal: 0 });
    }),

    salesHistory: query(async (ctx, args?: { storeId?: string }) => {
      if (!requireAuth(ctx) || !args?.storeId) return [];
      const m = await membership(ctx, args.storeId);
      if (!m) return [];
      const rows = await ctx.db.sales.withIndex("by_store", (q) => q.eq("storeId", args.storeId!)).collect();
      return rows.map((sale) => {
        let lines = [] as { nama: string; namaVarian: string; harga: number; qty: number }[];
        try { lines = JSON.parse(sale.lines); } catch { /* Keep old malformed receipts viewable. */ }
        return { id: sale.id, cashierName: sale.cashierName, total: Number(sale.total) || 0, lines, soldAt: sale.soldAt, paymentMethod: sale.paymentMethod ?? "Tunai" };
      }).sort((a, b) => b.soldAt.localeCompare(a.soldAt));
    }),
  },

  mutations: {
    saveBookEntry: mutation(async (ctx, storeId: string, nama: string, nomor: string, kategori: string) => {
      if (!requireAuth(ctx) || !(await membership(ctx, storeId))) return null;
      if (!nama.trim() || !nomor.trim()) return null;
      const kind = kategori === "pln" ? "pln" : "hp";
      return (await ctx.db.bookEntries.insert({ storeId, nama: nama.trim(), nomor: nomor.trim(), kategori: kind })).id;
    }),
    updateBookEntry: mutation(async (ctx, storeId: string, entryId: string, nama: string, nomor: string, kategori: string) => {
      if (!requireAuth(ctx) || !(await membership(ctx, storeId))) return false;
      if (!nama.trim() || !nomor.trim()) return false;
      const entry = await ctx.db.bookEntries.get(entryId);
      if (entry?.storeId !== storeId) return false;
      await ctx.db.bookEntries.update(entryId, { nama: nama.trim(), nomor: nomor.trim(), kategori: kategori === "pln" ? "pln" : "hp" });
      return true;
    }),
    deleteBookEntry: mutation(async (ctx, storeId: string, entryId: string) => {
      if (!requireAuth(ctx) || !(await membership(ctx, storeId))) return;
      const entry = await ctx.db.bookEntries.get(entryId);
      if (entry?.storeId === storeId) await ctx.db.bookEntries.delete(entryId);
    }),
    createStore: mutation(async (ctx, name: string) => {
      if (!requireAuth(ctx)) return { ok: false as const, error: "auth" };
      const trimmed = name.trim();
      if (!trimmed) return { ok: false as const, error: "name required" };

      // Max 1 owned store
      const owned = await ctx.db.stores
        .withIndex("by_owner", (q) => q.eq("ownerId", ctx.auth.userId))
        .collect();
      if (owned.length > 0) {
        return { ok: false as const, error: "already owns a store" };
      }

      let inviteCode = randomInviteCode();
      // Ensure unique invite code (retry a few times)
      for (let i = 0; i < 5; i++) {
        const existing = await ctx.db.stores
          .withIndex("by_invite", (q) => q.eq("inviteCode", inviteCode))
          .collect();
        if (existing.length === 0) break;
        inviteCode = randomInviteCode();
      }

      const store = await ctx.db.stores.insert({
        name: trimmed,
        ownerId: ctx.auth.userId,
        inviteCode,
        employeeCanEdit: "false",
        qrisUrl: "",
      });

      await ctx.db.members.insert({
        storeId: store.id,
        userId: ctx.auth.userId,
        role: "owner",
        displayName: ctx.auth.displayName ?? "",
        email: ctx.auth.email ?? "",
        nickname: "",
        canEditItems: "",
      });

      // Set as active
      const existingActive = await ctx.db.activeStores
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();
      for (const row of existingActive) {
        await ctx.db.activeStores.delete(row.id);
      }
      await ctx.db.activeStores.insert({
        userId: ctx.auth.userId,
        storeId: store.id,
      });

      return { ok: true as const, storeId: store.id };
    }),

    joinStore: mutation(async (ctx, inviteCode: string) => {
      if (!requireAuth(ctx)) return { ok: false as const, error: "auth" };
      const code = inviteCode.trim().toUpperCase();
      if (!code) return { ok: false as const, error: "code required" };

      const stores = await ctx.db.stores
        .withIndex("by_invite", (q) => q.eq("inviteCode", code))
        .collect();
      const store = stores[0];
      if (!store) return { ok: false as const, error: "invalid code" };

      // Already member?
      const existing = await membership(ctx, store.id);
      if (existing) return { ok: false as const, error: "already member" };

      // Max 1 employee membership
      const allMemberships = await ctx.db.members
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();
      const alreadyEmployee = allMemberships.some((m) => m.role === "employee");
      if (alreadyEmployee) {
        return { ok: false as const, error: "already employee elsewhere" };
      }

      await ctx.db.members.insert({
        storeId: store.id,
        userId: ctx.auth.userId,
        role: "employee",
        displayName: ctx.auth.displayName ?? "",
        email: ctx.auth.email ?? "",
        nickname: "",
        canEditItems: "false",
      });

      // If user has no active store, set this one
      const existingActive = await ctx.db.activeStores
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();
      if (existingActive.length === 0) {
        await ctx.db.activeStores.insert({
          userId: ctx.auth.userId,
          storeId: store.id,
        });
      }

      return { ok: true as const, storeId: store.id };
    }),

    setActiveStore: mutation(async (ctx, storeId: string) => {
      if (!requireAuth(ctx)) return;
      const m = await membership(ctx, storeId);
      if (!m) return;

      const existing = await ctx.db.activeStores
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();
      for (const row of existing) {
        await ctx.db.activeStores.delete(row.id);
      }
      await ctx.db.activeStores.insert({
        userId: ctx.auth.userId,
        storeId,
      });
    }),

    rotateInviteCode: mutation(async (ctx, storeId: string) => {
      const owner = await requireOwner(ctx, storeId);
      if (!owner) return null;

      let inviteCode = randomInviteCode();
      for (let i = 0; i < 5; i++) {
        const existing = await ctx.db.stores
          .withIndex("by_invite", (q) => q.eq("inviteCode", inviteCode))
          .collect();
        if (existing.length === 0) break;
        inviteCode = randomInviteCode();
      }

      await ctx.db.stores.update(storeId, { inviteCode });
      return inviteCode;
    }),

    setEmployeeCanEdit: mutation(
      async (ctx, storeId: string, enabled: boolean) => {
        const owner = await requireOwner(ctx, storeId);
        if (!owner) return;
        await ctx.db.stores.update(storeId, {
          employeeCanEdit: enabled ? "true" : "false",
        });
      },
    ),

    removeMember: mutation(async (ctx, storeId: string, userId: string) => {
      const owner = await requireOwner(ctx, storeId);
      if (!owner) return;

      // Cannot remove self if sole owner
      if (userId === ctx.auth.userId) return;

      const members = await ctx.db.members
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .collect();
      const target = members.find((m) => m.userId === userId);
      if (!target) return;
      if (target.role === "owner") return; // never remove other owners this way

      await ctx.db.members.delete(target.id);

      // Clear their active store if it was this one
      const theirActive = await ctx.db.activeStores
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      for (const row of theirActive) {
        if (row.storeId === storeId) {
          await ctx.db.activeStores.delete(row.id);
        }
      }
    }),

    renameStore: mutation(async (ctx, storeId: string, name: string) => {
      const owner = await requireOwner(ctx, storeId);
      if (!owner) return;
      const trimmed = name.trim();
      if (!trimmed) return;
      await ctx.db.stores.update(storeId, { name: trimmed });
    }),

    setStoreQris: mutation(async (ctx, storeId: string, url: string) => {
      const owner = await requireOwner(ctx, storeId);
      if (!owner) return;
      await ctx.db.stores.update(storeId, { qrisUrl: url ?? "" });
    }),

    updateMember: mutation(
      async (
        ctx,
        storeId: string,
        userId: string,
        nickname: string,
        canEditItems: boolean,
      ) => {
        const owner = await requireOwner(ctx, storeId);
        if (!owner) return;

        const members = await ctx.db.members
          .withIndex("by_store", (q) => q.eq("storeId", storeId))
          .collect();
        const target = members.find((m) => m.userId === userId);
        if (!target || target.role !== "employee") return;

        await ctx.db.members.update(target.id, {
          nickname: nickname.trim(),
          canEditItems: canEditItems ? "true" : "false",
        });
      },
    ),

    deleteStore: mutation(async (ctx, storeId: string) => {
      const owner = await requireOwner(ctx, storeId);
      if (!owner) return { ok: false as const, error: "forbidden" };

      const items = await ctx.db.items
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .collect();
      for (const item of items) {
        const variants = await ctx.db.variants
          .withIndex("by_item", (q) => q.eq("itemId", item.id))
          .collect();
        for (const v of variants) {
          await ctx.db.variants.delete(v.id);
        }
        await ctx.db.items.delete(item.id);
      }

      const carts = await ctx.db.carts
        .withIndex("by_creation", (q) => q)
        .collect();
      for (const c of carts) {
        if (c.storeId === storeId) {
          await ctx.db.carts.delete(c.id);
        }
      }

      const members = await ctx.db.members
        .withIndex("by_store", (q) => q.eq("storeId", storeId))
        .collect();
      for (const m of members) {
        await ctx.db.members.delete(m.id);
      }

      const activeRows = await ctx.db.activeStores
        .withIndex("by_creation", (q) => q)
        .collect();
      for (const row of activeRows) {
        if (row.storeId === storeId) {
          await ctx.db.activeStores.delete(row.id);
        }
      }

      await ctx.db.stores.delete(storeId);

      const remaining = await ctx.db.members
        .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
        .collect();
      if (remaining.length > 0) {
        const existingActive = await ctx.db.activeStores
          .withIndex("by_user", (q) => q.eq("userId", ctx.auth.userId))
          .collect();
        for (const row of existingActive) {
          await ctx.db.activeStores.delete(row.id);
        }
        await ctx.db.activeStores.insert({
          userId: ctx.auth.userId,
          storeId: remaining[0].storeId,
        });
      }

      return { ok: true as const };
    }),

    saveItem: mutation(
      async (
        ctx,
        storeId: string,
        itemId: string | null,
        nama: string,
        deskripsi: string,
        kategori: string,
        foto: string,
        variants: { id?: string; namaVarian: string; harga: string; foto: string }[],
      ) => {
        if (!(await canEditItems(ctx, storeId))) return null;
        if (!nama.trim()) return null;

        let id: string;
        if (itemId) {
          const existing = await ctx.db.items.get(itemId);
          if (!existing || existing.storeId !== storeId) return null;
          await ctx.db.items.update(itemId, {
            nama,
            deskripsi,
            kategori,
            foto,
          });
          id = itemId;

          const oldVariants = await ctx.db.variants
            .withIndex("by_item", (q) => q.eq("itemId", itemId))
            .collect();
          for (const v of oldVariants) {
            const oldPhotos = await ctx.db.variantPhotos
              .withIndex("by_variant", (q) => q.eq("variantId", v.id))
              .collect();
            for (const photo of oldPhotos) await ctx.db.variantPhotos.delete(photo.id);
            await ctx.db.variants.delete(v.id);
          }
        } else {
          const inserted = await ctx.db.items.insert({
            storeId,
            nama,
            deskripsi,
            kategori,
            foto,
          });
          id = inserted.id;
        }

        const finalVariants =
          variants.length > 0
            ? variants
            : [{ namaVarian: "Default", harga: "0" }];

        for (const v of finalVariants) {
          const insertedVariant = await ctx.db.variants.insert({
            itemId: id,
            namaVarian: v.namaVarian,
            harga: v.harga,
          });
          if (v.foto) {
            await ctx.db.variantPhotos.insert({ variantId: insertedVariant.id, foto: v.foto });
          }
        }

        return id;
      },
    ),

    deleteItem: mutation(async (ctx, storeId: string, itemId: string) => {
      if (!(await canEditItems(ctx, storeId))) return;

      const existing = await ctx.db.items.get(itemId);
      if (!existing || existing.storeId !== storeId) return;

      const variants = await ctx.db.variants
        .withIndex("by_item", (q) => q.eq("itemId", itemId))
        .collect();
      for (const v of variants) {
        const photos = await ctx.db.variantPhotos
          .withIndex("by_variant", (q) => q.eq("variantId", v.id))
          .collect();
        for (const photo of photos) await ctx.db.variantPhotos.delete(photo.id);
        await ctx.db.variants.delete(v.id);
      }

      // Remove from all carts that reference this item
      const allCarts = await ctx.db.carts
        .withIndex("by_creation", (q) => q)
        .collect();
      for (const c of allCarts) {
        if (c.itemId === itemId) {
          await ctx.db.carts.delete(c.id);
        }
      }

      await ctx.db.items.delete(itemId);
    }),

    addToCart: mutation(
      async (
        ctx,
        storeId: string,
        itemId: string,
        variantId: string,
        nama: string,
        namaVarian: string,
        harga: string,
        delta: number,
      ) => {
        const m = await requireMember(ctx, storeId);
        if (!m) return;
        if (!delta) return;

        const existing = await ctx.db.carts
          .withIndex("by_user_store", (q) =>
            q.eq("userId", ctx.auth.userId).eq("storeId", storeId),
          )
          .collect();

        const found = existing.find((c) => c.variantId === variantId);

        if (found) {
          const nextQty = Number(found.qty) + delta;
          if (nextQty <= 0) {
            await ctx.db.carts.delete(found.id);
            return;
          }
          await ctx.db.carts.update(found.id, {
            qty: String(nextQty),
            nama,
            namaVarian,
            harga,
          });
          return;
        }

        if (delta <= 0) return;

        await ctx.db.carts.insert({
          userId: ctx.auth.userId,
          storeId,
          itemId,
          variantId,
          nama,
          namaVarian,
          harga,
          qty: String(delta),
        });
      },
    ),

    setCartQty: mutation(
      async (ctx, storeId: string, cartId: string, qty: number) => {
        const m = await requireMember(ctx, storeId);
        if (!m) return;

        const row = await ctx.db.carts.get(cartId);
        if (!row || row.userId !== ctx.auth.userId || row.storeId !== storeId)
          return;

        if (qty <= 0) {
          await ctx.db.carts.delete(cartId);
          return;
        }
        await ctx.db.carts.update(cartId, { qty: String(qty) });
      },
    ),

    clearCart: mutation(async (ctx, storeId: string) => {
      const m = await requireMember(ctx, storeId);
      if (!m) return;

      const items = await ctx.db.carts
        .withIndex("by_user_store", (q) =>
          q.eq("userId", ctx.auth.userId).eq("storeId", storeId),
        )
        .collect();

      for (const item of items) {
        await ctx.db.carts.delete(item.id);
      }
    }),

    checkout: mutation(async (ctx, storeId: string, paymentMethod: string) => {
      const m = await requireMember(ctx, storeId);
      if (!m) return null;
      const rows = await ctx.db.carts.withIndex("by_user_store", (q) => q.eq("userId", ctx.auth.userId).eq("storeId", storeId)).collect();
      if (!rows.length) return null;
      const lines = rows.map((line) => ({ nama: line.nama, namaVarian: line.namaVarian, harga: Number(line.harga) || 0, qty: Number(line.qty) || 0 }));
      const total = lines.reduce((sum, line) => sum + line.harga * line.qty, 0);
      const method = ["Tunai", "QRIS", "Transfer"].includes(paymentMethod) ? paymentMethod : "Tunai";
      const soldAt = new Date().toISOString();
      const saleId = await ctx.db.sales.insert({ storeId, cashierId: ctx.auth.userId, cashierName: m.nickname || m.displayName, total: String(total), lines: JSON.stringify(lines), soldAt, paymentMethod: method });
      for (const line of rows) await ctx.db.carts.delete(line.id);
      return { id: saleId, storeName: (await ctx.db.stores.get(storeId))?.name ?? "", cashierName: m.nickname || m.displayName, total, lines, soldAt, paymentMethod: method };
    }),
  },
});
