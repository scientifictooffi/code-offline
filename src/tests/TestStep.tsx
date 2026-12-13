import { useEffect, useRef, useState } from 'react';
import { Button, CodeBlock, PaperWindow, Progress, RadioGroup, renderInline } from '@/ui';
import { formFor, type TestPhase } from '@/session/cells';
import type { StepProps } from '@/flow/types';
import { getForm, isFast, ITEMS_PER_FORM, loadTests, optionsFor, saveAnswers, scoreAnswers, type StoredAnswer } from './logic';
import { DONT_KNOW } from './types';

function TestStep({ session, complete, log, phase }: StepProps & { phase: TestPhase }) {
  const form = formFor(session.formOrder, phase);
  const items = getForm(form);
  const [answers, setAnswers] = useState<StoredAnswer[]>(() => loadTests(session)[phase] ?? []);
  const [choice, setChoice] = useState<string | null>(null);
  const shownAt = useRef(0);
  const finished = useRef(false);
  const index = answers.length;
  const item = index < items.length ? items[index] : null;

  // Время отсчитывается от показа задания.
  useEffect(() => {
    shownAt.current = Date.now();
  }, [index]);

  const finish = (all: StoredAnswer[]) => {
    if (finished.current) return;
    finished.current = true;
    const { E1, E2 } = scoreAnswers(items, all);
    const fast = isFast(all) || (phase === 'post' && session.fast_flag === true);
    complete(
      phase === 'pre'
        ? { pre_form: form, pre_E1: E1, pre_E2: E2, fast_flag: fast }
        : { post_form: form, post_E1: E1, post_E2: E2, fast_flag: fast },
    );
  };

  // Все ответы уже даны, но шаг не завершён (перезагрузка в момент перехода).
  useEffect(() => {
    if (item === null) finish(answers);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (item === null) return <PaperWindow data-step={session.step} title="Тест завершён">
        <p>Сохраняем ответы…</p>
      </PaperWindow>;

  const options = optionsFor(item, session.sessionId);

  const submit = () => {
    if (choice === null) return;
    const answer: StoredAnswer = {
      item: item.id,
      option: choice,
      correct: choice === item.correct,
      ms: Math.max(0, Date.now() - shownAt.current),
    };
    log({ type: 'test_answer', data: { phase, form, ...answer } });
    const next = [...answers, answer];
    saveAnswers(session, phase, next);
    setChoice(null);
    setAnswers(next);
    if (next.length >= ITEMS_PER_FORM) finish(next);
  };

  return (
    <PaperWindow
      data-step={session.step}
      title={`Задание ${index + 1}`}
      footer={
        <Button tone="primary" onClick={submit} disabled={choice === null}>
          {index + 1 === items.length ? 'Завершить' : 'Далее'}
        </Button>
      }
    >
      <Progress current={index + 1} total={items.length} />
      {/* key сбрасывает выбор и фокус при смене задания */}
      <div key={item.id} style={{ display: 'contents' }}>
        <p style={{ margin: 0, fontWeight: 600 }}>{item.prompt}</p>
        {item.code ? <CodeBlock code={item.code} /> : null}
        <RadioGroup
          legend="Выберите один ответ"
          layout="column"
          name={`item-${item.id}`}
          options={options.map((o) => ({
            value: o.id,
            label: o.id === DONT_KNOW ? o.text : renderInline(o.text),
          }))}
          value={choice}
          onChange={setChoice}
        />
      </div>
    </PaperWindow>
  );
}

export function PretestStep(props: StepProps) {
  return <TestStep {...props} phase="pre" />;
}

export function PosttestStep(props: StepProps) {
  return <TestStep {...props} phase="post" />;
}
