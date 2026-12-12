export type ScheduledWorkoutPreview={id:string;date:string;time?:string;title:string;type?:string;status?:string};
/** Use saved calendar dates, never extrapolated or unsaved program previews. */
export function nextScheduledWorkout<T extends ScheduledWorkoutPreview>(items:T[],now=new Date()):T|null{
 const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
 return items.filter(item=>{
  if(!item.title?.trim()||/complete|cancel|missed|skip|done|draft|archive/i.test(item.status||'')||/nutrition|meal|check.in|lesson|completed/i.test(item.type||''))return false;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(item.date)||item.date<today)return false;
  const date=new Date(`${item.date}T12:00:00`);if(!Number.isFinite(date.getTime())||date.getDate()!==Number(item.date.slice(8)))return false;
  if(item.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time))return false;
  return item.date!==today||!item.time||new Date(`${item.date}T${item.time}:00`).getTime()>=now.getTime();
 }).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'23:59').localeCompare(b.time||'23:59'))[0]||null;
}
