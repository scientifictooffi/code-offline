/** Ячейки перекрёстного дизайна и производные правила. Участнику ячейка не показывается. */

export const CELLS = ['1AB', '1BA', '2AB', '2BA'] as const;
export type Cell = (typeof CELLS)[number];
export type Group = 1 | 2;
export type FormOrder = 'AB' | 'BA';
export type FormId = 'A' | 'B';
export type Episode = 1 | 2;
export type TestPhase = 'pre' | 'post';

export function isCell(value: unknown): value is Cell {
  return typeof value === 'string' && (CELLS as readonly string[]).includes(value);
}

export function parseCell(cell: Cell): { group: Group; formOrder: FormOrder } {
  return { group: Number(cell[0]) as Group, formOrder: cell.slice(1) as FormOrder };
}

export function makeCell(group: Group, formOrder: FormOrder): Cell {
  return `${group}${formOrder}` as Cell;
}

export function randomCell(random: () => number = Math.random): Cell {
  return CELLS[Math.min(CELLS.length - 1, Math.floor(random() * CELLS.length))];
}

/** Форма игрового слоя: встроенная (внутри окон истории) или внешняя (панель и всплывающие окна). */
export type LayerForm = 'inner' | 'outer';

/** Каждый участник видит обе формы. Группа 1: эпизод 1 встроенная, эпизод 2 внешняя. Группа 2: наоборот. */
export function layerFormFor(group: Group, episode: Episode): LayerForm {
  return (group === 1) === (episode === 1) ? 'inner' : 'outer';
}

/** AB: претест форма A, посттест форма B. BA: наоборот. */
export function formFor(formOrder: FormOrder, phase: TestPhase): FormId {
  const [pre, post] = formOrder.split('') as [FormId, FormId];
  return phase === 'pre' ? pre : post;
}
