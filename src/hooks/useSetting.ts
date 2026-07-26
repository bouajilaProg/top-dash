"use client";

import { useCallback, useSyncExternalStore } from "react";

type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();

function getStored<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored !== null ? (JSON.parse(stored) as T) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function notify(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

export function useSetting<T>(key: string, defaultValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const value = useSyncExternalStore(
    (onStoreChange) => {
      let set = listeners.get(key);
      if (!set) {
        set = new Set();
        listeners.set(key, set);
      }
      set.add(onStoreChange);
      return () => set!.delete(onStoreChange);
    },
    () => getStored(key, defaultValue),
    () => defaultValue,
  );

  const set = useCallback((next: T | ((prev: T) => T)) => {
    const resolved = typeof next === "function" ? (next as (prev: T) => T)(getStored(key, defaultValue)) : next;
    try {
      localStorage.setItem(key, JSON.stringify(resolved));
    } catch { /* ignore */ }
    notify(key);
  }, [key, defaultValue]);

  return [value, set];
}
