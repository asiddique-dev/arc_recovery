import React, { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { FONTS, RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon;
  /** Rendered at the trailing edge (e.g. show/hide toggle, unit). */
  accessory?: React.ReactNode;
  prefix?: string;
  /** 'muted' = gray fill for fields placed on white cards. */
  tone?: 'surface' | 'muted';
  ref?: React.Ref<React.ComponentRef<typeof TextInput>>;
}

export function TextField({
  label,
  error,
  hint,
  icon: Icon,
  accessory,
  prefix,
  style,
  onFocus,
  onBlur,
  multiline,
  tone = 'surface',
  ref,
  ...rest
}: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? colors.red
    : focused
    ? colors.tint
    : 'transparent';

  return (
    <View style={styles.container}>
      {label ? (
        <AppText
          variant="footnote"
          weight="medium"
          color="secondaryLabel"
          style={styles.label}
        >
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.field,
          multiline && styles.multiline,
          {
            backgroundColor: tone === 'muted' ? colors.fill : colors.surface,
            borderColor,
          },
        ]}
      >
        {Icon ? (
          <Icon
            size={18}
            color={focused ? colors.tint : colors.tertiaryLabel}
            strokeWidth={2}
          />
        ) : null}
        {prefix ? (
          <AppText variant="body" weight="medium" color="secondaryLabel">
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.tertiaryLabel}
          selectionColor={colors.tint}
          cursorColor={colors.tint}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          {...rest}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            { color: colors.label, fontFamily: FONTS.regular },
            multiline && styles.inputMultiline,
            style,
          ]}
        />
        {accessory}
      </View>
      {error ? (
        <AppText variant="footnote" color="red" style={styles.message}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText
          variant="footnote"
          color="secondaryLabel"
          style={styles.message}
        >
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 0 },
  label: { marginBottom: 6, marginLeft: SPACING.xs },
  field: {
    minHeight: 50,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  multiline: {
    minHeight: 96,
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 12, letterSpacing: -0.2 },
  inputMultiline: { minHeight: 76, paddingTop: 4 },
  message: { marginTop: 6, marginLeft: SPACING.xs },
});
