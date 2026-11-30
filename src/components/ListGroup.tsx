import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

interface ListGroupProps {
  header?: string;
  footer?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** iOS "inset grouped" table section. Rows get hairline separators automatically. */
export function ListGroup({ header, footer, children, style }: ListGroupProps) {
  const { colors, shadows } = useTheme();
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={style}>
      {header ? <SectionHeader title={header} /> : null}
      <View
        style={[
          styles.group,
          { backgroundColor: colors.surface },
          shadows.card,
        ]}
      >
        {rows.map((child, i) => (
          <View key={i}>
            {child}
            {i < rows.length - 1 ? (
              <View
                style={[
                  styles.separator,
                  { backgroundColor: colors.separator },
                ]}
              />
            ) : null}
          </View>
        ))}
      </View>
      {footer ? (
        <AppText
          variant="footnote"
          color="secondaryLabel"
          style={styles.footer}
        >
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.headerRow}>
      <AppText
        variant="footnote"
        weight="semibold"
        color="secondaryLabel"
        uppercase
      >
        {title}
      </AppText>
      {action}
    </View>
  );
}

export interface IconTileProps {
  icon: LucideIcon;
  color: string;
  size?: number;
}

/** Colored rounded-square icon, as in iOS Settings. */
export function IconTile({ icon: Icon, color, size = 30 }: IconTileProps) {
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.27,
          backgroundColor: color,
        },
      ]}
    >
      <Icon size={size * 0.58} color="#FFFFFF" strokeWidth={2.2} />
    </View>
  );
}

export interface ListRowProps {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: LucideIcon;
  iconColor?: string;
  onPress?: () => void;
  accessory?: React.ReactNode;
  destructive?: boolean;
  showChevron?: boolean;
  testID?: string;
}

export function ListRow({
  title,
  subtitle,
  value,
  icon,
  iconColor,
  onPress,
  accessory,
  destructive,
  showChevron = onPress != null,
  testID,
}: ListRowProps) {
  const { colors } = useTheme();
  const content = (
    <View style={styles.row}>
      {icon ? <IconTile icon={icon} color={iconColor ?? colors.tint} /> : null}
      <View style={styles.rowText}>
        <AppText
          variant="body"
          color={destructive ? 'red' : 'label'}
          numberOfLines={1}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="footnote" color="secondaryLabel" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText
          variant="body"
          color="secondaryLabel"
          numberOfLines={1}
          style={styles.value}
        >
          {value}
        </AppText>
      ) : null}
      {accessory}
      {showChevron ? (
        <ChevronRight
          size={18}
          color={colors.tertiaryLabel}
          strokeWidth={2.4}
        />
      ) : null}
    </View>
  );
  if (!onPress) {
    return content;
  }
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      haptic="selection"
      activeScale={0.985}
    >
      {content}
    </PressableScale>
  );
}

/** Label/value pair for detail screens. */
export function InfoRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.infoRow}>
      <AppText variant="subhead" color="secondaryLabel">
        {label}
      </AppText>
      <AppText
        variant="subhead"
        weight="medium"
        tint={valueColor}
        style={styles.infoValue}
        numberOfLines={3}
      >
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: RADII.lg, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: SPACING.lg },
  footer: { marginTop: SPACING.sm, marginHorizontal: SPACING.lg },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    marginHorizontal: SPACING.lg,
  },
  tile: { alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    minHeight: 52,
  },
  rowText: { flex: 1, gap: 2 },
  value: { maxWidth: '50%' },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
  },
  infoValue: { flex: 1, textAlign: 'right' },
});
