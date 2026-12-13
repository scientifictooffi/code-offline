import { Button, PaperWindow } from '@/ui';
import type { StepProps } from '../types';

export function ConsentStep({ complete }: StepProps) {
  return (
    <PaperWindow
      data-step="consent"
      title="Учебное исследование: Python с нуля"
      footer={
        <Button tone="primary" onClick={() => complete()}>
          Согласен(на), начать
        </Button>
      }
    >
      <p>Это короткий урок Python в виде истории и два небольших теста. Всё вместе займёт 30–35 минут.</p>
      <p>
        Мы не собираем имя, почту и IP-адрес. Сохраняются только никнейм, который вы придумаете сами, ваши ответы и
        действия в уроке. Результаты используются в обобщённом виде в исследовательской работе.
      </p>
      <p>
        Участие добровольное. Прервать его можно в любой момент — просто закройте вкладку; продолжить можно позже с
        того же места в этом же браузере.
      </p>
    </PaperWindow>
  );
}
