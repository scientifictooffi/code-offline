import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CodeBlock } from './CodeBlock';
import { tokenizeLine } from './tokenize';

const CODE = `name = input("Как вас зовут? ")
print("Сәлем, " + ___ + "!")`;

describe('CodeBlock', () => {
  it('keeps the line count and the indentation', () => {
    const { container } = render(<CodeBlock code={'if x:\n    print(1)'} />);
    const lines = container.querySelectorAll('[data-line]');
    expect(lines).toHaveLength(2);
    expect(lines[1].lastElementChild!.textContent).toBe('    print(1)');
  });

  it('tokenizes functions, operators, strings, numbers and comments', () => {
    expect(tokenizeLine('x = int(input("a"))  # ok').map((t) => t.kind)).toEqual([
      'text',
      'operator',
      'text',
      'func',
      'text',
      'func',
      'text',
      'string',
      'text',
      'comment',
    ]);
    expect(tokenizeLine('if x and 5:').map((t) => t.kind)).toContain('number');
  });

  it('renders an empty slot for the ___ mark', () => {
    const { container } = render(<CodeBlock code={CODE} slot={{ value: null }} />);
    expect(container.querySelector('[data-slot="empty"]')).toBeInTheDocument();
  });

  it('puts the chosen value into the slot', () => {
    const { container } = render(<CodeBlock code={CODE} slot={{ value: 'name' }} />);
    expect(container.querySelector('[data-slot="filled"]')?.textContent).toBe('name');
  });
});
