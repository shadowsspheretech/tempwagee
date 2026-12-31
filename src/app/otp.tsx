import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, OtpInput, ScreenHeader } from '../components';
import { useAuth } from '../store/auth';
import { ApiError, request } from '../lib/api';
import { formatPhone } from '../lib/validation';
import { HOME_FOR } from '../hooks/useRequireAuth';
import { color, space, type as t, HIT_SLOP } from '../theme/tokens';

const CODE_LENGTH = 4;
const RESEND_SECONDS = 30;

type VerifyResponse = { token: string; user: { role: 'worker' | 'employer' | 'admin' } };

export default function OtpScreen() {
  const router = useRouter();
  const { pendingSignup, signIn, api } = useAuth();

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  const mobile = pendingSignup?.mobile ?? '';
  /** True once we have navigated away, so the guard below stops firing. */
  const verified = useRef(false);

  // Nothing to verify without a number — send them back to pick a path.
  useEffect(() => {
    if (!mobile && !verified.current) router.replace('/Role_selection');
  }, [mobile, router]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const handleVerify = async () => {
    if (code.length < CODE_LENGTH) {
      setError(`Enter all ${CODE_LENGTH} digits.`);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const { token, user } = await request<VerifyResponse>('/auth/verify-otp', {
        method: 'POST',
        body: { mobile, code },
      });
      verified.current = true;
      // Someone arriving from signup has a name here; someone logging back
      // in does not, and should skip the profile step.
      const isNewSignup = !!pendingSignup?.name;
      await signIn(token);

      // An employer signing up still has business details to save.
      if (pendingSignup?.business) {
        try {
          await request('/employer/business', {
            method: 'PUT', token, body: pendingSignup.business,
          });
        } catch {
          /* they can finish this on the verification screen */
        }
        router.replace('/VerifyBusiness');
        return;
      }

      router.replace(
        (user.role === 'worker' && isNewSignup
          ? '/worker_profile_setup'
          : HOME_FOR[user.role]) as never,
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not verify that code.');
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setSecondsLeft(RESEND_SECONDS);
    setCode('');
    setError(null);
    try {
      await api('/auth/request-otp', { method: 'POST', body: { mobile } });
    } catch {
      setError('Could not send a new code. Try again in a moment.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader title="Verify your number" />

      <View style={styles.content}>
        <Text style={styles.heading}>One small step.{'\n'}You're almost in.</Text>
        <Text style={styles.description}>
          Enter the {CODE_LENGTH}-digit code sent to{'\n'}+91 {formatPhone(mobile)}
        </Text>

        <OtpInput
          length={CODE_LENGTH}
          value={code}
          onChange={(v) => { setCode(v); setError(null); }}
        />

        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>
        ) : (
          <Text style={styles.hint}>Development code: 2468</Text>
        )}

        <Button
          label="Verify & continue"
          onPress={handleVerify}
          loading={busy}
          disabled={code.length < CODE_LENGTH}
          style={styles.cta}
        />

        <Pressable
          onPress={handleResend}
          disabled={secondsLeft > 0}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          style={styles.linkRow}
        >
          <Text style={[styles.link, secondsLeft > 0 && styles.linkDisabled]}>
            {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/login')}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          style={styles.linkRow}
        >
          <Text style={styles.mutedLink}>Use a different number</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: color.bg },
  content: {
    flex: 1, paddingHorizontal: space.xl, paddingTop: space['2xl'],
    maxWidth: 520, width: '100%', alignSelf: 'center',
  },
  heading: { ...t.h2, color: color.textPrimary },
  description: { ...t.body, color: color.textSecondary, marginTop: space.lg, marginBottom: space.xl },
  hint: { ...t.caption, color: color.textSecondary, marginTop: space.lg },
  error: { ...t.caption, color: color.danger, marginTop: space.lg },
  cta: { marginTop: space.xl },
  linkRow: { alignSelf: 'flex-start', paddingVertical: space.md },
  link: { ...t.bodyStrong, color: color.textPrimary },
  linkDisabled: { color: color.textSecondary },
  mutedLink: { ...t.body, color: color.textSecondary },
});
