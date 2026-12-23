import { useMutation } from "lakebed/client";
import { useCallback, useEffect, useState } from "preact/hooks";
import type { MyStore, StoreInfo } from "../../shared/types";
import { lakebed, useCachedQuery } from "./lakebed";

export function useActiveStoreId(): string | null | undefined {
  const id = useCachedQuery<string | null>("activeStoreId");
  if (id === undefined) return undefined;
  if (id === null) return null;
  if (typeof id !== "string") return undefined;
  return id;
}

export function useMyStores(): MyStore[] | undefined {
  return useCachedQuery<MyStore[]>("myStores");
}

export function useStore(storeId: string | null | undefined): StoreInfo | null | undefined {
  const store = useCachedQuery<StoreInfo | null>(
    "store",
    typeof storeId === "string" ? storeId : undefined,
  );
  if (storeId === undefined) return undefined;
  if (storeId === null) return null;
  return store;
}

export function useStoreActions() {
  const createStoreMut = useMutation<[name: string], { ok: boolean; storeId?: string; error?: string }>(
    "createStore",
  );
  const joinStoreMut = useMutation<[inviteCode: string], { ok: boolean; storeId?: string; error?: string }>(
    "joinStore",
  );
  const setActiveStoreMut = useMutation<[storeId: string], void>("setActiveStore");
  const rotateInviteCodeMut = useMutation<[storeId: string], string | null>("rotateInviteCode");
  const setEmployeeCanEditMut = useMutation<[storeId: string, enabled: boolean], void>(
    "setEmployeeCanEdit",
  );
  const removeMemberMut = useMutation<[storeId: string, userId: string], void>("removeMember");
  const renameStoreMut = useMutation<[storeId: string, name: string], void>("renameStore");
  const setStoreQrisMut = useMutation<[storeId: string, url: string], void>("setStoreQris");
  const updateMemberMut = useMutation<
    [storeId: string, userId: string, nickname: string, canEditItems: boolean],
    void
  >("updateMember");
  const deleteStoreMut = useMutation<[storeId: string], { ok: boolean; error?: string }>(
    "deleteStore",
  );

  const createStore = useCallback(
    async (name: string) => createStoreMut(name),
    [createStoreMut],
  );
  const joinStore = useCallback(
    async (code: string) => joinStoreMut(code),
    [joinStoreMut],
  );
  const setActiveStore = useCallback(
    async (storeId: string) => setActiveStoreMut(storeId),
    [setActiveStoreMut],
  );
  const rotateInviteCode = useCallback(
    async (storeId: string) => rotateInviteCodeMut(storeId),
    [rotateInviteCodeMut],
  );
  const setEmployeeCanEdit = useCallback(
    async (storeId: string, enabled: boolean) => setEmployeeCanEditMut(storeId, enabled),
    [setEmployeeCanEditMut],
  );
  const removeMember = useCallback(
    async (storeId: string, userId: string) => removeMemberMut(storeId, userId),
    [removeMemberMut],
  );
  const renameStore = useCallback(
    async (storeId: string, name: string) => renameStoreMut(storeId, name),
    [renameStoreMut],
  );
  const setStoreQris = useCallback(
    async (storeId: string, url: string) => setStoreQrisMut(storeId, url),
    [setStoreQrisMut],
  );
  const updateMember = useCallback(
    async (storeId: string, userId: string, nickname: string, canEditItems: boolean) =>
      updateMemberMut(storeId, userId, nickname, canEditItems),
    [updateMemberMut],
  );
  const deleteStore = useCallback(
    async (storeId: string) => deleteStoreMut(storeId),
    [deleteStoreMut],
  );

  return {
    createStore,
    joinStore,
    setActiveStore,
    rotateInviteCode,
    setEmployeeCanEdit,
    removeMember,
    renameStore,
    setStoreQris,
    updateMember,
    deleteStore,
  };
}

// Shared UI state for QRIS drawer
let qrisOpenState = false;
const qrisOpenListeners = new Set<(open: boolean) => void>();

function setQrisOpenState(open: boolean) {
  qrisOpenState = open;
  for (const listener of qrisOpenListeners) {
    listener(open);
  }
}

function useQrisOpen() {
  const [open, setOpen] = useState(qrisOpenState);
  useEffect(() => {
    qrisOpenListeners.add(setOpen);
    setOpen(qrisOpenState);
    return () => {
      qrisOpenListeners.delete(setOpen);
    };
  }, []);
  return open;
}

export function useQrisDrawer() {
  const open = useQrisOpen();
  return {
    qrisOpen: open,
    openQris: () => setQrisOpenState(true),
    closeQris: () => setQrisOpenState(false),
  };
}

// Shared UI state for store switcher drawer
let storeSwitcherOpenState = false;
const storeSwitcherOpenListeners = new Set<(open: boolean) => void>();

function setStoreSwitcherOpenState(open: boolean) {
  storeSwitcherOpenState = open;
  for (const listener of storeSwitcherOpenListeners) {
    listener(open);
  }
}

function useStoreSwitcherOpen() {
  const [open, setOpen] = useState(storeSwitcherOpenState);
  useEffect(() => {
    storeSwitcherOpenListeners.add(setOpen);
    setOpen(storeSwitcherOpenState);
    return () => {
      storeSwitcherOpenListeners.delete(setOpen);
    };
  }, []);
  return open;
}

export function useStoreSwitcherDrawer() {
  const open = useStoreSwitcherOpen();
  return {
    storeSwitcherOpen: open,
    openStoreSwitcher: () => setStoreSwitcherOpenState(true),
    closeStoreSwitcher: () => setStoreSwitcherOpenState(false),
  };
}
