"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { EditProfileDialog } from "@/components/settings/edit-profile-dialog";
import { ChangePasswordDialog } from "@/components/settings/change-password-dialog";
import { DeleteAccountDialog } from "@/components/settings/delete-account-dialog";
import { useHideAmounts } from "@/hooks/use-hide-amounts";
import { getCurrentUser, type CurrentUser } from "@/services/user.service";
import { getApiErrorMessage } from "@/services/api";

const STREAK_REMINDERS_KEY = "piggy-loot-pref-streak-reminders";
const MILESTONE_CELEBRATIONS_KEY = "piggy-loot-pref-milestone-celebrations";

function readBooleanPref(key: string, fallback: boolean) {
  if (typeof window === "undefined") return fallback;
  const stored = localStorage.getItem(key);
  return stored === null ? fallback : stored === "true";
}

function initials(name?: string) {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function PreferenceRow({
  title,
  description,
  control,
}: {
  title: string;
  description: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {control}
    </div>
  );
}

export default function SettingsPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const { hideAmounts, setHideAmounts } = useHideAmounts();
  const [streakReminders, setStreakReminders] = useState(true);
  const [milestoneCelebrations, setMilestoneCelebrations] = useState(true);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch((error) => toast.error(getApiErrorMessage(error, "Could not load your profile")));
    // Reading localStorage on mount (not a lazy useState initializer) so the
    // first client render matches the server-rendered default before these
    // flip to their real stored values.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStreakReminders(readBooleanPref(STREAK_REMINDERS_KEY, true));
    setMilestoneCelebrations(readBooleanPref(MILESTONE_CELEBRATIONS_KEY, true));
  }, []);

  const toggleStreakReminders = (value: boolean) => {
    localStorage.setItem(STREAK_REMINDERS_KEY, String(value));
    setStreakReminders(value);
  };

  const toggleMilestoneCelebrations = (value: boolean) => {
    localStorage.setItem(MILESTONE_CELEBRATIONS_KEY, String(value));
    setMilestoneCelebrations(value);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-lg font-semibold">Profile & settings</h1>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
        <Card className="h-fit">
          <CardContent className="flex flex-col items-center gap-2 pt-6 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground">
              {initials(user?.name)}
            </div>
            <p className="font-medium">{user?.name ?? "..."}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            {user && <EditProfileDialog user={user} onUpdated={setUser} />}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Preferences</CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              <PreferenceRow
                title="Base currency"
                description="Used across all jars"
                control={<Badge variant="secondary">₹ INR</Badge>}
              />
              <PreferenceRow
                title="Hide amounts by default"
                description="Blur balances until unlocked"
                control={<Switch checked={hideAmounts} onCheckedChange={setHideAmounts} />}
              />
              <PreferenceRow
                title="Streak reminders"
                description="Nudge me if I haven't saved today"
                control={
                  <Switch checked={streakReminders} onCheckedChange={toggleStreakReminders} />
                }
              />
              <PreferenceRow
                title="Milestone celebrations"
                description="Notify me at 25/50/75/100%"
                control={
                  <Switch
                    checked={milestoneCelebrations}
                    onCheckedChange={toggleMilestoneCelebrations}
                  />
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Security</CardTitle>
            </CardHeader>
            <CardContent>
              <PreferenceRow
                title="Password"
                description="Change your account password"
                control={<ChangePasswordDialog />}
              />
            </CardContent>
          </Card>

          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="text-base text-destructive">Danger zone</CardTitle>
            </CardHeader>
            <CardContent>
              <PreferenceRow
                title="Delete account"
                description="Permanently remove your data and jars - this can't be undone"
                control={<DeleteAccountDialog />}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
