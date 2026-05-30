// App.tsx — root entry point

import 'react-native-gesture-handler'; // Must be first import
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import ErrorBoundary from './src/components/ErrorBoundary';
import { AuthProvider } from './src/contexts/AuthContext';
import { requestNotificationPermissions } from './src/services/notification.service';
import { initBilling, endBilling } from './src/services/billing.service';
import { logEvent } from './src/services/analytics.service';

export default function App() {
  useEffect(() => {
    // Request notification permissions on first app load
    requestNotificationPermissions();
    // Open the Play Billing connection (no-op when native module is absent).
    initBilling();
    logEvent('app_open');
    return () => { endBilling(); };
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <SafeAreaProvider>
          <StatusBar style="dark" backgroundColor="transparent" translucent />
          <AppNavigator />
        </SafeAreaProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}