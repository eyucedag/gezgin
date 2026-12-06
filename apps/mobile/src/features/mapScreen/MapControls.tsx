import { router } from 'expo-router';
import { Check, Cross, Layers, LocateFixed, MapPinPlus, Minus, Navigation2, Plus, Search, Siren } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { IconButton, Text, floatCardShadow } from '../../components/ui';
import { BASE_MODES, type BaseMode } from '../map/baseModeStore';
import { useTheme } from '../../theme';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';

/** Left button column (emergency layer, SOS, search, zoom, add place, locate) and the "north up" button. */
export function MapControls(props: {
  hidden: boolean;
  guest: boolean;
  emergencyOn: boolean;
  onToggleEmergency: () => void;
  onSearch: () => void;
  onZoom: (delta: number) => void;
  onStartPicking: () => void;
  locating: boolean;
  onLocate: () => void;
  bearing: number;
  onResetNorth: () => void;
  baseMode: BaseMode;
  onBaseMode: (m: BaseMode) => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { hidden, emergencyOn, bearing } = props;
  const [layersOpen, setLayersOpen] = useState(false);
  return (
    <>
      <View style={{ position: 'absolute', left: t.spacing.md, bottom: INFO_STRIP_HEIGHT + t.spacing.lg, gap: t.spacing.sm, display: hidden ? 'none' : 'flex' }}>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: emergencyOn }}
          accessibilityLabel={tr('emergencyLayer.toggle')}
          onPress={props.onToggleEmergency}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: emergencyOn ? t.colors.danger : t.colors.border,
            backgroundColor: emergencyOn ? t.colors.danger : t.colors.surfaceRaised,
          }}
        >
          <Cross size={22} color={emergencyOn ? t.colors.textOnPrimary : t.colors.danger} />
        </Pressable>
        <IconButton icon={Siren} tone="danger" label={tr('emergency.open')} onPress={() => router.push('/emergency')} />
        {props.guest ? null : <IconButton icon={Search} label={tr('search.open')} onPress={props.onSearch} />}
        <IconButton icon={Plus} label={tr('map.zoomIn')} onPress={() => props.onZoom(1)} />
        <IconButton icon={Minus} label={tr('map.zoomOut')} onPress={() => props.onZoom(-1)} />
        <IconButton icon={MapPinPlus} label={tr('place.pick.start')} onPress={props.onStartPicking} />
        <IconButton icon={LocateFixed} label={tr('map.locate')} busy={props.locating} onPress={props.onLocate} />
        <IconButton icon={Layers} label={tr('map.baseMode.open')} onPress={() => setLayersOpen((v) => !v)} />
      </View>

      {layersOpen && !hidden ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={tr('map.baseMode.title')}
          style={{
            position: 'absolute',
            left: t.spacing.md + 48 + t.spacing.sm,
            bottom: INFO_STRIP_HEIGHT + t.spacing.lg,
            minWidth: 200,
            padding: t.spacing.xs,
            borderRadius: t.radius.card,
            backgroundColor: t.colors.surfaceRaised,
            borderWidth: 1,
            borderColor: t.colors.border,
            ...floatCardShadow,
          }}
        >
          {BASE_MODES.map((m) => {
            const on = props.baseMode === m;
            return (
              <Pressable
                key={m}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => {
                  props.onBaseMode(m);
                  setLayersOpen(false);
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.spacing.sm,
                  minHeight: 44,
                  paddingHorizontal: t.spacing.sm,
                  borderRadius: t.radius.button,
                  backgroundColor: pressed ? t.colors.surfaceMuted : 'transparent',
                })}
              >
                <View style={{ width: 18 }}>{on ? <Check size={18} color={t.colors.primary} /> : null}</View>
                <Text variant={on ? 'bodyStrong' : 'body'}>{tr(`map.baseMode.${m}`)}</Text>
              </Pressable>
            );
          })}
          <Text variant="caption" tone="secondary" style={{ paddingHorizontal: t.spacing.sm, paddingBottom: t.spacing.xs }}>
            {tr('map.baseMode.note')}
          </Text>
        </View>
      ) : null}

      {bearing !== 0 && !hidden ? (
        /* Sits right above the compass segment of the info strip (its right third). */
        <View pointerEvents="box-none" style={{ position: 'absolute', right: 0, width: '33.34%', alignItems: 'center', bottom: INFO_STRIP_HEIGHT + t.spacing.sm }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('map.resetNorth')}
            onPress={props.onResetNorth}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.colors.surfaceRaised, borderWidth: 1, borderColor: t.colors.border, alignItems: 'center', justifyContent: 'center' }}
          >
            {/* The arrow keeps pointing to north while the map is rotated. */}
            <View style={{ transform: [{ rotate: `${-bearing}deg` }] }}>
              <Navigation2 size={22} color={t.colors.danger} fill={t.colors.danger} />
            </View>
          </Pressable>
        </View>
      ) : null}
    </>
  );
}
