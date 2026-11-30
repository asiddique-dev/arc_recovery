import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Sparkles,
  TriangleExclamationPoint,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { PressableScale } from '../../components/PressableScale';
import { Sheet } from '../../components/Sheet';
import { ArcLogo } from '../../components/Misc';
import { useTheme } from '../../theme/ThemeProvider';
import { withAlpha } from '../../theme/colors';
import { RADII, SPACING } from '../../theme/tokens';
import { DEMO_CREDENTIALS, ENV, isDemoMode } from '../../config/env';
import { toUserMessage } from '../../services/api';
import { haptics } from '../../services/haptics';
import { useAuthStore } from './auth-store';
import { AuroraBackground } from './AuroraBackground';

const LoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email')
    .email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

type FieldErrors = Partial<Record<'email' | 'password' | 'form', string>>;

export function LoginScreen() {
  const { colors, isDark, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const signIn = useAuthStore(s => s.signIn);
  const notice = useAuthStore(s => s.notice);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setSubmitting] = useState(false);
  const [isHelpOpen, setHelpOpen] = useState(false);
  const shake = useSharedValue(0);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  const fail = (next: FieldErrors) => {
    setErrors(next);
    haptics.error();
    shake.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 60 }),
      withTiming(-7, { duration: 60 }),
      withTiming(7, { duration: 60 }),
      withTiming(0, { duration: 50 }),
    );
  };

  const submit = async () => {
    const parsed = LoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      parsed.error.issues.forEach(i => {
        const key = i.path[0] as 'email' | 'password';
        fieldErrors[key] = fieldErrors[key] ?? i.message;
      });
      fail(fieldErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await signIn(parsed.data.email, parsed.data.password);
      haptics.success();
    } catch (err) {
      fail({ form: toUserMessage(err) });
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    haptics.selection();
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    setErrors({});
  };

  const cardBg = isDark ? withAlpha('#1C1C1E', 0.97) : 'rgba(255,255,255,0.97)';

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <AuroraBackground />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: insets.top + SPACING.huge,
              paddingBottom: insets.bottom + SPACING.lg,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            entering={FadeInDown.duration(700).springify()}
            style={styles.hero}
          >
            <View style={[styles.logoHalo, shadows.floating]}>
              <ArcLogo size={84} />
            </View>
            <AppText
              variant="largeTitle"
              tint="#FFFFFF"
              align="center"
              style={styles.brand}
            >
              ARC Recovery
            </AppText>
            <AppText
              variant="callout"
              tint="rgba(255,255,255,0.72)"
              align="center"
            >
              Every visit, pinned, proven and synced.
            </AppText>
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(150).duration(700).springify()}
            style={[styles.card, { backgroundColor: cardBg }, shadows.floating]}
          >
            <Animated.View style={shakeStyle}>
              <AppText variant="title2">Sign in</AppText>
              <AppText
                variant="subhead"
                color="secondaryLabel"
                style={styles.cardSubtitle}
              >
                Use the login issued by your ARC supervisor.
              </AppText>

              {notice || errors.form ? (
                <View
                  style={[
                    styles.alert,
                    { backgroundColor: withAlpha(colors.red, 0.1) },
                  ]}
                >
                  <TriangleExclamationPoint
                    size={16}
                    color={colors.red}
                    strokeWidth={2.4}
                  />
                  <AppText
                    variant="footnote"
                    weight="medium"
                    tint={colors.red}
                    style={styles.flex}
                  >
                    {errors.form ?? notice}
                  </AppText>
                </View>
              ) : null}

              <View style={styles.fields}>
                <TextField
                  testID="login-email"
                  tone="muted"
                  icon={Mail}
                  placeholder="Email address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="username"
                  autoComplete="email"
                  returnKeyType="next"
                  value={email}
                  onChangeText={setEmail}
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  error={errors.email}
                  style={styles.input}
                />
                <TextField
                  testID="login-password"
                  ref={passwordRef}
                  tone="muted"
                  icon={Lock}
                  placeholder="Password"
                  secureTextEntry={!isPasswordVisible}
                  textContentType="password"
                  autoComplete="password"
                  returnKeyType="go"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={submit}
                  error={errors.password}
                  accessory={
                    <PressableScale
                      accessibilityLabel={
                        isPasswordVisible ? 'Hide password' : 'Show password'
                      }
                      haptic="selection"
                      onPress={() => setPasswordVisible(v => !v)}
                      hitSlop={10}
                    >
                      {isPasswordVisible ? (
                        <EyeOff size={20} color={colors.secondaryLabel} />
                      ) : (
                        <Eye size={20} color={colors.secondaryLabel} />
                      )}
                    </PressableScale>
                  }
                />
              </View>

              <Button
                testID="login-submit"
                title="Sign In"
                onPress={submit}
                loading={isSubmitting}
                style={styles.submit}
              />
              <Button
                title="Forgot password?"
                variant="plain"
                size="sm"
                onPress={() => setHelpOpen(true)}
                fullWidth={false}
                style={styles.forgot}
              />
            </Animated.View>

            {isDemoMode ? (
              <PressableScale
                testID="demo-fill"
                onPress={fillDemo}
                activeScale={0.98}
                style={[
                  styles.demo,
                  {
                    backgroundColor: colors.tintSoft,
                    borderColor: withAlpha(colors.tint, 0.25),
                  },
                ]}
              >
                <View
                  style={[styles.demoIcon, { backgroundColor: colors.tint }]}
                >
                  <Sparkles size={16} color="#FFFFFF" strokeWidth={2.4} />
                </View>
                <View style={styles.flex}>
                  <AppText
                    variant="footnote"
                    weight="semibold"
                    tint={colors.tint}
                  >
                    DEMO MODE · tap to fill
                  </AppText>
                  <AppText variant="subhead" weight="medium" selectable>
                    {DEMO_CREDENTIALS.email} · {DEMO_CREDENTIALS.password}
                  </AppText>
                </View>
              </PressableScale>
            ) : null}
          </Animated.View>

          <AppText
            variant="caption"
            tint="rgba(255,255,255,0.55)"
            align="center"
            style={styles.footer}
          >
            ARC Recovery v{ENV.APP_VERSION}
            {isDemoMode ? ' · Demo data, no live server' : ''}
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>

      <Sheet
        visible={isHelpOpen}
        onClose={() => setHelpOpen(false)}
        title="Reset your password"
      >
        <View style={styles.help}>
          <View style={[styles.helpIcon, { backgroundColor: colors.tintSoft }]}>
            <KeyRound size={28} color={colors.tint} strokeWidth={2.2} />
          </View>
          <AppText variant="callout" color="secondaryLabel" align="center">
            Accounts are managed from the ARC admin dashboard. Ask your
            supervisor or the admin team to reset your password, then sign in
            with the new one.
          </AppText>
          <Button title="Got it" onPress={() => setHelpOpen(false)} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#041434' },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'center',
    gap: SPACING.xxl,
  },
  hero: { alignItems: 'center', gap: SPACING.sm },
  logoHalo: { borderRadius: 26, marginBottom: SPACING.md },
  brand: { fontSize: 34, lineHeight: 41 },
  card: { borderRadius: RADII.xxl, padding: SPACING.xl, gap: SPACING.lg },
  cardSubtitle: { marginTop: 4 },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.sm,
    marginTop: SPACING.md,
  },
  fields: { gap: SPACING.md, marginTop: SPACING.lg },
  input: {},
  submit: { marginTop: SPACING.xl },
  forgot: { alignSelf: 'center', marginTop: SPACING.xs },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  demoIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { marginTop: SPACING.sm },
  help: { gap: SPACING.lg, alignItems: 'center' },
  helpIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
