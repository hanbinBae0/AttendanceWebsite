import { format } from 'date-fns';
import { utcToZonedTime } from 'date-fns-tz';

export function useKstWeek() {
  const now = new Date();
  const kst = utcToZonedTime(now, 'Asia/Seoul');
  
  // Use ISO week format (Monday-Sunday)
  const dateISO = format(kst, 'yyyy-MM-dd');
  const weekId = format(kst, "RRRR-'W'II"); // e.g., 2025-W33
  const label = format(kst, 'MMM d (EEE)'); // e.g., Aug 17 (Sun)
  
  return { weekId, dateISO, label };
}

export function getWeekId(date) {
  const kst = utcToZonedTime(date, 'Asia/Seoul');
  return format(kst, "RRRR-'W'II");
}

export function getWeekLabel(date) {
  const kst = utcToZonedTime(date, 'Asia/Seoul');
  return format(kst, 'MMM d (EEE)');
}