// src/services/notification.service.ts

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { parseISO, subDays, isValid, isFuture } from 'date-fns';
import { Subscription } from '../types';

/** Request push notification permissions from the user */
export const requestNotificationPermissions = async (): Promise<boolean> => {
  if (Platform.OS === 'web' || !Device.isDevice) {
    console.log('Notifications only work on physical devices.');
    return false;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Notification permission denied.');
    return false;
  }

  // Android requires a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Subscription Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6C63FF',
    });
  }

  return true;
};

/**
 * Schedule a local notification reminder for a subscription.
 * Cancels any previous notification for this subscription first.
 * Returns the notification identifier string.
 */
export const scheduleRenewalReminder = async (
  subscription: Subscription
): Promise<string | null> => {
  if (subscription.status !== 'Active') return null;

  const renewalDate = parseISO(subscription.renewalDate);
  if (!isValid(renewalDate)) return null;

  // Calculate the reminder date (N days before renewal)
  const reminderDate = subDays(renewalDate, subscription.reminderDaysBefore);
  reminderDate.setHours(9, 0, 0, 0); // Fire at 9:00 AM

  // Don't schedule if the reminder date is in the past
  if (!isFuture(reminderDate)) return null;

  // Cancel any existing notification for this subscription
  await cancelRenewalReminder(subscription.id);

  const identifier = await Notifications.scheduleNotificationAsync({
    identifier: `sub-${subscription.id}`,
    content: {
      title: '💳 Subscription Renewal Reminder',
      body: `Your ${subscription.name} subscription renews in ${subscription.reminderDaysBefore} day${subscription.reminderDaysBefore > 1 ? 's' : ''}. Do you still use it?`,
      data: { subscriptionId: subscription.id },
      sound: true,
    },
    trigger: {
      date: reminderDate,
    },
  });

  return identifier;
};

/** Cancel the scheduled notification for a specific subscription */
export const cancelRenewalReminder = async (subscriptionId: string): Promise<void> => {
  await Notifications.cancelScheduledNotificationAsync(`sub-${subscriptionId}`);
};

/** Cancel all scheduled notifications (e.g., on logout) */
export const cancelAllReminders = async (): Promise<void> => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};

/** Schedule reminders for all active subscriptions in bulk */
export const scheduleAllReminders = async (subscriptions: Subscription[]): Promise<void> => {
  for (const sub of subscriptions) {
    if (sub.status === 'Active') {
      await scheduleRenewalReminder(sub);
    }
  }
};
