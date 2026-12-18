/** A YYYY-MM-DD date as midnight UTC (leagues end on a UTC week). */
export const utcDate = (day: string) => new Date(`${day}T00:00:00Z`)
export const nextMidnight = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
export function timeLeft(end: Date, now = new Date()) {
  const hours = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 3_600_000))
  if (hours >= 48) return `${Math.floor(hours / 24)} days`
  return hours >= 1 ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : 'less than an hour'
}
