import { Image } from "expo-image";
import { X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme";
import { Text } from "./Text";

/** One full-screen photo viewer for places, posts and chats: black backdrop, close button, optional caption. */
export function PhotoViewer({
  uri,
  caption,
  onClose,
}: {
  uri: string | null;
  caption?: string | null | undefined;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={uri !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {uri ? <Viewer uri={uri} caption={caption} onClose={onClose} /> : null}
    </Modal>
  );
}

function Viewer({
  uri,
  caption,
  onClose,
}: {
  uri: string;
  caption?: string | null | undefined;
  onClose: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.mediaBackdrop }}>
      <Image source={{ uri }} style={{ flex: 1 }} contentFit="contain" />
      {caption ? (
        <Text
          style={{
            color: t.colors.onMedia,
            padding: t.spacing.md,
            paddingBottom: t.spacing.md + insets.bottom,
          }}
        >
          {caption}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr("common.close")}
        onPress={onClose}
        hitSlop={4}
        style={{
          position: "absolute",
          top: insets.top + t.spacing.xs,
          right: t.spacing.sm,
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: t.colors.mediaControl,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <X size={24} color={t.colors.onMedia} />
      </Pressable>
    </View>
  );
}
