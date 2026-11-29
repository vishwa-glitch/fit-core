/**
 * FitCore UI kit. Every screen is built from these pieces, so light and dark,
 * spacing and type stay consistent (Apple HIG: "Keep visuals and interactions
 * consistent"). Colours come from useTheme(); layout lives in StyleSheet.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, Fragment, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { inter, radii, space, tabular, type, useTheme, type Palette } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export type Tone = 'red' | 'amber' | 'blue' | 'green' | 'neutral';

export const MAX_WIDTH = 720;

/** Web only: Chrome's focus ring ignores outline-width while its style is 'auto'. */
export const noWebOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as unknown as TextStyle;
/** Room left under the content for the floating tab bar. */
export const TAB_CLEARANCE = 110;

// ---------- text ----------

type Ink = 'ink' | 'ink2' | 'muted' | 'accent' | 'accentInk' | 'heroNum' | 'red' | 'amber' | 'blue' | 'green';

/**
 * How far each style may grow with the phone's text-size setting. Everyday text
 * grows up to 1.5x; the giant numbers and titles are already huge, so they stop
 * at 1.2x rather than push the layout off the screen.
 */
const MAX_SCALE: Partial<Record<keyof typeof type, number>> = { display: 1.2, amount: 1.2, largeTitle: 1.2, title: 1.3 };

export function T({
  v = 'body',
  ink = 'ink',
  num,
  style,
  children,
  ...rest
}: TextProps & { v?: keyof typeof type; ink?: Ink; num?: boolean }) {
  const { c } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={MAX_SCALE[v] ?? 1.5}
      {...rest}
      style={[type[v], { color: c[ink] }, num && tabular, style]}
    >
      {children}
    </Text>
  );
}

// ---------- page frame ----------

export function Screen({
  children,
  tabs = true,
  scroll = true,
}: {
  children: ReactNode;
  /** Leave room for the tab bar at the bottom. */
  tabs?: boolean;
  scroll?: boolean;
}) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const gutter = width >= 720 ? space.xxl : 18;
  const inner = <View style={styles.column}>{children}</View>;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: gutter,
            paddingBottom: tabs ? TAB_CLEARANCE : space.xxl,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: gutter }}>{inner}</View>
      )}
    </SafeAreaView>
  );
}

// ---------- brand ----------

/** The FitCore mark: a geometric F from three rounded bars in a rounded square. */
export function BrandMark({ size = 26 }: { size?: number }) {
  const { c } = useTheme();
  const u = size / 26;
  const bar = { position: 'absolute' as const, backgroundColor: c.accentInk, borderRadius: 1.7 * u };
  return (
    <View style={{ width: size, height: size, borderRadius: 8 * u, backgroundColor: c.accent }}>
      <View style={[bar, { left: 7 * u, top: 6.5 * u, width: 12.5 * u, height: 3.4 * u }]} />
      <View style={[bar, { left: 7 * u, top: 11.4 * u, width: 8.5 * u, height: 3.4 * u }]} />
      <View style={[bar, { left: 7 * u, top: 6.5 * u, width: 3.4 * u, height: 13 * u }]} />
    </View>
  );
}

export function Wordmark({ size = 26 }: { size?: number }) {
  return (
    <View style={styles.wordmark}>
      <BrandMark size={size} />
      <T v="headline" style={{ fontFamily: inter.bold, letterSpacing: -0.6 }}>
        fitcore
      </T>
    </View>
  );
}

/** Brand on the left; the gym and branch as a quiet pill, and Settings, on the right. */
export function TopBar({ place }: { place: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.topbar}>
      <Wordmark />
      <View style={styles.topRight}>
        <View style={[styles.pill, { backgroundColor: c.surface }]}>
          <T v="footnote" numberOfLines={1}>
            {place}
          </T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          style={({ pressed }) => [styles.gear, { backgroundColor: c.surface, opacity: pressed ? 0.6 : 1 }]}
        >
          <Ionicons name="settings-outline" size={20} color={c.ink} />
        </Pressable>
      </View>
    </View>
  );
}

