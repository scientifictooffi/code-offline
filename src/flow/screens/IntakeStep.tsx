import { useState, type FormEvent } from 'react';
import { Button, PaperWindow, RadioGroup, TextField } from '@/ui';
import type { Level3 } from '@/session/types';
import { nicknameError, normalizeNickname, NICKNAME_MAX } from '../nickname';
import type { StepProps } from '../types';

const LEVEL3 = [
  { value: 'no', label: 'Нет' },
  { value: 'some', label: 'Немного' },
  { value: 'yes', label: 'Да' },
] as const satisfies ReadonlyArray<{ value: Level3; label: string }>;

const YES_NO = [
  { value: 'no', label: 'Нет' },
  { value: 'yes', label: 'Да' },
] as const;

export function IntakeStep({ complete }: StepProps) {
  const [nickname, setNickname] = useState('');
  const [python, setPython] = useState<Level3 | null>(null);
  const [prog, setProg] = useState<Level3 | null>(null);
  const [seen, setSeen] = useState<'no' | 'yes' | null>(null);
  const [touched, setTouched] = useState(false);

  const nick = normalizeNickname(nickname);
  const valid = nick !== null && python !== null && prog !== null && seen !== null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    complete({ nickname: nick, intake_python: python, intake_prog: prog, intake_seen: seen });
  };

  return (
    <PaperWindow data-step="intake" title="Несколько вопросов о вас">
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        <TextField
          label="Никнейм"
          hint="Придумайте никнейм или введите код, если вам его выдали. Не указывайте настоящее имя."
          value={nickname}
          onChange={setNickname}
          error={touched ? nicknameError(nickname) : null}
          autoComplete="off"
          maxLength={NICKNAME_MAX + 20}
        />
        <RadioGroup legend="Изучали ли вы Python раньше?" options={LEVEL3} value={python} onChange={setPython} />
        <RadioGroup
          legend="Есть ли у вас опыт программирования на любом языке?"
          options={LEVEL3}
          value={prog}
          onChange={setProg}
        />
        <RadioGroup legend="Проходили ли вы этот урок раньше?" options={YES_NO} value={seen} onChange={setSeen} />
        {touched && !valid && nicknameError(nickname) === null ? (
          <p role="alert" style={{ margin: 0, color: 'var(--error-ink)', fontWeight: 600 }}>
            Ответьте на все вопросы.
          </p>
        ) : null}
        <div>
          <Button type="submit" tone="primary">
            Далее
          </Button>
        </div>
      </form>
    </PaperWindow>
  );
}
