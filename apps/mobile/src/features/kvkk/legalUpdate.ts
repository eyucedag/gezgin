import { LEGAL_VERSIONS, NOTICE_DOCS, RECONSENT_DOCS, type LegalUpdateDoc } from '@gezgin/shared';
import { activeConsent, type ConsentRow } from './api';

export interface LegalUpdates {
  /** texts that must be accepted again (terms, cross-border transfer) */
  accept: LegalUpdateDoc[];
  /** texts that are only shown as updated (privacy notice) */
  notice: LegalUpdateDoc[];
}

/**
 * Which legal texts have a newer version than the one I accepted (or none accepted at all).
 * `versions` is injectable for tests; the app uses the current LEGAL_VERSIONS.
 */
export function pendingLegalUpdates(rows: readonly ConsentRow[], versions: Record<LegalUpdateDoc, string> = LEGAL_VERSIONS): LegalUpdates {
  const outdated = (d: LegalUpdateDoc) => activeConsent(rows, d)?.version !== versions[d];
  return { accept: RECONSENT_DOCS.filter(outdated), notice: NOTICE_DOCS.filter(outdated) };
}

export const hasLegalUpdates = (u: LegalUpdates) => u.accept.length + u.notice.length > 0;
