/**
 * True when a modifier is held, so arrow-key handlers leave browser and OS
 * shortcuts (Alt+← back, Cmd+← line start, Shift+← selection) alone.
 */
export function hasModifierKey(e: KeyboardEvent): boolean {
  return e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;
}
