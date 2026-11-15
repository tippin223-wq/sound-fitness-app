type WeightPoint = {savedAt: string; weight: string};
function dayOf(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
/** Repeated manual saves replace today's weigh-in without dropping other measurements. */
export function upsertDailyWeight<T extends WeightPoint>(history: T[], point: T): T[] {
  if (!point.weight.trim() || !dayOf(point.savedAt)) return [...history, point];
  const day = dayOf(point.savedAt);
  const matches = history.map((entry, index) => entry.weight.trim() && dayOf(entry.savedAt) === day ? index : -1).filter(index => index >= 0);
  if (!matches.length) return [...history, point];
  const latest = matches.reduce((best, index) => Date.parse(history[index].savedAt) >= Date.parse(history[best].savedAt) ? index : best);
  return history.map((entry, index) => index === latest ? {...entry, ...point} : matches.includes(index) ? {...entry, weight: ""} : entry);
}
