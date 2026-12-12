import { useMemo } from 'react';
import { useMyConsents } from './api';
import { pendingLegalUpdates, type LegalUpdates } from './legalUpdate';

/**
 * Legal texts changed since I accepted them; null while unknown (not loaded, offline without a saved copy).
 * Unknown never blocks the app: the check runs again once the records arrive.
 */
export function useLegalUpdates(): LegalUpdates | null {
  const consents = useMyConsents();
  return useMemo(() => (consents.data ? pendingLegalUpdates(consents.data) : null), [consents.data]);
}
