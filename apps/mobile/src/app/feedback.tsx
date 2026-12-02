import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text, TextField, useUnsavedChanges } from '../components/ui';
import { FEEDBACK_KINDS, useSubmitFeedback, type FeedbackKind } from '../features/feedback/api';
import { PhotoPermissionError, PhotoTooLargeError, pickAndPrepareImage } from '../features/media/pickImage';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function Feedback() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const submit = useSubmitFeedback();
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [description, setDescription] = useState('');
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tooShort = description.trim().length < 10;

  const pick = async () => {
    setError(null);
    try {
      const img = await pickAndPrepareImage({ maxDimension: 1600, quality: 0.7 });
      if (img) setScreenshot(img.uri);
    } catch (e) {
      setError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

  const send = async () => {
    setError(null);
    try {
      await submit.mutateAsync({ kind, description: description.trim(), screenshotUri: screenshot });
      Alert.alert(tr('feedback.sent'));
      leave(() => router.back());
    } catch (e) {
      setError(e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e));
    }
  };

  const leave = useUnsavedChanges({
    dirty: description.trim().length > 0 || screenshot !== null,
    // Too short to send: the button is disabled, so the dialog only offers staying or discarding the text.
    onSave: () => (tooShort ? setError('validation.feedback.tooShort') : void send()),
    saveLabelKey: 'feedback.submit',
  });

  return (
    <Screen>
      <Text tone="secondary">{tr('feedback.intro')}</Text>
      <View style={{ gap: t.spacing.xs }}>
        <Text variant="label" tone="secondary">
          {tr('feedback.kind')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {FEEDBACK_KINDS.map((k) => (
            <Chip key={k} label={tr(`feedback.kinds.${k}`)} selected={kind === k} onToggle={() => setKind(k)} />
          ))}
        </View>
      </View>
      <TextField
        label={tr('feedback.description')}
        hint={tr('feedback.descriptionHint')}
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={2000}
      />
      <View style={{ gap: t.spacing.xs }}>
        <Text variant="label" tone="secondary">
          {tr('feedback.screenshot')}
        </Text>
        {screenshot ? (
          <>
            <Image source={{ uri: screenshot }} style={{ width: '100%', height: 240, borderRadius: t.radius.card }} contentFit="contain" />
            <Button label={tr('feedback.removeScreenshot')} variant="ghost" fullWidth={false} onPress={() => setScreenshot(null)} />
          </>
        ) : (
          <Button label={tr('feedback.addScreenshot')} variant="secondary" onPress={() => void pick()} />
        )}
      </View>
      <Text variant="caption" tone="secondary">
        {tr('feedback.deviceNote')}
      </Text>
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      <Button label={tr('feedback.submit')} loading={submit.isPending} disabled={tooShort} onPress={() => void send()} />
    </Screen>
  );
}
