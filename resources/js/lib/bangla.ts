const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

const BANGLA_MONTHS = [
    'জানুয়ারি',
    'ফেব্রুয়ারি',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
] as const;

const BANGLA_WEEKDAYS = [
    'রবিবার',
    'সোমবার',
    'মঙ্গলবার',
    'বুধবার',
    'বৃহস্পতিবার',
    'শুক্রবার',
    'শনিবার',
] as const;

export function toBanglaDigits(value: string | number): string {
    return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function getBanglaMonthName(month: number): string {
    return BANGLA_MONTHS[month - 1] ?? '';
}

export function getBanglaWeekday(isoDate: string): string {
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return '';
    const date = new Date(y, m - 1, d);
    return BANGLA_WEEKDAYS[date.getDay()] ?? '';
}

export function formatBanglaDate(isoDate: string, separator = '.'): string {
    const [y, m, d] = isoDate.split('-');
    if (!y || !m || !d) return isoDate;
    return toBanglaDigits(`${d.padStart(2, '0')}${separator}${m.padStart(2, '0')}${separator}${y}`);
}

export function getMonthRangeBangla(year: number, month: number): { start: string; end: string } {
    const daysInMonth = new Date(year, month, 0).getDate();
    const mm = String(month).padStart(2, '0');
    const ddEnd = String(daysInMonth).padStart(2, '0');
    return {
        start: toBanglaDigits(`01/${mm}/${year}`),
        end: toBanglaDigits(`${ddEnd}/${mm}/${year}`),
    };
}
