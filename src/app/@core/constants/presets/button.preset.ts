import { ButtonDesignTokens } from '@primeuix/themes/types/button';

export const BUTTON_PRESET: ButtonDesignTokens = {
  root: {
    iconOnlyWidth: '40px',
  },
  colorScheme: {
    light: {
      root: {
        // Aura's red.500 fill is under 4.5:1 against white label text; one step darker passes.
        danger: {
          background: '{red.600}',
          hoverBackground: '{red.700}',
          activeBackground: '{red.800}',
          borderColor: '{red.600}',
          hoverBorderColor: '{red.700}',
          activeBorderColor: '{red.800}',
        },
      },
    },
  },
};
