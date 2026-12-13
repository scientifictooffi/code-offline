import { PaperWindow } from '@/ui';

export function Loading({ text = 'Загрузка…' }: { text?: string }) {
  return (
    <PaperWindow data-step="loading">
      <p role="status">{text}</p>
    </PaperWindow>
  );
}
