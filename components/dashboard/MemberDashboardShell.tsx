"use client";

import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import OffscreenAnimationPauser from "@/components/dashboard/OffscreenAnimationPauser";
import { ProfileProvider } from "@/components/profile/ProfileProvider";
import PlanningProvider from "@/components/dashboard/PlanningProvider";
import { ROUTES } from "@/lib/routes";
import { supabase } from "@/lib/supabaseClient";

import { calendarRequest } from "./openMemberCalendar";

const MemberCalendarDialog = lazy(() => import("./MemberCalendarDialog"));

// Bookmarks and external links open the same dialog over the dashboard.
function CalendarDeepLink() {
  const params = useSearchParams();
  const router = useRouter();
  if (params.get("calendar") !== "open") return null;
  return <MemberCalendarDialog onDismiss={() => {
    const query = new URLSearchParams(params);
    query.delete("calendar");
    router.replace(ROUTES.dashboard.home + (query.size ? "?" + query : ""), {scroll:false});
  }}/>;
}

export default function MemberDashboardShell({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [calendar,setCalendar] = useState<{eventId?:string}|null>(null);
  useEffect(() => {
    setCalendar(null);
    const open = (event: Event) => setCalendar({eventId:(event as CustomEvent<string>).detail});
    window.addEventListener(calendarRequest,open);
    return () => window.removeEventListener(calendarRequest,open);
  }, [pathname]);

  const useEmbeddedHeader =
    pathname === ROUTES.dashboard.home ||
    pathname === ROUTES.dashboard.goals ||
    pathname === ROUTES.dashboard.trainingPlans ||
    pathname === ROUTES.dashboard.sessions ||
    pathname === ROUTES.dashboard.profile ||
    pathname === ROUTES.dashboard.exerciseLibrary ||
    pathname === ROUTES.workoutBuilder.exerciseLibrary;

  // The server middleware (proxy.ts) already validates the session on every
  // /dashboard request and redirects out if it's missing/expired, so we render
  // the dashboard immediately instead of blanking the whole (7k-node) page for
  // up to 3.5s behind a redundant client auth check. Here we only verify the
  // member ROLE, in the background, using the cached session (getSession, no
  // network round-trip) — and redirect out only on a definite non-member.
  useEffect(() => {
    let isActive = true;

    async function verifyRole() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const user = session?.user ?? null;
        if (!isActive) return;

        if (!user) {
          router.replace(ROUTES.auth.login);
          return;
        }

        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        if (!isActive) return;

        if (!error && profile?.role && profile.role !== "member") {
          await supabase.auth.signOut();
          router.replace(ROUTES.auth.login);
        }
      } catch {
        // Best-effort background check; the server middleware is the real gate.
      }
    }

    verifyRole();

    return () => {
      isActive = false;
    };
  }, [router]);

  return (
    <PlanningProvider><ProfileProvider><div data-member-app className="contents"
      onClickCapture={event=>{
        if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link=event.target instanceof Element ? event.target.closest("a") : null;
        if(!link || link.target || link.hasAttribute("download") || link.getAttribute("href")!==ROUTES.dashboard.calendar) return;
        event.preventDefault();
        setCalendar({});
      }}>
      <OffscreenAnimationPauser />
      {useEmbeddedHeader ? null : <AppHeader />}
      {children}
      <Suspense fallback={null}>
        {calendar ? <MemberCalendarDialog eventId={calendar.eventId} onDismiss={()=>setCalendar(null)}/>
          : pathname === ROUTES.dashboard.home && <CalendarDeepLink/>}
      </Suspense>
    </div></ProfileProvider></PlanningProvider>
  );
}
