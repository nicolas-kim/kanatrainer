/*
 * The romaji answer field is a one-row <textarea>, not an <input>: Chrome for Android shows its
 * password/payment/address bar above the keyboard on every text input with saved data, whatever
 * its autocomplete value, and never on a textarea. These helpers keep it a single line.
 */

/** A line break the browser is about to insert (Enter, or the keyboard's action key). */
export function isLineBreak(event: Event): boolean {
  return (
    event instanceof InputEvent &&
    (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph')
  );
}

/** Removes line breaks that still got in, from a paste or a drop. */
export function dropLineBreaks(field: HTMLTextAreaElement): void {
  if (/[\r\n]/.test(field.value)) {
    field.value = field.value.replace(/[\r\n]+/g, '');
  }
}
