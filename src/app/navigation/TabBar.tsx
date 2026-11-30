import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Activity,
  CalendarClock,
  House,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import type { MainTabParamList } from './types';

const TABS: Record<
  keyof MainTabParamList,
  { label: string; icon: LucideIcon }
> = {
  Today: { label: 'Today', icon: House },
  Accounts: { label: 'Accounts', icon: Users },
  FollowUps: { label: 'Follow-ups', icon: CalendarClock },
  Activity: { label: 'Activity', icon: Activity },
};

/** Translucent iOS-style tab bar with hairline divider and optional badges. */
export function TabBar({
  state,
  navigation,
  badges,
}: BottomTabBarProps & {
  badges: Partial<Record<keyof MainTabParamList, number>>;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(insets.bottom, SPACING.sm),
          backgroundColor: colors.chrome,
          borderTopColor: colors.separator,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const name = route.name as keyof MainTabParamList;
        const { label, icon: Icon } = TABS[name];
        const badge = badges[name] ?? 0;
        const color = focused ? colors.tint : colors.gray;
        return (
          <PressableScale
            key={route.key}
            testID={`tab-${name}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            haptic="selection"
            activeScale={0.9}
            style={styles.item}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
          >
            <View>
              <Icon size={25} color={color} strokeWidth={focused ? 2.4 : 2} />
              {badge > 0 ? (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: colors.red, borderColor: colors.chrome },
                  ]}
                >
                  <AppText variant="caption2" weight="bold" tint="#FFFFFF">
                    {badge > 9 ? '9+' : badge}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText
              variant="caption2"
              weight={focused ? 'semibold' : 'medium'}
              tint={color}
            >
              {label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: SPACING.sm,
  },
  item: { flex: 1, alignItems: 'center', gap: 3 },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
});
