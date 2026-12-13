import { describe, expect, it } from 'vitest';
import { nicknameError, normalizeNickname } from './nickname';

describe('nickname', () => {
  it('accepts 2-20 characters after trim and keeps the case', () => {
    expect(normalizeNickname('  Ан ')).toBe('Ан');
    expect(normalizeNickname('MixedCase_7')).toBe('MixedCase_7');
    expect(normalizeNickname('a'.repeat(20))).toHaveLength(20);
  });

  it('rejects empty, too short and too long', () => {
    expect(normalizeNickname('   ')).toBeNull();
    expect(normalizeNickname(' a ')).toBeNull();
    expect(normalizeNickname('a'.repeat(21))).toBeNull();
    expect(nicknameError('')).toMatch(/Введите/);
    expect(nicknameError('a')).toMatch(/не меньше 2/);
    expect(nicknameError('a'.repeat(21))).toMatch(/не больше 20/);
    expect(nicknameError('ok')).toBeNull();
  });
});
