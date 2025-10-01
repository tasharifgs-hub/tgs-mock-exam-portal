"use server";

import { scheduleNotifications, ScheduleNotificationsInput } from "@/ai/flows/intelligent-notification-scheduler";

export async function scheduleNotificationsAction(input: ScheduleNotificationsInput) {
  try {
    const result = await scheduleNotifications(input);
    return result.notificationTimings;
  } catch (error) {
    console.error("Error scheduling notifications:", error);
    return [];
  }
}
