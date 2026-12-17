import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LocalStorageService {
  read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  write<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage unavailable or full: degrade silently
    }
  }

  /** Moves a stored value to a new key. A value already under `to` wins; `from` is dropped. */
  renameKey(from: string, to: string): void {
    try {
      const raw = localStorage.getItem(from);
      if (raw === null) {
        return;
      }
      if (localStorage.getItem(to) === null) {
        localStorage.setItem(to, raw);
      }
      localStorage.removeItem(from);
    } catch {
      // storage unavailable: nothing to move
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // storage unavailable: nothing to remove
    }
  }
}
