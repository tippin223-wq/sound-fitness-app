"use client";

import {useRouter} from "next/navigation";
import MemberCalendarDialog from "@/components/dashboard/MemberCalendarDialog";
import {ROUTES} from "@/lib/routes";

export default function CalendarPage() {
  const router=useRouter();
  return <MemberCalendarDialog onDismiss={()=>router.replace(ROUTES.dashboard.home)}/>;
}
