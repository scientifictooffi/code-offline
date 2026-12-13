import { PaperWindow } from '@/ui';

/** Финальный экран. Место под разбор ответов посттеста наполняет этап 2 (см. data-slot="review"). */
export function DoneStep() {
  return (
    <PaperWindow data-step="done" title="Спасибо!">
      <p>Вы прошли урок до конца. Ваши ответы отправлены.</p>
      <section data-slot="review" aria-label="Разбор ответов посттеста" />
    </PaperWindow>
  );
}
