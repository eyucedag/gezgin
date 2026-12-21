import { categoryColors } from '@gezgin/design-tokens';
import { subcategoryBySlug } from '@gezgin/shared';
import type { ReactNode } from 'react';
import { t } from '../lib/i18n';
import { canGoBack, goBack } from '../lib/router';

export function Loading() {
  return (
    <div role="status" className="skeleton-wrap">
      <span className="sr-only">{t('web.common.loading')}</span>
      <div className="skeleton" aria-hidden />
      <div className="skeleton short" aria-hidden />
      <div className="skeleton" aria-hidden />
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="alert bad" role="alert">
      {message} {onRetry ? <button className="btn ghost" onClick={onRetry}>{t('web.common.retry')}</button> : null}
    </div>
  );
}

export function Empty({ children }: { children?: ReactNode }) {
  return <p className="empty muted">{children ?? t('web.common.empty')}</p>;
}

export function CategoryDot({ subcategory }: { subcategory: string }) {
  const cat = subcategoryBySlug(subcategory)?.category ?? '';
  const color = (categoryColors as Record<string, { base: string }>)[cat]?.base ?? '#5B6662';
  return <span className="dot" style={{ background: color }} aria-hidden />;
}

const tone: Record<string, string> = {
  approved: 'ok', resolved: 'ok', rejected: 'bad', changes_requested: 'warn', open: 'warn',
  pending_review: 'neutral', in_review: 'neutral', dismissed: 'neutral', pending: 'neutral', archived: 'neutral',
};
export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={`badge ${tone[status] ?? 'neutral'}`}>{label}</span>;
}

/** Goes back to the page the user came from (list position and filters are restored); `to` is used when there is none. */
export function BackLink({ to }: { to: string }) {
  return (
    <p>
      <a
        href={`#${to}`}
        onClick={(e) => {
          if (!canGoBack()) return;
          e.preventDefault();
          goBack(to);
        }}
      >
        {t('web.common.back')}
      </a>
    </p>
  );
}
