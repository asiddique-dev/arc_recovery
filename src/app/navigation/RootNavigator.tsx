import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '../../features/auth/auth-store';
import { useFollowUps } from '../../features/accounts/use-accounts';
import { LoginScreen } from '../../features/auth/LoginScreen';
import { TodayScreen } from '../../features/today/TodayScreen';
import { AccountsScreen } from '../../features/accounts/AccountsScreen';
import { AccountDetailScreen } from '../../features/accounts/AccountDetailScreen';
import { FollowUpsScreen } from '../../features/followups/FollowUpsScreen';
import { ActivityScreen } from '../../features/activity/ActivityScreen';
import { VisitDetailScreen } from '../../features/activity/VisitDetailScreen';
import { ProfileScreen } from '../../features/profile/ProfileScreen';
import { VisitFlowScreen } from '../../features/visits/VisitFlowScreen';
import { VisitSuccessScreen } from '../../features/visits/VisitSuccessScreen';
import { useTheme } from '../../theme/ThemeProvider';
import { TabBar } from './TabBar';
import type { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const dueFollowUps = useFollowUps().filter(f => f.daysUntilDue <= 0).length;
  return (
    <Tabs.Navigator
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={props => (
        <TabBar {...props} badges={{ FollowUps: dueFollowUps }} />
      )}
    >
      <Tabs.Screen name="Today" component={TodayScreen} />
      <Tabs.Screen name="Accounts" component={AccountsScreen} />
      <Tabs.Screen name="FollowUps" component={FollowUpsScreen} />
      <Tabs.Screen name="Activity" component={ActivityScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const status = useAuthStore(s => s.status);
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'ios_from_right',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {status !== 'signedIn' ? (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ animation: 'fade' }}
        />
      ) : (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabs}
            options={{ animation: 'fade' }}
          />
          <Stack.Screen name="AccountDetail" component={AccountDetailScreen} />
          <Stack.Screen name="VisitDetail" component={VisitDetailScreen} />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="VisitFlow"
            component={VisitFlowScreen}
            options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
          />
          <Stack.Screen
            name="VisitSuccess"
            component={VisitSuccessScreen}
            options={{ animation: 'fade', gestureEnabled: false }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
