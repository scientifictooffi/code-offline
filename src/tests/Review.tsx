import { CodeBlock, renderInline } from '@/ui';
import { formFor } from '@/session/cells';
import type { Session } from '@/session/types';
import { getForm, loadTests } from './logic';
import { DONT_KNOW, DONT_KNOW_TEXT } from './types';

/** Разбор посттеста на экране done. Без локально сохранённых ответов ничего не показывает. */
export function PosttestReview({ session }: { session: Session }) {
  const answers = loadTests(session).post;
  if (!answers || answers.length === 0) return null;
  const items = getForm(formFor(session.formOrder, 'post'));
  const byItem = new Map(answers.map((a) => [a.item, a]));
  const total = items.filter((it) => byItem.get(it.id)?.option === it.correct).length;
  const text = (item: (typeof items)[number], id: string) =>
    id === DONT_KNOW ? DONT_KNOW_TEXT : renderInline(item.options.find((o) => o.id === id)?.text ?? '');

  return (
    <section data-slot="review" aria-label="Разбор ответов посттеста">
      <h2>
        Ваш результат: {total} из {items.length}
      </h2>
      <ol style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16, paddingLeft: 20 }}>
        {items.map((item, i) => {
          const a = byItem.get(item.id);
          const ok = a?.option === item.correct;
          return (
            <li key={item.id} data-correct={ok}>
              <p style={{ margin: '0 0 8px' }}>
                <strong>Задание {i + 1}.</strong> {item.prompt}
              </p>
              {item.code ? <CodeBlock code={item.code} /> : null}
              <p style={{ margin: '8px 0 0', fontWeight: 600 }}>
                {ok ? '✓ Верно' : '✗ Неверно'}
              </p>
              <p style={{ margin: '4px 0 0' }}>Ваш ответ: {a ? text(item, a.option) : '—'}</p>
              {!ok ? <p style={{ margin: '4px 0 0' }}>Правильный ответ: {text(item, item.correct)}</p> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
