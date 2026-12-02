import { LIMITS } from '@gezgin/shared';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, InlineMessage, Text, TextField } from '../../components/ui';
import { useTheme } from '../../theme';

/** Up to 3 short free-text skills: type, "Ekle", remove with ×. */
export function CustomSkillsField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const full = value.length >= LIMITS.maxCustomSkills;
  const add = () => {
    const s = text.trim().replace(/\s+/g, ' ');
    if (s.length < LIMITS.customSkillMin) return setError('validation.customSkill.tooShort');
    if (s.length > LIMITS.customSkillMax) return setError('validation.customSkill.tooLong');
    if (value.some((v) => v.toLocaleLowerCase('tr-TR') === s.toLocaleLowerCase('tr-TR'))) return setError('validation.customSkill.duplicate');
    setError(null);
    setText('');
    onChange([...value, s]);
  };
  return (
    <View style={{ gap: t.spacing.xs }}>
      {!full ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.spacing.xs }}>
          <View style={{ flex: 1 }}>
            <TextField
              label={`${tr('profile.fields.customSkills')} (${tr('common.optional')})`}
              hint={tr('profile.fields.customSkillsHint')}
              value={text}
              onChangeText={setText}
              maxLength={LIMITS.customSkillMax}
              returnKeyType="done"
              onSubmitEditing={add}
              error={error ?? undefined}
            />
          </View>
        </View>
      ) : null}
      {!full ? <Button label={tr('profile.fields.customSkillAdd')} variant="secondary" fullWidth={false} disabled={text.trim().length === 0} onPress={add} /> : null}
      {value.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {value.map((s) => (
            <Pressable
              key={s}
              accessibilityRole="button"
              accessibilityLabel={tr('profile.fields.customSkillRemove', { skill: s })}
              onPress={() => onChange(value.filter((v) => v !== s))}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.spacing.xxs,
                minHeight: 36,
                borderRadius: t.radius.chip,
                borderWidth: 1,
                borderColor: t.colors.border,
                paddingHorizontal: t.spacing.sm,
              }}
            >
              <Text variant="caption">{s}</Text>
              <X size={14} color={t.colors.textSecondary} />
            </Pressable>
          ))}
        </View>
      ) : null}
      {full ? <InlineMessage tone="secondary" text={tr('profile.fields.customSkillsHint')} /> : null}
    </View>
  );
}
