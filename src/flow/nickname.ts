export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;

/** Никнейм после trim или null, если не подходит. В сессию пишется как введено (trim), без нормализации. */
export function normalizeNickname(input: string): string | null {
  const value = input.trim();
  return value.length >= NICKNAME_MIN && value.length <= NICKNAME_MAX ? value : null;
}

export function nicknameError(input: string): string | null {
  const length = input.trim().length;
  if (length === 0) return 'Введите никнейм.';
  if (length < NICKNAME_MIN) return `Никнейм: не меньше ${NICKNAME_MIN} символов.`;
  if (length > NICKNAME_MAX) return `Никнейм: не больше ${NICKNAME_MAX} символов.`;
  return null;
}
