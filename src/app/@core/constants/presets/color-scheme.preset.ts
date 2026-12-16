import { SURFACE_PRESET } from './surface.preset';

/**
 * Light/dark semantic tokens. The `app` group is emitted by PrimeUIX as `--p-app-*` CSS variables
 * and consumed by the global layout tokens (src/styles/layout/_variables.scss).
 */
export const COLOR_SCHEME_PRESET = {
  light: {
    surface: SURFACE_PRESET,
    primary: {
      color: '{primary.700}',
      contrastColor: '#ffffff',
      hoverColor: '{primary.800}',
      activeColor: '{primary.900}',
    },
    highlight: {
      background: '{primary.100}',
      focusBackground: '{primary.200}',
      color: '{primary.700}',
      focusColor: '{primary.800}',
    },
    text: {
      color: '{surface.900}',
      hoverColor: '{surface.950}',
      mutedColor: '{surface.600}',
      hoverMutedColor: '{surface.700}',
    },
    app: {
      paper: '{surface.50}',
      sheet: '{surface.0}',
      rule: '{surface.200}',
      guide: '{primary.200}',
      miss: '#b3263a',
    },
  },
  dark: {
    surface: SURFACE_PRESET,
    primary: {
      color: '{primary.300}',
      contrastColor: '{surface.950}',
      hoverColor: '{primary.200}',
      activeColor: '{primary.100}',
    },
    highlight: {
      background: 'color-mix(in srgb, {primary.300}, transparent 76%)',
      focusBackground: 'color-mix(in srgb, {primary.300}, transparent 68%)',
      color: '{primary.100}',
      focusColor: '{primary.50}',
    },
    text: {
      color: '{surface.100}',
      hoverColor: '{surface.0}',
      mutedColor: '{surface.400}',
      hoverMutedColor: '{surface.300}',
    },
    app: {
      paper: '{surface.950}',
      sheet: '{surface.900}',
      rule: '{surface.800}',
      guide: '{primary.800}',
      miss: '#f28b9a',
    },
  },
};
