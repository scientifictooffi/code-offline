import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'primary' | 'secondary';
};

export function Button({ tone = 'secondary', className, type = 'button', ...rest }: Props) {
  const cls = [styles.button, tone === 'primary' ? styles.primary : styles.secondary, className]
    .filter(Boolean)
    .join(' ');
  return <button type={type} className={cls} {...rest} />;
}
