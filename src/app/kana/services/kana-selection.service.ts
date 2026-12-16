import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';

const STORAGE_KEY = 'kt.selection';

const rowKey = (script: Script, row: KanaRow): string => `${script}:${row}`;

const KNOWN_KEYS = new Set(KANA_ROW_GROUPS.map((g) => rowKey(g.script, g.row)));

const defaultKeys = (): Set<string> =>
  new Set(KANA_ROW_GROUPS.filter((g) => g.defaultOn).map((g) => rowKey(g.script, g.row)));

/** Non-array -> defaults. Array -> known keys only; an empty array is a valid user choice. */
function sanitize(raw: unknown): Set<string> {
  if (!Array.isArray(raw)) {
    return defaultKeys();
  }
  return new Set(raw.filter((k): k is string => typeof k === 'string' && KNOWN_KEYS.has(k)));
}

@Injectable({ providedIn: 'root' })
export class KanaSelectionService {
  private readonly storage = inject(LocalStorageService);

  readonly activeRowKeys = signal<Set<string>>(
    sanitize(this.storage.read<unknown>(STORAGE_KEY, null)),
  );

  readonly activePool = computed<KanaChar[]>(() => {
    const keys = this.activeRowKeys();
    return KANA_ROW_GROUPS.filter((g) => keys.has(rowKey(g.script, g.row))).flatMap((g) => g.chars);
  });

  constructor() {
    effect(() => {
      this.storage.write<string[]>(STORAGE_KEY, [...this.activeRowKeys()]);
    });
  }

  toggleRow(script: Script, row: KanaRow): void {
    this.setRow(script, row, !this.isActive(script, row));
  }

  setRow(script: Script, row: KanaRow, on: boolean): void {
    const key = rowKey(script, row);
    const next = new Set(this.activeRowKeys());
    if (on) {
      next.add(key);
    } else {
      next.delete(key);
    }
    this.activeRowKeys.set(next);
  }

  /** Turns every row of one script on or off (Extended included), leaving other scripts as-is. */
  setRows(script: Script, on: boolean): void {
    const next = new Set(this.activeRowKeys());
    for (const group of KANA_ROW_GROUPS.filter((g) => g.script === script)) {
      const key = rowKey(group.script, group.row);
      if (on) {
        next.add(key);
      } else {
        next.delete(key);
      }
    }
    this.activeRowKeys.set(next);
  }

  isActive(script: Script, row: KanaRow): boolean {
    return this.activeRowKeys().has(rowKey(script, row));
  }
}
