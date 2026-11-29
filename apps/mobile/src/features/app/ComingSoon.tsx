import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/ui';

/** Honest placeholder for sections that arrive in a later phase. No fake actions. */
export function ComingSoon({ section, icon }: { section: 'map' | 'routes' | 'explore' | 'messages' | 'notifications'; icon: LucideIcon }) {
  const { t } = useTranslation();
  return <EmptyState icon={icon} title={t(`comingSoon.${section}.title`)} body={t(`comingSoon.${section}.body`)} />;
}
