import { zodResolver } from '@hookform/resolvers/zod';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { z } from 'zod';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAppTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

const emailFormSchema = z.object({ email: z.string().email() });
type EmailFormValues = z.infer<typeof emailFormSchema>;

export default function SignInScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailFormValues>({ resolver: zodResolver(emailFormSchema), defaultValues: { email: '' } });

  const onSubmitEmail = async ({ email }: EmailFormValues) => {
    if (!supabase) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) throw error;
      setMagicLinkSent(true);
    } catch (e) {
      Alert.alert(t('errors.generic'), e instanceof Error ? e.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const onAppleSignIn = async () => {
    if (!supabase) return;
    setSubmitting(true);
    try {
      const nonce = Crypto.randomUUID();
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
        nonce,
      });
      if (!credential.identityToken) throw new Error('Missing Apple identity token');
      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
        nonce,
      });
      if (error) throw error;
      router.back();
    } catch (e) {
      if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'ERR_REQUEST_CANCELED') return;
      Alert.alert(t('errors.generic'), e instanceof Error ? e.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[theme.typography.body, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
          {t('errors.generic')}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[theme.typography.title2, { color: theme.colors.textPrimary }]}>{t('auth.signInTitle')}</Text>
      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
        {t('auth.signInSubtitle')}
      </Text>

      {Platform.OS === 'ios' ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={
            theme.mode === 'dark'
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={theme.radii.md}
          style={styles.appleButton}
          onPress={onAppleSignIn}
        />
      ) : null}

      {magicLinkSent ? (
        <Text style={[theme.typography.body, { color: theme.colors.success, marginTop: 20 }]}>
          {t('auth.magicLinkSent')}
        </Text>
      ) : (
        <View style={styles.form}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                accessibilityLabel={t('auth.emailLabel')}
                placeholder={t('auth.emailLabel')}
                placeholderTextColor={theme.colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                style={[
                  styles.input,
                  { borderColor: theme.colors.border, color: theme.colors.textPrimary, borderRadius: theme.radii.md },
                ]}
              />
            )}
          />
          {errors.email ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>{errors.email.message}</Text>
          ) : null}
          <Pressable
            onPress={handleSubmit(onSubmitEmail)}
            disabled={submitting}
            accessibilityRole="button"
            style={[
              styles.button,
              { backgroundColor: theme.colors.accent, borderRadius: theme.radii.md, minHeight: minTouchTarget },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={theme.colors.textInverse} />
            ) : (
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textInverse }]}>
                {t('auth.sendMagicLink')}
              </Text>
            )}
          </Pressable>
        </View>
      )}

      <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.guestButton}>
        <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>{t('auth.continueAsGuest')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 40 },
  appleButton: { height: 50, marginTop: 24 },
  form: { marginTop: 24, gap: 8 },
  input: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 12 },
  button: { alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  guestButton: { alignItems: 'center', marginTop: 32 },
});
