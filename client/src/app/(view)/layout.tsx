import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { NotificationsMenu } from "@/components/header/notifications-menu";
import { PersonSearch } from "@/components/header/person-search";
import { ProfileMenu } from "@/components/header/profile-menu";
import { SessionEventsListener } from "@/components/auth/session-events-listener";

export default async function ViewLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex min-h-svh">
      <SessionEventsListener />
      <Sidebar />
      <div className="flex flex-1 flex-col bg-muted/20">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-background px-6 py-4">
          <div className="ml-auto">
            <PersonSearch />
          </div>
          <div className="flex items-center gap-3">
            <NotificationsMenu />
            <ProfileMenu name={session.user.name} email={session.user.email} />
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
