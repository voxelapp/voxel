/** Full screen reader header: shown when the pointer touches the top edge, hidden once it moves clearly below the bar. */
export const EDGE = 8
export const BAR = 52
export function revealHeader(y: number, shown: boolean): boolean {
  if (y <= EDGE) return true
  if (shown && y <= BAR + 12) return true
  return false
}
