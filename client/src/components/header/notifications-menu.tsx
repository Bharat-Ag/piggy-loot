"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/services/notification.service";
import type { Notification } from "@/types/notification";

export function NotificationsMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    getNotifications()
      .then(setNotifications)
      .catch(() => undefined);
  }, []);

  const unread = notifications.filter((notification) => !notification.read);

  const markAsRead = (id: string) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
    markNotificationRead(id).catch(() => undefined);
  };

  const markAllAsRead = () => {
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })));
    markAllNotificationsRead().catch(() => undefined);
  };

  return (
    <div className="relative">
      <Button
        aria-label="Notifications"
        aria-expanded={isOpen}
        className="relative"
        onClick={() => setIsOpen((open) => !open)}
        size="icon"
        variant="ghost"
      >
        <Bell />
        {unread.length > 0 && (
          <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-destructive text-[10px] text-destructive-foreground">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </Button>
      {isOpen && (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-lg border bg-popover p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-medium">Notifications</p>
            <div className="flex items-center gap-2">
              {notifications.length > 0 && <Badge variant="secondary">{unread.length} new</Badge>}
              {unread.length > 0 && (
                <Button className="h-auto px-1.5 py-1 text-xs" onClick={markAllAsRead} variant="ghost">
                  Mark all read
                </Button>
              )}
            </div>
          </div>
          {notifications.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">No upcoming jar deadlines.</p>
          ) : (
            <ul className="space-y-2 max-h-60 overflow-auto">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <Link
                    className={`block rounded-md p-2 hover:bg-muted ${
                      notification.read ? "opacity-60" : "bg-muted/50"
                    }`}
                    href={notification.walletId ? `/jars/${notification.walletId}` : "/"}
                    onClick={() => {
                      markAsRead(notification.id);
                      setIsOpen(false);
                    }}
                  >
                    <p
                      className={
                        notification.type === "JAR_OVERDUE"
                          ? "font-medium text-destructive"
                          : "font-medium text-amber-600"
                      }
                    >
                      {notification.type === "JAR_OVERDUE" ? "Overdue" : "Deadline approaching"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{notification.message}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
