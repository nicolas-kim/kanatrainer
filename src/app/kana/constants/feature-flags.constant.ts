import { InjectionToken } from '@angular/core';

export const FEATURE_FLAGS = { kanji: false } as const;

export type FeatureFlags = { readonly [K in keyof typeof FEATURE_FLAGS]: boolean };

/** Overridable in tests; defaults to the static FEATURE_FLAGS. */
export const FEATURE_FLAGS_TOKEN = new InjectionToken<FeatureFlags>('FEATURE_FLAGS', {
  providedIn: 'root',
  factory: () => FEATURE_FLAGS,
});
