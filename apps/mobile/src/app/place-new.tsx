import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { PlaceCreateInput } from '@gezgin/shared';
import { InlineMessage, LoadingState } from '../components/ui';
import { useIsAdmin } from '../features/places/api';
import { PlaceForm } from '../features/places/form/PlaceForm';
import { useSubmission } from '../features/submissions/api';

const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) ? n : NaN;
};

/**
 * Add a place. Admins publish directly; everyone else sends a suggestion to the moderation queue.
 * With `submissionId`, the submitter fixes a submission after "changes requested".
 */
export default function NewPlace() {
  const { t: tr } = useTranslation();
  const isAdmin = useIsAdmin();
  const params = useLocalSearchParams<{ lng?: string; lat?: string; name?: string; submissionId?: string }>();
  const submissionId = typeof params.submissionId === 'string' && params.submissionId ? params.submissionId : null;
  const submission = useSubmission(submissionId ?? '');

  if (submissionId) {
    if (submission.isPending) return <LoadingState />;
    const s = submission.data;
    if (!s || s.status !== 'changes_requested') return <InlineMessage tone="danger" text={tr('errors.forbidden')} />;
    return (
      <PlaceForm
        mode="fix"
        submissionId={s.id}
        feedback={s.reviewer_feedback}
        initial={{
          name: s.name,
          subcategory: s.subcategory,
          extraSubcategories: s.extra_subcategories,
          description: s.description,
          lng: s.lng,
          lat: s.lat,
          sensitivity: s.sensitivity === 'restricted' ? 'public' : s.sensitivity,
          attributes: s.attributes,
          sourceKind: s.source_kind as PlaceCreateInput['sourceKind'],
          sourceUrl: s.source_url ?? '',
        }}
      />
    );
  }

  const lng = num(params.lng);
  const lat = num(params.lat);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return <InlineMessage tone="danger" text={tr('errors.generic')} />;
  return (
    <PlaceForm
      mode={isAdmin ? 'admin' : 'suggest'}
      initial={{
        name: typeof params.name === 'string' ? params.name.slice(0, 120) : '',
        subcategory: '',
        extraSubcategories: [],
        description: '',
        lng,
        lat,
        sensitivity: 'public',
        attributes: {},
        sourceKind: isAdmin ? 'site_visit' : 'traveler',
        sourceUrl: '',
      }}
    />
  );
}

