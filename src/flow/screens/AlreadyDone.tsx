import { PaperWindow } from '@/ui';

/** Показывается, когда в этом браузере прохождение уже завершено: новое не начинается. */
export function AlreadyDone() {
  return (
    <PaperWindow data-step="already-done" title="Вы уже прошли урок">
      <p>Спасибо за участие! Повторно пройти урок в этом браузере нельзя.</p>
    </PaperWindow>
  );
}
