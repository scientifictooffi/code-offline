import { Button, PaperWindow } from '@/ui';
import type { StepProps } from '../types';

/**
 * ЗАГЛУШКА шага. Показывает название шага и кнопку «Далее».
 * Чтобы подменить: в flow/registry.ts укажите настоящий компонент для нужного шага.
 */
export function PlaceholderStep({ session, complete }: StepProps) {
  return (
    <PaperWindow
      data-step={session.step}
      title={`Шаг «${session.step}»`}
      footer={
        <Button tone="primary" onClick={() => complete()}>
          Далее
        </Button>
      }
    >
      <p data-placeholder>Заглушка: здесь будет содержимое шага «{session.step}».</p>
    </PaperWindow>
  );
}
