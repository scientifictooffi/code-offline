import { PaperWindow } from '@/ui';
import { PosttestReview } from '@/tests/Review';
import type { StepProps } from '../types';

/** Финальный экран: благодарность и разбор посттеста (если ответы сохранены локально). */
export function DoneStep({ session }: Pick<StepProps, 'session'> & Partial<StepProps>) {
  return (
    <PaperWindow data-step="done" title="Спасибо!">
      <p>Вы прошли урок до конца. Ваши ответы отправлены.</p>
      <PosttestReview session={session} />
    </PaperWindow>
  );
}
