import { ToggleButtonDesignTokens } from '@primeuix/themes/types/togglebutton';

/**
 * Flat ink-on-paper toggles: muted outline when off, indigo-tinted with an indigo border when on.
 * `kat-togglebutton-tile` (styleClass) stacks custom content vertically for compact grid tiles.
 */
export const TOGGLEBUTTON_PRESET: ToggleButtonDesignTokens = {
  root: {
    padding: '0',
  },
  content: {
    padding: '0.5rem 0.875rem',
    checkedShadow: 'none',
  },
  colorScheme: {
    light: {
      root: {
        background: '{app.sheet}',
        hoverBackground: '{surface.100}',
        borderColor: '{surface.200}',
        color: '{text.muted.color}',
        hoverColor: '{text.color}',
        checkedBackground: '{highlight.background}',
        checkedBorderColor: '{primary.color}',
        checkedColor: '{highlight.color}',
      },
      content: {
        checkedBackground: 'transparent',
      },
      icon: {
        color: '{text.muted.color}',
        hoverColor: '{text.color}',
        checkedColor: '{highlight.color}',
      },
    },
    dark: {
      root: {
        background: '{app.sheet}',
        hoverBackground: '{surface.800}',
        borderColor: '{surface.700}',
        color: '{text.muted.color}',
        hoverColor: '{text.color}',
        checkedBackground: '{highlight.background}',
        checkedBorderColor: '{primary.color}',
        checkedColor: '{highlight.color}',
      },
      content: {
        checkedBackground: 'transparent',
      },
      icon: {
        color: '{text.muted.color}',
        hoverColor: '{text.color}',
        checkedColor: '{highlight.color}',
      },
    },
  },
  css: `
    .p-togglebutton.kat-togglebutton-tile .p-togglebutton-content,
    .p-togglebutton.kat-selectbutton-compact .p-togglebutton-content {
      padding: 0.5rem 0.25rem;
      min-width: 0;
    }

    .p-togglebutton.kat-togglebutton-tile .p-togglebutton-content {
      flex-direction: column;
      gap: 0.125rem;
    }

    /*
     * Compact select button: every option keeps all four borders and overlaps its neighbour by
     * 1px, so the selected option (raised above its neighbours) shows its highlight on every side.
     */
    .p-selectbutton .p-togglebutton.kat-selectbutton-compact {
      border-width: 1px;
    }

    .p-selectbutton .p-togglebutton.kat-selectbutton-compact:not(:first-child) {
      margin-inline-start: -1px;
    }

    .p-selectbutton .p-togglebutton.kat-selectbutton-compact.p-togglebutton-checked {
      position: relative;
      z-index: 1;
    }

    /* Narrow screens: a compact select button wraps into two columns (2x2 for four options). */
    @media (max-width: 30rem) {
      .p-selectbutton:has(> .kat-selectbutton-compact) {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }

      /* :nth-child(n) outranks PrimeNG's :first-child / :last-child corner rules. */
      .p-selectbutton .p-togglebutton.kat-selectbutton-compact:nth-child(n) {
        border-radius: 0;
      }

      .p-selectbutton .p-togglebutton.kat-selectbutton-compact:nth-child(odd) {
        margin-inline-start: 0;
      }

      .p-selectbutton .p-togglebutton.kat-selectbutton-compact:nth-child(n + 3) {
        margin-top: -1px;
      }

      .p-selectbutton .p-togglebutton.kat-selectbutton-compact:nth-child(1) {
        border-start-start-radius: var(--p-selectbutton-border-radius);
      }

      .p-selectbutton .p-togglebutton.kat-selectbutton-compact:nth-child(2) {
        border-start-end-radius: var(--p-selectbutton-border-radius);
      }

      .p-selectbutton .p-togglebutton.kat-selectbutton-compact:nth-last-child(2):nth-child(odd) {
        border-end-start-radius: var(--p-selectbutton-border-radius);
      }

      .p-selectbutton .p-togglebutton.kat-selectbutton-compact:last-child {
        border-end-end-radius: var(--p-selectbutton-border-radius);
      }
    }
  `,
};
