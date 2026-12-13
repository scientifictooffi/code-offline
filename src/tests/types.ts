export interface TestOption {
  id: string;
  /** Текст варианта; `фрагменты в обратных кавычках` показываются как код. */
  text: string;
}

export interface TestItem {
  /** 'A1'…'B10'. */
  id: string;
  /** 1 — задания 1–5 (переменные, input, int), 2 — задания 6–10 (условия, and/or). */
  episode: 1 | 2;
  prompt: string;
  code?: string;
  /** Три варианта; «Не знаю» добавляет экран. */
  options: readonly [TestOption, TestOption, TestOption];
  correct: string;
}

/** Идентификатор варианта «Не знаю». */
export const DONT_KNOW = 'dk';
export const DONT_KNOW_TEXT = 'Не знаю';
