import { InputTextDesignTokens } from '@primeuix/themes/types/inputtext';

export const INPUTTEXT_PRESET: InputTextDesignTokens = {
  root: {
    sm: {
      fontSize: '12px',
    },
  },
  css: `
    .p-inputtext-sm {
      min-width: 56px;
      min-height: var(--kat-field-sm-height);
      line-height: 16px;
    }
  `,
};
