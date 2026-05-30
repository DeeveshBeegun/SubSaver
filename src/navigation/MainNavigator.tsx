// src/navigation/MainNavigator.tsx

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList, HomeStackParamList, RootStackParamList } from '../types';
import { Colors } from '../constants/colors';

// Screens
import HomeScreen from '../screens/home/HomeScreen';
import AllSubscriptionsScreen from '../screens/subscriptions/AllSubscriptionsScreen';
import InsightsScreen from '../screens/insights/InsightsScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import AddSubscriptionScreen from '../screens/subscriptions/AddSubscriptionScreen';
import SubscriptionDetailsScreen from '../screens/subscriptions/SubscriptionDetailsScreen';
import PremiumScreen from '../screens/premium/PremiumScreen';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Home stack contains all detail screens
const HomeStackNavigator: React.FC = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="HomeMain"             component={HomeScreen} />
    <HomeStack.Screen name="AddSubscription"      component={AddSubscriptionScreen} />
    <HomeStack.Screen name="SubscriptionDetails"  component={SubscriptionDetailsScreen} />
  </HomeStack.Navigator>
);

const TabsNavigator: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarStyle: {
        backgroundColor: Colors.card,
        borderTopColor: Colors.divider,
        borderTopWidth: 1,
        height: 64,
        paddingBottom: 10,
        paddingTop: 6,
        elevation: 8,
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      tabBarIcon: ({ color, size, focused }) => {
        const icons: Record<string, [string, string]> = {
          HomeStack:     ['home',         'home-outline'],
          Subscriptions: ['layers',       'layers-outline'],
          Insights:      ['analytics',    'analytics-outline'],
          Settings:      ['settings',     'settings-outline'],
        };
        const [active, inactive] = icons[route.name] ?? ['ellipse', 'ellipse-outline'];
        return <Ionicons name={(focused ? active : inactive) as any} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="HomeStack"     component={HomeStackNavigator} options={{ title: 'Home' }} />
    <Tab.Screen name="Subscriptions" component={AllSubscriptionsScreen} />
    <Tab.Screen name="Insights"      component={InsightsScreen} />
    <Tab.Screen name="Settings"      component={SettingsScreen} />
  </Tab.Navigator>
);

// Root stack: tabs + app-wide modal screens presented above the tab bar.
const MainNavigator: React.FC = () => (
  <RootStack.Navigator screenOptions={{ headerShown: false }}>
    <RootStack.Screen name="Tabs" component={TabsNavigator} />
    <RootStack.Screen
      name="Premium"
      component={PremiumScreen}
      options={{ presentation: 'modal' }}
    />
  </RootStack.Navigator>
);

export default MainNavigator;
