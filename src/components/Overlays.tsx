import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { radius, space, useTheme } from '@/lib/theme';

import { Txt } from './ui';

/** A short note after marking something reviewed, with a way to take it back. */
export function UndoToast({ bottom = 0 }: { bottom?: number }) {
  const theme = useTheme();
  const { t } = useI18n();
  const undo = useStore((s) => s.undo);
  const undoLast = useStore((s) => s.undoLast);
  const clearUndo = useStore((s) => s.clearUndo);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(clearUndo, 5000);
    return () => clearTimeout(timer);
  }, [undo, clearUndo]);
  if (!undo) return null;
  return (
    <View pointerEvents="box-none" style={[styles.toastWrap, { bottom: bottom + space.l }]}>
      <View style={[styles.toast, { backgroundColor: theme.text }]}>
        <Txt variant="small" style={{ color: theme.bg, flex: 1 }}>
          {t.marked}
        </Txt>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={undoLast}>
          <Txt variant="small" style={{ color: theme.bg, fontWeight: '700' }}>
            {t.undo}
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

export type SheetAction = { label: string; onPress: () => void; destructive?: boolean };

/** A small bottom sheet of choices. Works the same on iOS, Android and the web. */
export function ActionSheet({
  title,
  actions,
  onClose,
}: {
  title: string | null;
  actions: SheetAction[];
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t, rtl } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={title !== null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={t.cancel} />
      <View
        style={[
          styles.sheet,
          { backgroundColor: theme.card, paddingBottom: insets.bottom + space.m, direction: rtl ? 'rtl' : 'ltr' },
        ]}>
        <Txt variant="label" color="textSoft" style={styles.sheetTitle}>
          {title}
        </Txt>
        {actions.map((a) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              a.onPress();
            }}
            style={({ pressed }) => [styles.sheetRow, { borderTopColor: theme.line }, pressed && { opacity: 0.5 }]}>
            <Txt color={a.destructive ? 'late' : 'text'}>{a.label}</Txt>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  toastWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.l },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    borderRadius: radius.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    minHeight: 48,
    width: '100%',
    maxWidth: 420,
  },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
    paddingTop: space.l,
    paddingHorizontal: space.xl,
  },
  sheetTitle: { marginBottom: space.s },
  sheetRow: { minHeight: 54, justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth },
});
