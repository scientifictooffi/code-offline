export type TokenKind = 'keyword' | 'string' | 'number' | 'comment' | 'slot' | 'text';

export interface Token {
  kind: TokenKind;
  text: string;
}

const PATTERN =
  /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\[ \? \])|(\b\d+(?:\.\d+)?\b)|(\b(?:if|else|print|True|False)\b)/g;

const KINDS: TokenKind[] = ['comment', 'string', 'slot', 'number', 'keyword'];

/** Минимальный разбор одной строки Python: ключевые слова, строки, числа, комментарии и метка «[ ? ]». */
export function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of line.matchAll(PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ kind: 'text', text: line.slice(last, index) });
    const group = match.findIndex((value, i) => i > 0 && value !== undefined);
    tokens.push({ kind: KINDS[group - 1], text: match[0] });
    last = index + match[0].length;
  }
  if (last < line.length) tokens.push({ kind: 'text', text: line.slice(last) });
  return tokens;
}
