export function blockInvalidNumberKey(
  event: KeyboardEvent,
  allowDecimal = false
): void {
  const blocked = allowDecimal ? ['-', '+', 'e', 'E'] : ['-', '+', 'e', 'E', '.'];
  if (blocked.includes(event.key)) {
    event.preventDefault();
  }
}

export function sanitizeAndSyncIntegerInput(
  input: HTMLInputElement,
  min: number,
  max: number
): number {
  const raw = input.value.trim();
  if (raw === '') {
    input.value = String(min);
    return min;
  }
  const numeric = Math.floor(Number(raw));
  const safeMax = Math.max(min, max);
  const clamped = Number.isFinite(numeric)
    ? Math.max(min, Math.min(safeMax, numeric))
    : min;
  input.value = String(clamped);
  return clamped;
}
