import { useEffect, useState } from "preact/hooks";

let selectedItemId: string | null = null;
const listeners = new Set<(id: string | null) => void>();

function setSelectedItemId(id: string | null) {
  selectedItemId = id;
  for (const listener of listeners) {
    listener(id);
  }
}

export function openItemDetail(id: string) {
  setSelectedItemId(id);
}

export function closeItemDetail() {
  setSelectedItemId(null);
}

export function useSelectedItemId() {
  const [id, setId] = useState(selectedItemId);
  useEffect(() => {
    listeners.add(setId);
    setId(selectedItemId);
    return () => {
      listeners.delete(setId);
    };
  }, []);
  return id;
}
