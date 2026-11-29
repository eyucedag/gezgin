import { Settings2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/ui';

export function ConfigMissing() {
  const { t } = useTranslation();
  return <EmptyState icon={Settings2} title={t('config.missingTitle')} body={t('config.missingBody')} />;
}
