import type { Variant } from '@/scenario/types';

export const VARIANT_KEY = 'co.variant';

/** Коды маршрутов намеренно ничего не говорят участнику. */
export const VARIANT_CODES: Record<Variant, string> = { A: 'k7', B: 'm2' };

export function variantFromCode(code: string | undefined): Variant | null {
  if (code === VARIANT_CODES.A) return 'A';
  if (code === VARIANT_CODES.B) return 'B';
  return null;
}

export function variantPath(variant: Variant): string {
  return `/s/${VARIANT_CODES[variant]}`;
}

/** Берёт вариант из localStorage или назначает случайный и запоминает его. */
export function getOrAssignVariant(random: () => number = Math.random): Variant {
  try {
    const stored = window.localStorage.getItem(VARIANT_KEY);
    if (stored === 'A' || stored === 'B') return stored;
  } catch {
    // localStorage недоступен: вариант назначается без запоминания.
  }
  const variant: Variant = random() < 0.5 ? 'A' : 'B';
  try {
    window.localStorage.setItem(VARIANT_KEY, variant);
  } catch {
    // Ничего страшного: при следующем заходе выпадет новый вариант.
  }
  return variant;
}
