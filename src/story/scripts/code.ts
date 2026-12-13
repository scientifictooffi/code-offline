import type { CheckRow, Flags } from '../types';

export const N1_CODE = 'name = input("Как вас зовут? ")\nprint("Сәлем, " + ___ + "!")';
export const N2_CODE = 'count = ___\ntotal = count + 1\nprint(total)';

const ORDER_BAD = [
  'age = int(input("Ваш возраст? "))',
  'if age > 18:',
  '    discount = 5',
  'elif age > 60:',
  '    discount = 20',
  'else:',
  '    discount = 0',
].join('\n');

const ORDER_GOOD = [
  'age = int(input("Ваш возраст? "))',
  'if age > 60:',
  '    discount = 20',
  'elif age > 18:',
  '    discount = 5',
  'else:',
  '    discount = 0',
].join('\n');

export const N3_CODE = ORDER_BAD;
export const N3_CODE_FIXED = ORDER_GOOD;
export const N4_CODE = 'if student ___ has_card:\n    discount = 10';

const logicBlock = (op: 'and' | 'or') => `if student ${op} has_card:\n    discount = 10`;

/** Итоговая программа в финале: порядок условий и and/or в том виде, в каком их оставила героиня. */
export function finalCode(flags: Flags, fixed: boolean): string {
  const order = flags.order_bug && !fixed ? ORDER_BAD : ORDER_GOOD;
  const logic = logicBlock(flags.logic_bug && !fixed ? 'or' : 'and');
  return `${order}\n\n${logic}`;
}

interface Guest {
  name: string;
  expected: number;
  /** Что получилось при order_bug / logic_bug (по таблице сценария). */
  orderBug: number;
  logicBug: number;
}

const GUESTS: Guest[] = [
  { name: 'Тимур, 19, студент без карты', expected: 5, orderBug: 5, logicBug: 10 },
  { name: 'Ербол ата, 70', expected: 20, orderBug: 5, logicBug: 20 },
  { name: 'Айгерим, 25, не студентка, с картой', expected: 5, orderBug: 5, logicBug: 10 },
];

/** Таблица проверки N5; fixed — после «Исправить». */
export function checkRows(flags: Flags, fixed = false): CheckRow[] {
  return GUESTS.map((g) => {
    let got = g.expected;
    if (!fixed) {
      if (flags.logic_bug) got = g.logicBug;
      if (flags.order_bug && g.orderBug !== g.expected) got = g.orderBug;
    }
    return { guest: g.name, expected: `${g.expected}%`, got: `${got}%`, ok: got === g.expected };
  });
}
