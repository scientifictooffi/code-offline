import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CodeBlock } from './CodeBlock';
import { tokenizeLine } from './tokenize';

const CODE = `rain = True

if rain:
    print("Взять зонт")
else:
    print("Идти без зонта")`;

describe('CodeBlock', () => {
  it('keeps the line count and the indentation', () => {
    const { container } = render(<CodeBlock code={CODE} />);
    const lines = container.querySelectorAll('[data-line]');
    expect(lines).toHaveLength(6);
    const source = (i: number) => lines[i].lastElementChild!.textContent;
    expect(source(3)).toBe('    print("Взять зонт")');
    expect(source(1)).toBe('');
    expect(source(0)).toBe('rain = True');
  });

  it('tokenizes keywords, strings, numbers and comments', () => {
    expect(tokenizeLine('if x >= 50:  # ok').map((t) => t.kind)).toEqual(['keyword', 'text', 'number', 'text', 'comment']);
    expect(tokenizeLine('print("if 5")').map((t) => t.kind)).toEqual(['keyword', 'text', 'string', 'text']);
  });

  it('renders an empty slot for the [ ? ] mark', () => {
    const { container } = render(<CodeBlock code="if light [ ? ] 50:" slot={{ value: null }} />);
    expect(container.querySelector('[data-slot="empty"]')).toBeInTheDocument();
    expect(container.textContent).not.toContain('[ ? ]');
  });
});
