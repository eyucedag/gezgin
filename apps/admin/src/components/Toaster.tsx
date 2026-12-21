import { t } from '../lib/i18n';
import { dismissToast, useToasts } from '../lib/toast';

export function Toaster() {
  const list = useToasts();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((x) => (
        <div key={x.id} className={`toast ${x.tone}`}>
          <span>{x.message}</span>
          <button type="button" className="toast-close" onClick={() => dismissToast(x.id)} aria-label={t('web.common.close')}>×</button>
        </div>
      ))}
    </div>
  );
}
