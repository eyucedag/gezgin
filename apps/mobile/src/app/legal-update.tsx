import { LegalUpdateGate } from '../features/kvkk/LegalUpdateGate';
import { useLegalUpdates } from '../features/kvkk/useLegalUpdates';

/** Updated legal texts to accept or acknowledge (the root guard sends signed-in users here). */
export default function LegalUpdate() {
  const updates = useLegalUpdates();
  return updates ? <LegalUpdateGate updates={updates} /> : null;
}
