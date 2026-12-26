import { Pressable, StyleSheet, View } from 'react-native';

import { statusOf, type Portion } from '@/lib/engine';
import { useI18n } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { space, statusColor, useTheme } from '@/lib/theme';

import { CheckCircle, Txt } from './ui';

type Props = {
  portion: Portion;
  last: string | null;
  today: string;
  onOpen: () => void;
  onToggle: () => void;
  onLongPress?: () => void;
};

/**
 * One portion: a freshness bar, its name and when it was last reviewed, and a
 * round control that marks it reviewed without opening it.
 */
export function PortionRow({ portion, last, today, onOpen, onToggle, onLongPress }: Props) {
  const theme = useTheme();
  const i18n = useI18n();
  const cycleDays = useStore((s) => s.cycleDays);
  const status = statusOf(last, today, cycleDays);
  const done = last !== null && last >= today;
  const title = i18n.portionTitle(portion);
  const when = i18n.ago(last, today);
  // The state is always in words too, never in colour alone.
  const state = status === 'fresh' || status === 'new' ? '' : `${i18n.sep}${i18n.t[status]}`;
  const sub = i18n.portionSub(portion);
  const detail = `${sub ? `${sub}${i18n.sep}` : ''}${when}${state}`;
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${detail}`}
        accessibilityHint={i18n.t.open}
        onPress={onOpen}
        onLongPress={onLongPress}
        style={({ pressed }) => [styles.main, pressed && { opacity: 0.6 }]}>
        <View style={[styles.bar, { backgroundColor: statusColor(theme, status) }]} />
        <View style={styles.text}>
          <Txt variant="bodyBold" numberOfLines={1}>
            {title}
          </Txt>
          <Txt variant="small" color="textSoft" numberOfLines={1}>
            {detail}
          </Txt>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`${i18n.t.markReviewed}: ${title}`}
        hitSlop={10}
        onPress={onToggle}
        style={({ pressed }) => [styles.check, pressed && { opacity: 0.5 }]}>
        <CheckCircle on={done} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m },
  bar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  text: { flex: 1, gap: 2 },
  check: { paddingStart: space.m, paddingVertical: space.m },
});
