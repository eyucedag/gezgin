import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, InlineMessage, Screen, Text } from '../../components/ui';
import { IMPORT_GROUPS, useImportEmergency } from '../../features/emergencyPoints/api';
import { errorKey } from '../../lib/errors';

/** Admin: fill the emergency layer from OpenStreetMap, one group at a time (moderator edits are kept). */
export default function EmergencyImport() {
  const { t: tr } = useTranslation();
  const run = useImportEmergency();
  const [results, setResults] = useState<Record<string, string>>({});
  return (
    <Screen>
      <Text tone="secondary">{tr('emergencyLayer.importBody')}</Text>
      {IMPORT_GROUPS.map((g) => (
        <Button
          key={g}
          label={results[g] ?? tr(`emergencyLayer.importGroups.${g}`)}
          variant="secondary"
          loading={run.isPending && run.variables === g}
          disabled={run.isPending}
          onPress={() =>
            run.mutate(g, {
              onSuccess: (r) => setResults((s) => ({ ...s, [g]: tr('emergencyLayer.importDone', { group: tr(`emergencyLayer.importGroups.${g}`), found: r.found, saved: r.saved }) })),
            })
          }
        />
      ))}
      {run.isError ? <InlineMessage tone="danger" text={tr(errorKey(run.error))} /> : null}
      <Text variant="caption" tone="secondary">
        {tr('emergencyLayer.source')}
      </Text>
    </Screen>
  );
}
