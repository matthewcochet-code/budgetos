import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import { fr } from 'date-fns/locale'
export function getCurrentPeriod(): { year: number; month: number } { const now = new Date(); return { year: now.getFullYear(), month: now.getMonth() + 1 } }
export function formatMonthYear(year: number, month: number): string { return format(new Date(year, month - 1, 1), 'MMMM yyyy', { locale: fr }) }
export function formatMonthShort(year: number, month: number): string { return format(new Date(year, month - 1, 1), 'MMM yy', { locale: fr }) }
export function formatDate(dateString: string): string { return format(new Date(dateString), 'd MMM yyyy', { locale: fr }) }
export function formatDateShort(dateString: string): string { return format(new Date(dateString), 'd MMM', { locale: fr }) }
export function getLastNMonths(n: number): { year: number; month: number }[] { const result = []; const now = new Date(); for (let i = n - 1; i >= 0; i--) { const d = subMonths(now, i); result.push({ year: d.getFullYear(), month: d.getMonth() + 1 }) }; return result }
export function getPreviousMonth(year: number, month: number): { year: number; month: number } { const d = subMonths(new Date(year, month - 1, 1), 1); return { year: d.getFullYear(), month: d.getMonth() + 1 } }
export const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']