export function LargeTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={styles.largeTitle}>
      <T v="largeTitle" accessibilityRole="header">
        {title}
      </T>
      {sub ? (
        <T v="callout" ink="muted" style={{ marginTop: 2 }}>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

// ---------- surfaces ----------

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { c } = useTheme();
  return <View style={[styles.card, { backgroundColor: c.surface }, style]}>{children}</View>;
}

/** Grouped list section with inset hairlines between rows, like iOS Settings. */
export function Group({ children, inset = 66 }: { children: ReactNode; inset?: number }) {
  const { c } = useTheme();
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: c.surface }]}>
      {items.map((child, i) => (
        <Fragment key={i}>
          {i > 0 ? <View style={[styles.hairline, { marginLeft: inset, backgroundColor: c.rule }]} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <T v="section" accessibilityRole="header">
        {title}
      </T>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12} style={styles.sectionAction}>
          <T v="callout" ink="muted">
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------- small pieces ----------

export function toneColors(c: Palette, tone: Tone) {
  switch (tone) {
    case 'red':
      return { fg: c.red, bg: c.redWash };
    case 'amber':
      return { fg: c.amber, bg: c.amberWash };
    case 'blue':
      return { fg: c.blue, bg: c.blueWash };
    case 'green':
      return { fg: c.green, bg: c.greenWash };
    default:
      return { fg: c.ink2, bg: c.surface2 };
  }
}

export function Chip({ label, tone }: { label: string; tone: Tone }) {
  const { c } = useTheme();
  const t = toneColors(c, tone);
  return (
    <View style={[styles.chip, { backgroundColor: t.bg }]}>
      <T v="caption" style={{ color: t.fg }} numberOfLines={1}>
        {label}
      </T>
    </View>
  );
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const { c } = useTheme();
  return (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.avatarBg }]}
    >
      <T v="callout" style={{ color: c.avatarInk, fontFamily: inter.bold, fontSize: size * 0.38 }}>
        {initials(name)}
      </T>
    </View>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: c.surface2, opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={20} color={c.ink} />
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'whatsapp' | 'danger';
  icon?: IconName;
  disabled?: boolean;
}) {
  const { c } = useTheme();
  const look = {
    primary: { bg: c.accent, fg: c.accentInk },
    secondary: { bg: c.btn2Bg, fg: c.btn2Ink },
    whatsapp: { bg: c.whatsapp, fg: c.whatsappInk },
    danger: { bg: c.redWash, fg: c.red },
  }[variant];
  // Disabled stays readable (ink on a quiet fill), it just stops answering taps.
  const bg = disabled ? c.btn2Bg : look.bg;
  const fg = disabled ? c.ink2 : look.fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
      ]}
    >
      {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
      <T v="headline" style={{ color: fg }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const { c, dark } = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: c.surface2 }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.key)}
            style={[
              styles.segItem,
              on && { backgroundColor: dark ? '#48484A' : c.surface },
              on && styles.segOn,
            ]}
          >
            <T
              v="headline"
              ink={on ? 'ink' : 'muted'}
              style={{ fontSize: 15 }}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T v="footnote" ink="muted">
        {label}
      </T>
      <TextInput
        {...input}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        placeholderTextColor={c.muted}
        style={[
          styles.input,
          { backgroundColor: c.surface2, color: c.ink, borderColor: focused ? c.accent : 'transparent' },
          noWebOutline,
        ]}
      />
    </View>
  );
}

export function KeyValue({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={styles.kv}>
      <T v="body" ink="muted">
        {k}
      </T>
      <T v={strong ? 'headline' : 'body'} num style={{ flexShrink: 1, textAlign: 'right' }}>
        {v}
      </T>
    </View>
  );
}

export function Empty({ icon, title, sub }: { icon: IconName; title: string; sub?: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={28} color={c.muted} />
      <T v="headline" style={{ marginTop: 8 }}>
        {title}
      </T>
      {sub ? (
        <T v="callout" ink="muted" style={{ textAlign: 'center', marginTop: 2 }}>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, gap: 12 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  pill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.pill, flexShrink: 1 },
  gear: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  largeTitle: { marginTop: 8, marginBottom: 18, marginHorizontal: 2 },
  card: { borderRadius: radii.xl, padding: space.xl },
  group: { borderRadius: radii.lg, overflow: 'hidden' },
  hairline: { height: StyleSheet.hairlineWidth },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 8,
    marginHorizontal: 4,
  },
  sectionAction: { minHeight: 44, justifyContent: 'center' },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill, alignSelf: 'flex-end' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  seg: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  segItem: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingHorizontal: 6 },
  segOn: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  input: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    fontFamily: inter.regular,
    fontSize: 17,
  },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, gap: 16, paddingHorizontal: 16 },
  empty: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 },
});
