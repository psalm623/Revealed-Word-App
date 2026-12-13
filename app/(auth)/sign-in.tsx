import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { AuthShell, authStyles as styles } from '@/components/AuthHeader';
import { Button, Field } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) Alert.alert('Sign in failed', error.message);
  };

  const reset = async () => {
    if (!email) return Alert.alert('Enter your email first');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    Alert.alert(error ? 'Error' : 'Check your email', error?.message ?? 'We sent you a password reset link.');
  };

  return (
    <AuthShell subtitle="Welcome back">
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="••••••••" returnKeyType="go" onSubmitEditing={signIn} />
      <Button title="Sign In" onPress={signIn} loading={busy} />
      <Text style={styles.link} onPress={reset}>Forgot password?</Text>
      <Link href="/(auth)/sign-up" style={styles.link}>New here? <Text style={styles.linkGold}>Create an account</Text></Link>
    </AuthShell>
  );
}
