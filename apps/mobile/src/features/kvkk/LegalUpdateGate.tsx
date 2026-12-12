import { router } from 'expo-router';
import { FileCheck } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, InlineMessage, Screen, SectionCard, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useDeleteAccount, useExportMyData } from '../account/api';
import { confirmDeleteAccount } from '../account/confirmDelete';
import { signOut } from '../auth/api';
import { useAcceptLegalUpdates } from './api';
import type { LegalUpdates } from './legalUpdate';

/**
 * Shown by the root guard when a legal text changed since the user accepted it.
 * Terms / cross-border transfer: accept, sign out or delete the account (the app stays closed until then).
 * Privacy notice only: shown as updated, one tap to continue. Emergency stays reachable.
 */
export function LegalUpdateGate({ updates }: { updates: LegalUpdates }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const accept = useAcceptLegalUpdates();
  const exportData = useExportMyData();
  const deleteAccount = useDeleteAccount();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const mustAccept = updates.accept.length > 0;
  const docs = [...updates.accept, ...updates.notice];

  const doSignOut = () => {
    setSignOutError(null);
    signOut().catch((e: unknown) => setSignOutError(errorKey(e)));
  };

  return (
    <Screen>
      <Text variant="heading">{tr(mustAccept ? 'legalUpdate.title' : 'legalUpdate.noticeTitle')}</Text>
      <Text tone="secondary">{tr(mustAccept ? 'legalUpdate.body' : 'legalUpdate.noticeBody')}</Text>
      {docs.map((d) => (
        <SectionCard key={d} dense icon={FileCheck} tint={1} title={tr(`legal.${d}.title`)}>
          <Text variant="caption" tone="secondary">
            {tr(updates.accept.includes(d) ? 'legalUpdate.needsAcceptance' : 'legalUpdate.forInformation')}
          </Text>
          <Button variant="ghost" fullWidth={false} label={tr('auth.signUp.readDocument')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: d } })} />
        </SectionCard>
      ))}
      {accept.error ? <InlineMessage tone="danger" text={tr(errorKey(accept.error))} /> : null}
      <Button label={tr(mustAccept ? 'legalUpdate.accept' : 'legalUpdate.ok')} loading={accept.isPending} onPress={() => accept.mutate(docs)} />
      {mustAccept ? (
        <View style={{ gap: t.spacing.xs }}>
          <Text variant="caption" tone="secondary">
            {tr('legalUpdate.declineHint')}
          </Text>
          {signOutError ? <InlineMessage tone="danger" text={tr(signOutError)} /> : null}
          <Button label={tr('auth.signOut')} variant="secondary" onPress={doSignOut} />
          {exportData.error ? <InlineMessage tone="danger" text={tr(errorKey(exportData.error))} /> : null}
          {deleteAccount.error ? <InlineMessage tone="danger" text={tr(errorKey(deleteAccount.error))} /> : null}
          <Button
            label={tr('account.delete')}
            variant="ghost"
            loading={deleteAccount.isPending || exportData.isPending}
            onPress={() => confirmDeleteAccount(tr, { exportData: () => exportData.mutate(), deleteAccount: () => deleteAccount.mutate() })}
          />
        </View>
      ) : null}
      <Button label={tr('emergency.open')} variant="ghost" onPress={() => router.push('/emergency')} />
    </Screen>
  );
}
