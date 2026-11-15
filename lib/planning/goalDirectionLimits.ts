/** Product planning ranges, not guaranteed physiological gains. */
export function sixMonthGoalEnd(start: string): string {
  const date = new Date(`${start}T12:00:00Z`);
  if (!Number.isFinite(date.getTime())) return "";
  const end = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+7,0,12));
  end.setUTCDate(Math.min(date.getUTCDate(),end.getUTCDate()));
  return end.toISOString().slice(0,10);
}
export function goalDirectionLimits(start?: string, end?: string) {
  const days = start && end ? (Date.parse(end)-Date.parse(start))/86400000 : NaN;
  const fraction = Number.isFinite(days) ? Math.max(0,Math.min(1,days/182.625)) : 1;
  const rounded = (max:number,step:number) => Math.max(step,Math.floor(max*fraction/step)*step);
  return {muscleGain:rounded(12,.5),fatLoss:rounded(52,.5),strengthGain:rounded(100,1),mobilityGain:rounded(45,1),conditioningGain:rounded(120,1)};
}
