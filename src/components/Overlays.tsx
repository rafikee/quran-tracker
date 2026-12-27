import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { radius, space, useTheme } from '@/lib/theme';

import { Tick, Txt } from './ui';

/** A short note after marking something reviewed, with a way to take it back. */
export function UndoToast({ bottom = 0 }: { bottom?: number }) {
  const theme = useTheme();
  const { t, rtl } = useI18n();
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
    <View pointerEvents="box-none" style={[styles.toastWrap, { bottom: bottom + space.l, direction: rtl ? 'rtl' : 'ltr' }]}>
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

/** `checked` marks the choice that already holds. */
export type SheetAction = { label: string; onPress: () => void; destructive?: boolean; checked?: boolean };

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
          { backgroundColor: theme.card, // Inside the tabs the reported inset includes the tab bar, which this sheet covers.
            paddingBottom: Math.min(insets.bottom, 34) + space.s, direction: rtl ? 'rtl' : 'ltr' },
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
            <Txt color={a.destructive ? 'late' : 'text'} style={{ flex: 1 }}>
              {a.label}
            </Txt>
            {a.checked && <Tick color={theme.accent} />}
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => [styles.cancel, { backgroundColor: theme.cardAlt }, pressed && { opacity: 0.6 }]}>
          <Txt variant="bodyBold" center>
            {t.cancel}
          </Txt>
        </Pressable>
      </View>
    </Modal>
  );
}

/**
 * A yes-or-no question before something that cannot be taken back. Drawn by the
 * app, not the system, so that it reads right to left in Arabic like every other screen.
 */
export function ConfirmDialog({
  visible,
  title,
  body,
  confirm,
  destructive = true,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  body: string;
  confirm: string;
  /** Red for what cannot be undone. Off for something that only costs a download. */
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t, rtl } = useI18n();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogWrap}>
        <Pressable style={[StyleSheet.absoluteFill, styles.scrim]} onPress={onClose} accessibilityLabel={t.cancel} />
        <View style={[styles.dialog, { backgroundColor: theme.card, direction: rtl ? 'rtl' : 'ltr' }]}>
          <Txt variant="heading" accessibilityRole="header">
            {title}
          </Txt>
          <Txt color="textSoft">{body}</Txt>
          <View style={styles.dialogButtons}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.dialogButton, { backgroundColor: theme.cardAlt }, pressed && { opacity: 0.6 }]}>
              <Txt variant="bodyBold" center>
                {t.cancel}
              </Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onConfirm();
              }}
              style={({ pressed }) => [
                styles.dialogButton,
                { backgroundColor: destructive ? theme.late : theme.accent },
                pressed && { opacity: 0.6 },
              ]}>
              <Txt variant="bodyBold" center style={{ color: destructive ? '#FFFFFF' : theme.onAccent }}>
                {confirm}
              </Txt>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  toastWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.xl },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    borderRadius: radius.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    minHeight: 48,
    width: '100%',
    maxWidth: 592,
  },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  dialogWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  dialog: { width: '100%', maxWidth: 400, borderRadius: radius.l, padding: space.xl, gap: space.m },
  dialogButtons: { flexDirection: 'row', gap: space.m, marginTop: space.s },
  dialogButton: { flex: 1, minHeight: 50, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center' },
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
  sheetRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  cancel: { minHeight: 50, borderRadius: radius.m, justifyContent: 'center', marginTop: space.s },
});
