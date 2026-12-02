import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Avatar, Text, TextField, type TextFieldProps } from '../../components/ui';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { useTheme } from '../../theme';
import { avatarPublicUrl } from '../profile/api';
import { useSearchPeople } from '../social/api';
import { completeMention, trailingMention } from './mentions';

/** Text field that suggests people while an "@name" is being typed at the end of the text. */
export function MentionInput({ value, onChangeText, ...rest }: TextFieldProps & { value: string; onChangeText: (v: string) => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const partial = trailingMention(value);
  const query = useDebouncedValue(partial ?? '', 250);
  const people = useSearchPeople(partial !== null && query.length >= 2 ? query : '');
  const suggestions = partial !== null && query.length >= 2 ? (people.data ?? []).slice(0, 5) : [];
  return (
    <View style={{ gap: t.spacing.xxs }}>
      <TextField value={value} onChangeText={onChangeText} hint={rest.hint ?? tr('mentions.hint')} {...rest} />
      {suggestions.length > 0 ? (
        <View style={{ borderRadius: t.radius.button, borderWidth: 1, borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised }}>
          {suggestions.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={tr('mentions.pick', { name: p.display_name })}
              onPress={() => onChangeText(completeMention(value, p.username))}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, padding: t.spacing.xs, minHeight: 44, opacity: pressed ? 0.8 : 1 })}
            >
              <Avatar uri={avatarPublicUrl(p.avatar_path)} name={p.display_name} size={28} />
              <Text variant="bodyStrong">{p.display_name}</Text>
              <Text tone="secondary">@{p.username}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
