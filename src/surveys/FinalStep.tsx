import { useState } from 'react';
import { Button, PaperWindow, RadioGroup, Scale, TextArea } from '@/ui';
import type { StepProps } from '@/flow/types';

const PREF = [
  { value: 'first', label: 'Первый' },
  { value: 'second', label: 'Второй' },
  { value: 'same', label: 'Одинаково' },
] as const;

const MORE = [
  { value: 'yes', label: 'Да' },
  { value: 'unsure', label: 'Не знаю' },
  { value: 'no', label: 'Нет' },
] as const;

type Pref = (typeof PREF)[number]['value'];
type More = (typeof MORE)[number]['value'];

export function FinalStep({ session, complete }: StepProps) {
  const [pref, setPref] = useState<Pref | null>(null);
  const [why, setWhy] = useState('');
  const [vs, setVs] = useState<number | null>(null);
  const [more, setMore] = useState<More | null>(null);
  const valid = pref !== null && vs !== null && more !== null;

  const submit = () => {
    if (!valid) return;
    const created = Date.parse(session.createdAt);
    complete({
      final_pref: pref,
      final_why: why.trim() || null,
      final_vs_video: vs,
      final_more: more,
      total_ms: Number.isNaN(created) ? null : Math.max(0, Date.now() - created),
    });
  };

  return (
    <PaperWindow
      data-step={session.step}
      title="Последние вопросы"
      footer={
        <Button tone="primary" onClick={submit} disabled={!valid}>
          Завершить
        </Button>
      }
    >
      <RadioGroup legend="Какой эпизод понравился больше?" options={PREF} value={pref} onChange={setPref} />
      <TextArea label="Почему?" hint="Необязательно, 1–2 предложения." value={why} onChange={setWhy} maxLength={500} rows={3} />
      <Scale
        legend="По сравнению с обычными видеоуроками этот урок был…"
        low="гораздо скучнее"
        high="гораздо интереснее"
        value={vs}
        onChange={setVs}
      />
      <RadioGroup
        legend="Хотели бы вы пройти ещё один урок в таком формате?"
        options={MORE}
        value={more}
        onChange={setMore}
      />
    </PaperWindow>
  );
}
