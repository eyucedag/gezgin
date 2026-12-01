import { CameraView, useCameraPermissions } from 'expo-camera';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, View } from 'react-native';
import { Button, InlineMessage, Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { sosPattern } from './sos';

type Mode = 'off' | 'torch' | 'sos' | 'screen';

/** Runs the SOS pattern while `active`, calling `onChange(on)` at each step. */
function useSosBlink(active: boolean, onChange: (on: boolean) => void) {
  useEffect(() => {
    if (!active) return;
    const steps = sosPattern(250);
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const step = steps[i % steps.length];
      if (!step) return;
      onChange(step.on);
      i += 1;
      timer = setTimeout(tick, step.ms);
    };
    tick();
    return () => {
      clearTimeout(timer);
      onChange(false);
    };
  }, [active, onChange]);
}

function KeepAwake() {
  useKeepAwake();
  return null;
}

/** Flashlight, SOS (Morse) with the flashlight, and SOS on the screen (no camera permission needed). */
export function SosLight() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>('off');
  const [lit, setLit] = useState(false);
  useSosBlink(mode === 'sos' || mode === 'screen', setLit);
  const torchOn = mode === 'torch' || (mode === 'sos' && lit);

  const start = async (next: Mode) => {
    if (next === mode) {
      setMode('off');
      return;
    }
    if (next === 'torch' || next === 'sos') {
      const granted = permission?.granted || (await requestPermission()).granted;
      if (!granted) return;
    }
    setMode(next);
  };

  return (
    <View style={{ gap: t.spacing.sm }}>
      {mode !== 'off' ? <KeepAwake /> : null}
      {/* The torch needs a mounted (invisible) camera view. */}
      {mode === 'torch' || mode === 'sos' ? (
        <CameraView style={{ width: 1, height: 1, opacity: 0, position: 'absolute' }} facing="back" enableTorch={torchOn} />
      ) : null}
      <Button label={mode === 'torch' ? tr('tools.torchOff') : tr('tools.torchOn')} variant="secondary" onPress={() => void start('torch')} />
      <Button label={mode === 'sos' ? tr('tools.sosStop') : tr('tools.sosTorch')} variant="danger" onPress={() => void start('sos')} />
      <Button label={tr('tools.sosScreen')} variant="secondary" onPress={() => void start('screen')} />
      {permission && !permission.granted && !permission.canAskAgain ? <InlineMessage tone="danger" text={tr('tools.cameraBlocked')} /> : null}
      <Text variant="caption" tone="secondary">
        {tr('tools.sosNote')}
      </Text>
      <Modal visible={mode === 'screen'} animationType="fade" onRequestClose={() => setMode('off')} statusBarTranslucent>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('tools.sosStop')}
          onPress={() => setMode('off')}
          style={{ flex: 1, backgroundColor: lit ? '#FFFFFF' : '#000000', alignItems: 'center', justifyContent: 'flex-end', padding: 48 }}
        >
          <Text style={{ color: lit ? '#000000' : '#FFFFFF' }}>{tr('tools.sosScreenStop')}</Text>
        </Pressable>
      </Modal>
    </View>
  );
}
