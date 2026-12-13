import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Logo } from './ui';
import { colors, gradients, spacing } from '@/lib/theme';

/** Full-screen gradient shell for sign-in / sign-up that keeps inputs and buttons above the keyboard. */
export function AuthShell({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <LinearGradient colors={gradients.navy} style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={authStyles.wrap} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
            <Logo size={128} />
            <Text style={authStyles.title}>Revealed Word</Text>
            <Text style={authStyles.sub}>OF GOD GLOBAL MINISTRY</Text>
          </View>
          <View style={authStyles.panel}>
            <Text style={authStyles.panelTitle}>{subtitle}</Text>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

export const authStyles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, paddingTop: 70, paddingBottom: 60 },
  panel: { backgroundColor: colors.cream, borderRadius: 26, padding: spacing.lg, borderTopWidth: 3, borderTopColor: colors.gold },
  panelTitle: { fontSize: 22, fontWeight: '800', color: colors.navy, marginBottom: spacing.md },
  title: { color: colors.goldLight, fontSize: 32, fontWeight: '800', marginTop: spacing.md, letterSpacing: 0.5 },
  sub: { color: colors.gold, fontSize: 12, letterSpacing: 3, marginTop: 2, fontWeight: '600' },
  link: { color: colors.navy, textAlign: 'center', marginTop: spacing.md, fontWeight: '600' },
  linkGold: { color: colors.goldDark, fontWeight: '800' },
});
