import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  TextInputProps, View, ViewStyle,
} from 'react-native';
import { colors, gradients, radius, shadow, spacing } from '@/lib/theme';

/** Keyboard-aware scrolling screen. Inputs scroll above the keyboard on iOS and Android. */
export function Screen({ children, scroll = true, offset = 90 }: { children: ReactNode; scroll?: boolean; offset?: number }) {
  if (!scroll) return <View style={s.screen}>{children}</View>;
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={offset}>
      <ScrollView
        style={s.screen}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Round gold-ringed logo (crops the square image to the coin). */
export function Logo({ size = 120 }: { size?: number }) {
  return (
    <LinearGradient colors={gradients.gold} style={{ width: size + 8, height: size + 8, borderRadius: (size + 8) / 2, padding: 4, ...shadow }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.navyDeep }}>
        <Image source={require('@/assets/logo.png')} style={{ width: size * 1.18, height: size * 1.18, marginLeft: -size * 0.09, marginTop: -size * 0.09 }} />
      </View>
    </LinearGradient>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle | ViewStyle[]; onPress?: () => void }) {
  const body = <View style={[s.card, style as ViewStyle]}>{children}</View>;
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>{body}</Pressable>
  ) : body;
}

/** Dark navy gradient card with gold edge, for scriptures and highlights. */
export function FeatureCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <LinearGradient colors={gradients.navy} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.feature, style]}>
      {children}
    </LinearGradient>
  );
}

export const H1 = ({ children }: { children: ReactNode }) => <Text style={s.h1}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={s.h2}>{children}</Text>;
export const Label = ({ children }: { children: ReactNode }) => (
  <View style={s.labelRow}>
    <View style={s.labelBar} />
    <Text style={s.label}>{children}</Text>
  </View>
);
export const Body = ({ children, muted }: { children: ReactNode; muted?: boolean }) => (
  <Text style={[s.body, muted && { color: colors.muted, fontSize: 14, lineHeight: 21 }]}>{children}</Text>
);

export function Button({ title, onPress, loading, variant = 'primary', disabled }: {
  title: string; onPress: () => void; loading?: boolean; variant?: 'primary' | 'outline' | 'danger'; disabled?: boolean;
}) {
  const inner = loading ? (
    <ActivityIndicator color={variant === 'outline' ? colors.navy : variant === 'danger' ? colors.white : colors.navyDeep} />
  ) : (
    <Text style={[s.btnText, { color: variant === 'danger' ? colors.white : colors.navyDeep }]}>{title}</Text>
  );
  return (
    <Pressable onPress={onPress} disabled={loading || disabled}
      style={({ pressed }) => [{ marginVertical: 6, opacity: disabled ? 0.6 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      {variant === 'primary' ? (
        <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.btn, shadow]}>{inner}</LinearGradient>
      ) : (
        <View style={[s.btn, variant === 'outline' ? s.btnOutline : { backgroundColor: colors.danger }]}>{inner}</View>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, style, onFocus, onBlur, ...rest } = props;
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor="#A7A39A"
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[s.input, focused && s.inputFocused, rest.multiline && { minHeight: 120, textAlignVertical: 'top' }, style]}
        {...rest}
      />
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.navy, borderColor: colors.navy }]}>
      <Text style={{ color: active ? colors.goldLight : colors.navy, fontWeight: '700', textTransform: 'capitalize' }}>{label}</Text>
    </Pressable>
  );
}

export const Loading = () => (
  <View style={[s.screen, { justifyContent: 'center', alignItems: 'center' }]}>
    <ActivityIndicator size="large" color={colors.gold} />
  </View>
);

export const Empty = ({ text }: { text: string }) => (
  <View style={{ alignItems: 'center', marginTop: spacing.xl, opacity: 0.8 }}>
    <Text style={{ fontSize: 34 }}>🕊️</Text>
    <Text style={{ textAlign: 'center', color: colors.muted, marginTop: spacing.sm }}>{text}</Text>
  </View>
);

/** Calendar-style date chip: weekday, big day number, month. */
export function DateBadge({ date, highlight }: { date: string; highlight?: boolean }) {
  const d = new Date(date.length === 10 ? date + 'T00:00:00' : date);
  return (
    <LinearGradient colors={highlight ? gradients.gold : gradients.navy} style={s.dateBadge}>
      <Text style={[s.dateDow, highlight && { color: colors.navyDeep }]}>{d.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase()}</Text>
      <Text style={[s.dateDay, highlight && { color: colors.navyDeep }]}>{d.getDate()}</Text>
      <Text style={[s.dateMon, highlight && { color: colors.navyDeep }]}>{d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</Text>
    </LinearGradient>
  );
}

export const Divider = () => <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.md }} />;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  card: {
    backgroundColor: colors.white, borderRadius: radius.md, padding: spacing.md + 2, marginBottom: spacing.md,
    borderWidth: 1, borderColor: colors.border, ...shadow, shadowOpacity: 0.06,
  },
  feature: { borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: 'rgba(201,162,39,0.6)', ...shadow },
  h1: { fontSize: 26, fontWeight: '800', color: colors.navy, marginBottom: spacing.sm, letterSpacing: -0.3 },
  h2: { fontSize: 17, fontWeight: '700', color: colors.navy, marginBottom: 4 },
  labelRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, marginBottom: spacing.sm },
  labelBar: { width: 4, height: 16, borderRadius: 2, backgroundColor: colors.gold, marginRight: 8 },
  label: { fontSize: 13, fontWeight: '800', color: colors.navy, textTransform: 'uppercase', letterSpacing: 1.2 },
  body: { fontSize: 16, lineHeight: 26, color: colors.text },
  btn: { paddingVertical: 15, borderRadius: radius.sm, alignItems: 'center' },
  btnOutline: { borderWidth: 1.5, borderColor: colors.gold, backgroundColor: colors.white },
  btnText: { fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.goldDark, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  input: {
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: colors.text,
  },
  inputFocused: { borderColor: colors.gold, backgroundColor: '#FFFDF6' },
  dateBadge: { width: 58, borderRadius: 14, paddingVertical: 8, alignItems: 'center' },
  dateDow: { color: colors.gold, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  dateDay: { color: colors.white, fontSize: 22, fontWeight: '800', lineHeight: 26 },
  dateMon: { color: colors.goldLight, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border },
});
