import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { EmptyState, InlineMessage, Text, TextField } from '../../components/ui';
import { useSearchPeople } from '../../features/social/api';
import { PersonList } from '../../features/social/PersonList';
import { errorKey } from '../../lib/errors';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { useTheme } from '../../theme';

/** Explore: people search for now (the explore feed comes with posts). */
export default function ExploreTab() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), 350);
  const results = useSearchPeople(query);
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <PersonList
        people={query.length >= 2 ? (results.data ?? []) : []}
        header={
          <View style={{ gap: t.spacing.xs }}>
            <TextField
              label={tr('people.searchLabel')}
              placeholder={tr('people.searchPlaceholder')}
              value={text}
              onChangeText={setText}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              maxLength={60}
            />
            {results.isError ? <InlineMessage tone="danger" text={tr(errorKey(results.error))} /> : null}
            {query.length >= 2 && results.isSuccess && results.data.length === 0 ? <Text tone="secondary">{tr('people.noResults')}</Text> : null}
          </View>
        }
        empty={query.length < 2 ? <EmptyState icon={Search} title={tr('people.title')} body={tr('people.hint')} /> : undefined}
      />
    </View>
  );
}
