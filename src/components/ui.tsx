import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useI18n } from '@/lib/i18n';
import { radius, space, useTheme, type Theme } from '@/lib/theme';

const variants = {
  title: { fontSize: 32, fontWeight: '700', letterSpacing: -0.5 },
  heading: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 17, fontWeight: '400' },
  bodyBold: { fontSize: 17, fontWeight: '600' },
  small: { fontSize: 14, fontWeight: '400' },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
} satisfies Record<string, TextStyle>;

// The phone's text size setting is followed, up to a limit. The screens are built from rows and
// controls of a set height, and past these limits labels were cut short and headings took over
// the screen. Large type has less room to grow than small type.
const LARGEST = { title: 1.2, heading: 1.3, body: 1.4, bodyBold: 1.4, small: 1.4, label: 1.4 } satisfies Record<keyof typeof variants, number>;
/** For text inside a control of a set size, such as a button or a segment. */
export const LARGEST_IN_CONTROL = 1.2;

type TxtProps = TextProps & {
  variant?: keyof typeof variants;
  color?: keyof Theme;
  center?: boolean;
};

/** Text that follows the theme and aligns to the reading direction. */
export function Txt({ variant = 'body', color = 'text', center, style, ...rest }: TxtProps) {
  const theme = useTheme();
  const { rtl } = useI18n();
  const base = variants[variant] as TextStyle;
  // A mark under a letter that already hangs below the line, like the kasra of وِرد, falls outside
  // the text's own box and is cut off. Text with such a mark gets room for it underneath, taken back as
  // margin so that nothing moves.
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const size = typeof flat?.fontSize === 'number' ? flat.fontSize : (base.fontSize as number);
  const marked = typeof rest.children === 'string' && /[\u064D\u0650]/.test(rest.children);
  const room = rtl && marked ? Math.ceil(size * 0.3) : 0;
  const number = (...values: unknown[]) => (values.find((v) => typeof v === 'number') as number | undefined) ?? 0;
  const below = room > 0 && {
    paddingBottom: number(flat?.paddingBottom, flat?.paddingVertical, flat?.padding) + room,
    marginBottom: number(flat?.marginBottom, flat?.marginVertical, flat?.margin) - room,
  };
  return (
    <Text
      maxFontSizeMultiplier={LARGEST[variant]}
      {...rest}
      style={[
        base,
        // Arabic has no capitals and reads badly with tracking.
        rtl && variant === 'label' && { letterSpacing: 0, fontSize: 14 },
        {
          color: theme[color] as string,
          // 'auto' follows the writing direction set on the next line. A fixed
          // 'right' is mirrored back to the left inside a right-to-left row.
          textAlign: center ? 'center' : 'auto',
          writingDirection: rtl ? 'rtl' : 'ltr',
        },
        style,
        below,
      ]}
    />
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.card }, style]}>{children}</View>;
}

type ButtonProps = PressableProps & {
  label: string;
  kind?: 'primary' | 'soft' | 'plain';
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, kind = 'primary', style, disabled, ...rest }: ButtonProps) {
  const theme = useTheme();
  const bg = kind === 'primary' ? theme.accent : kind === 'soft' ? theme.accentSoft : 'transparent';
  const fg = kind === 'primary' ? theme.onAccent : theme.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      {...rest}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        style,
      ]}>
      <Text maxFontSizeMultiplier={LARGEST_IN_CONTROL} style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

type SegmentedProps<T extends string | number> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function Segmented<T extends string | number>({ options, value, onChange }: SegmentedProps<T>) {
  const theme = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.cardAlt }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, on && { backgroundColor: theme.chosen }, on && styles.segmentOn]}>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={LARGEST_IN_CONTROL}
              style={{ color: on ? theme.text : theme.textSoft, fontWeight: on ? '600' : '500', fontSize: 15 }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Progress ring. `progress` runs from 0 to 1. */
export function Ring({
  progress,
  size = 132,
  stroke = 12,
  children,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.track} strokeWidth={stroke} fill="none" />
        {p > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={theme.accent}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${c * p} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

/** The round "done" control on a row: a soft green circle, filled with a tick once reviewed. */
export function CheckCircle({ on, size = 30, part = 0 }: { on: boolean; size?: number; part?: number }) {
  const theme = useTheme();
  const r = 12.5;
  const around = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox="0 0 30 30">
      {on ? (
        <Circle cx={15} cy={15} r={14} fill={theme.accent} />
      ) : (
        <Circle cx={15} cy={15} r={r} fill={theme.tickFill} stroke={theme.tickLine} strokeWidth={2} />
      )}
      {/* Partly done: that share of the ring is drawn in, starting from the top. */}
      {!on && part > 0 && (
        <Circle
          cx={15}
          cy={15}
          r={r}
          fill="none"
          stroke={theme.accent}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeDasharray={`${Math.min(1, part) * around} ${around}`}
          transform="rotate(-90 15 15)"
        />
      )}
      {on && (
        <Path
          d="M9.5 15.5l3.6 3.6 7.4-8"
          stroke={theme.onAccent}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </Svg>
  );
}

/** A bare tick, for the middle of a finished ring. */
export function Tick({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 30 30">
      <Path d="M8 15.5l4.6 4.6L22 10" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

export function Chevron({ color, back }: { color: string; back?: boolean }) {
  const { rtl } = useI18n();
  // Points forward in the reading direction, or backward for "back".
  const left = rtl !== !!back;
  return (
    <Svg width={10} height={16} viewBox="0 0 10 16">
      <Path
        d={left ? 'M8 2L2 8l6 6' : 'M2 2l6 6-6 6'}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.l, padding: space.l },
  button: {
    minHeight: 52,
    borderRadius: radius.m,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 17, fontWeight: '600' },
  segmented: { flexDirection: 'row', borderRadius: radius.s + 2, padding: 3 },
  segment: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.s,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.s,
  },
  segmentOn: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
});
