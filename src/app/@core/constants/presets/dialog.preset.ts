import { DialogDesignTokens } from '@primeuix/themes/types/dialog';

export const DIALOG_PRESET: DialogDesignTokens = {
  css: `
    /* Content scrolls inside an ngx-scrollbar instead of the dialog's native overflow. */
    .p-dialog.kat-dialog-scrollbar .p-dialog-content {
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      padding: 0;
    }

    /* Outermost area of the popup: a swipe stops here, so the page behind does not scroll. */
    .p-dialog.kat-dialog-scrollbar .p-dialog-content > ng-scrollbar {
      --scrollbar-mobile-overscroll-behavior: none;
      flex: 1 1 auto;
      min-height: 0;
    }
  `,
};
