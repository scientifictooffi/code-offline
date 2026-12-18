import { useEffect, useRef, useState } from 'react';
import { Button, PaperWindow, TextArea } from '@/ui';
import type { StepProps } from '@/flow/types';

export const RETELL_MIN = 40;

export function RetellStep({ session, complete, log }: StepProps) {
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const [r1, setR1] = useState('');
  const [r2, setR2] = useState('');
  const [r3, setR3] = useState('');
  const valid = r1.trim().length >= RETELL_MIN;

  const submit = () => {
    if (!valid) return;
    const ms = Math.max(0, Date.now() - startedAt.current);
    const texts = [r1.trim(), r2.trim(), r3.trim()];
    texts.forEach((t, i) => log({ type: 'retell_answer', data: { q: i + 1, length: t.length, ms } }));
    complete({
      retell_1: texts[0],
      retell_2: texts[1] || null,
      retell_3: texts[2] || null,
      retell_ms: ms,
    });
  };

  return (
    <PaperWindow
      data-step={session.step}
      title="Расскажите об истории"
      footer={
        <Button tone="primary" onClick={submit} disabled={!valid}>
          Далее
        </Button>
      }
    >
      <TextArea
        label="Кратко перескажите, что произошло за день с Аружан и ботом (3–5 предложений)"
        hint={`Обязательный ответ, не меньше ${RETELL_MIN} символов.`}
        value={r1}
        onChange={setR1}
        maxLength={800}
      />
      <TextArea
        label="Какие ваши решения повлияли на то, чем закончилась история?"
        hint="Можно пропустить."
        value={r2}
        onChange={setR2}
        maxLength={400}
      />
      <TextArea
        label="Почему Гульнар апай и гости в финале отреагировали именно так?"
        hint="Можно пропустить."
        value={r3}
        onChange={setR3}
        maxLength={400}
      />
    </PaperWindow>
  );
}
