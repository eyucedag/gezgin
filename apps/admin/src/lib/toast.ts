import { useSyncExternalStore } from 'react';

/** Tiny toast store: any module can call `toast()`, `<Toaster />` renders the queue. */
export interface ToastItem {
  id: number;
  message: string;
  tone: 'ok' | 'bad';
}

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function dismissToast(id: number) {
  items = items.filter((x) => x.id !== id);
  emit();
}

export function toast(message: string, tone: ToastItem['tone'] = 'ok', ms = 4000) {
  const id = nextId++;
  items = [...items, { id, message, tone }].slice(-4);
  emit();
  setTimeout(() => dismissToast(id), ms);
}

export function useToasts(): ToastItem[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => items,
  );
}
