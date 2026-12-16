/** keydown keyCode while an IME owns the key (Safari fires the confirming Enter after compositionend). */
const IME_PROCESS_KEY_CODE = 229;

/** True while a Japanese IME composition is in progress: the value is not a typed answer yet. */
export function isComposing(event: Event): boolean {
  if (event instanceof KeyboardEvent) {
    return event.isComposing || event.keyCode === IME_PROCESS_KEY_CODE;
  }
  return event instanceof InputEvent && event.isComposing;
}
