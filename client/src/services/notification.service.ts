import api from "./api";
import type { Notification } from "@/types/notification";

export async function getNotifications(): Promise<Notification[]> {
  const { data } = await api.get<{ notifications: Notification[] }>("/notifications");
  return data.notifications;
}

export async function markNotificationRead(id: string): Promise<Notification> {
  const { data } = await api.patch<{ notification: Notification }>(`/notifications/${id}/read`);
  return data.notification;
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post("/notifications/read-all");
}
