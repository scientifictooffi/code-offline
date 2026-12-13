import { useState } from 'react';
import { Button, PaperWindow, Scale } from '@/ui';
import type { SessionPatch } from '@/session/types';
import type { StepProps } from '@/flow/types';

export const SURVEY_QUESTIONS = [
  'Мне было интересно',
  'Мне понравилось проходить этот эпизод',
  'Мне хотелось узнать, что будет дальше',
  'Мои решения влияли на то, что происходило',
  'Объяснения были понятны',
  'Этот эпизод был для меня сложным',
] as const;

function Survey({ complete, log, session, survey }: StepProps & { survey: 's1' | 's2' }) {
  const [values, setValues] = useState<Array<number | null>>(() => SURVEY_QUESTIONS.map(() => null));
  const done = values.every((v) => v !== null);

  const submit = () => {
    if (!done) return;
    const patch: Record<string, number> = {};
    values.forEach((value, i) => {
      const q = `q${i + 1}`;
      log({ type: 'survey_answer', data: { survey, q, value: value as number } });
      patch[`${survey}_${q}`] = value as number;
    });
    complete(patch as SessionPatch);
  };

  return (
    <PaperWindow
      data-step={session.step}
      title="Несколько вопросов об эпизоде"
      footer={
        <Button tone="primary" onClick={submit} disabled={!done}>
          Далее
        </Button>
      }
    >
      <p style={{ margin: 0 }}>Оцените, насколько вы согласны с каждым утверждением.</p>
      {SURVEY_QUESTIONS.map((text, i) => (
        <Scale
          key={text}
          legend={text}
          name={`${survey}-q${i + 1}`}
          low="Совсем не согласен(на)"
          high="Полностью согласен(на)"
          value={values[i]}
          onChange={(v) => setValues((prev) => prev.map((p, j) => (j === i ? v : p)))}
        />
      ))}
    </PaperWindow>
  );
}

export function Survey1Step(props: StepProps) {
  return <Survey {...props} survey="s1" />;
}

export function Survey2Step(props: StepProps) {
  return <Survey {...props} survey="s2" />;
}
