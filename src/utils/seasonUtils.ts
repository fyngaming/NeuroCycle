/**
 * Season & Weekly Cycle Utilities for NeuroCycle Leaderboard
 * Menangani siklus mingguan (Senin 00:00:00 - Minggu 23:59:59 WIB),
 * identifier musim ISO, parser tanggal multibahasa/format, dan countdown sisa waktu.
 */

export interface WeekBounds {
  monday: Date;
  sunday: Date;
}

/**
 * Mendapatkan batas waktu awal minggu (Senin 00:00:00.000)
 * dan akhir minggu (Minggu 23:59:59.999) dari tanggal referensi.
 */
export function getCurrentWeekBounds(referenceDate: Date = new Date()): WeekBounds {
  const d = new Date(referenceDate);
  const day = d.getDay(); // 0 is Sunday, 1 is Monday ... 6 is Saturday
  // Jika hari Minggu (0), mundur 6 hari untuk mencapai Senin. Jika Senin-Sabtu (1..6), mundur (day - 1).
  const diffToMonday = (day === 0 ? -6 : 1) - day;

  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return { monday, sunday };
}

/**
 * Menghasilkan Season ID unik berdasarkan standar ISO Week (contoh: "2026-W48").
 */
export function getSeasonId(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Menghasilkan label musim yang ramah dibaca manusia (contoh: "23 Nov - 29 Nov 2026").
 */
export function getSeasonLabel(referenceDate: Date = new Date()): string {
  const { monday, sunday } = getCurrentWeekBounds(referenceDate);
  const startDay = monday.getDate();
  const startMonth = monday.toLocaleDateString('id-ID', { month: 'short' });
  const endDay = sunday.getDate();
  const endMonth = sunday.toLocaleDateString('id-ID', { month: 'short' });
  const year = sunday.getFullYear();
  return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`;
}

/**
 * Menghitung sisa waktu hingga reset mingguan (Minggu 23:59:59).
 */
export function getTimeUntilWeeklyReset(now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpiringSoon: boolean;
  formattedString: string;
} {
  const { sunday } = getCurrentWeekBounds(now);
  const diffMs = Math.max(0, sunday.getTime() - now.getTime());

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} Hari`);
  if (hours > 0 || days > 0) parts.push(`${hours} Jam`);
  parts.push(`${minutes} Menit`);

  return {
    days,
    hours,
    minutes,
    seconds,
    isExpiringSoon: days === 0 && hours < 6,
    formattedString: parts.join(' ')
  };
}

/**
 * Parser tangguh untuk berbagai format tanggal riwayat:
 * - ISO string: "2026-11-28T04:20:00.000Z"
 * - ID format: "28/11/2026, 11.41.00" atau "28/11/2026 11:41" atau "28/11/2026"
 * - Timestamp angka / Date object
 */
export function parseDateSafe(dateVal: any): Date | null {
  if (!dateVal) return null;
  if (dateVal instanceof Date) return isNaN(dateVal.getTime()) ? null : dateVal;
  if (typeof dateVal === 'number') {
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof dateVal === 'string') {
    // 1. Coba native parse (ISO / RFC)
    const nativeParsed = Date.parse(dateVal);
    if (!isNaN(nativeParsed)) {
      return new Date(nativeParsed);
    }

    // 2. Format khas Indonesia: "DD/MM/YYYY, HH.MM.SS" atau "DD/MM/YYYY"
    const clean = dateVal.trim();
    const parts = clean.split(/[,\s]+/);
    if (parts.length > 0 && parts[0].includes('/')) {
      const dmy = parts[0].replace(/[^\d/]/g, '').split('/').map(Number);
      if (dmy.length === 3) {
        const [day, month, year] = dmy;
        let hour = 0;
        let min = 0;
        let sec = 0;
        if (parts[1]) {
          const timeParts = parts[1].split(/[:.]/).map(Number);
          if (!isNaN(timeParts[0])) hour = timeParts[0];
          if (!isNaN(timeParts[1])) min = timeParts[1];
          if (!isNaN(timeParts[2])) sec = timeParts[2];
        }
        const d = new Date(year, month - 1, day, hour, min, sec);
        if (!isNaN(d.getTime())) return d;
      }
    }
  }
  return null;
}

/**
 * Memeriksa apakah suatu tanggal berada dalam minggu yang ditentukan.
 */
export function isDateInCurrentWeek(dateVal: any, referenceDate: Date = new Date()): boolean {
  const d = parseDateSafe(dateVal);
  if (!d) return false;
  const { monday, sunday } = getCurrentWeekBounds(referenceDate);
  return d.getTime() >= monday.getTime() && d.getTime() <= sunday.getTime();
}
