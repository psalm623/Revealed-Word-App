import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { AuthShell, authStyles as styles } from '@/components/AuthHeader';
import { Button, Field } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export default function SignUp() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const signUp = async () => {
    if (!fullName.trim()) return Alert.alert('Please enter your full name');
    if (password.length < 6) return Alert.alert('Password must be at least 6 characters');
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim(), phone: phone.trim() } },
    });
    setBusy(false);
    if (error) return Alert.alert('Sign up failed', error.message);
    if (!data.session) Alert.alert('Confirm your email', 'We sent a confirmation link to your email address.');
  };

  return (
    <AuthShell subtitle="Join the family">
      <Field label="Full name" value={fullName} onChangeText={setFullName} autoComplete="name" />
      <Field label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" />
      <Button title="Create Account" onPress={signUp} loading={busy} />
      <Link href="/(auth)/sign-in" style={styles.link}>Already a member? <Text style={styles.linkGold}>Sign in</Text></Link>
    </AuthShell>
  );
}
