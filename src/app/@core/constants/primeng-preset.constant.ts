import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { Preset } from '@primeuix/themes/types';
import { BUTTON_PRESET } from './presets/button.preset';
import { COLOR_SCHEME_PRESET } from './presets/color-scheme.preset';
import { DIALOG_PRESET } from './presets/dialog.preset';
import { INPUTTEXT_PRESET } from './presets/inputtext.preset';
import { PRIMARY_PRESET } from './presets/primary.preset';
import { SELECTBUTTON_PRESET } from './presets/selectbutton.preset';
import { TOGGLEBUTTON_PRESET } from './presets/togglebutton.preset';

export const PRIMENG_PRESET: Preset = definePreset(Aura, {
  components: {
    button: BUTTON_PRESET,
    dialog: DIALOG_PRESET,
    inputtext: INPUTTEXT_PRESET,
    selectbutton: SELECTBUTTON_PRESET,
    togglebutton: TOGGLEBUTTON_PRESET,
  },
  semantic: {
    primary: PRIMARY_PRESET,
    colorScheme: COLOR_SCHEME_PRESET,
  },
});
