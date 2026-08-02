"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { getSetting, setSetting } from "@actions/settingsModule";

type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();
const cache = new Map<string, unknown>();

function subscribe(key: string, onStoreChange: Listener): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(onStoreChange);
  return () => set!.delete(onStoreChange);
}

function notify(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

function getCached<T>(key: string, defaultValue: T): T {
  return cache.has(key) ? (cache.get(key) as T) : defaultValue;
}

export function useSetting<T>(
  key: string,
  defaultValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const value = useSyncExternalStore(
    (onStoreChange) => subscribe(key, onStoreChange),
    () => getCached(key, defaultValue),
    () => defaultValue
  );

  useEffect(() => {
    let cancelled = false;

    if (!cache.has(key)) {
      getSetting(key)
        .then((raw) => {
          if (cancelled) return;
          if (raw === null) {
            cache.set(key, defaultValue);
          } else {
            try {
              cache.set(key, JSON.parse(raw) as T);
            } catch {
              cache.set(key, defaultValue);
            }
          }
          notify(key);
        })
        .catch(() => {
          if (!cancelled) {
            cache.set(key, defaultValue);
            notify(key);
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, [key, defaultValue]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T)(getCached(key, defaultValue))
          : next;
      cache.set(key, resolved);
      notify(key);
      void setSetting(key, JSON.stringify(resolved));
    },
    [key, defaultValue]
  );

  return [value, set];
}
