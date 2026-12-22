export const calendarRequest = "sound-fitness:open-calendar";

export function openMemberCalendar(eventId?: string) {
  window.dispatchEvent(new CustomEvent(calendarRequest, {detail:eventId}));
}
