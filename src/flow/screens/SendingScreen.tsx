import { Button, PaperWindow } from '@/ui';

export function SendingScreen({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  return (
    <PaperWindow
      data-step="sending"
      title="Отправляем ответы…"
      footer={
        <Button tone="primary" onClick={onRetry}>
          Повторить
        </Button>
      }
    >
      <p role="status">
        {failed
          ? 'Пока не получилось отправить. Проверьте интернет — мы повторим сами, можно и нажать «Повторить».'
          : 'Подождите несколько секунд и не закрывайте вкладку.'}
      </p>
    </PaperWindow>
  );
}
