import { create } from 'zustand'
import { getCurrentPeriod } from '@/lib/utils/date'
interface AppStore { currentYear: number; currentMonth: number; sidebarOpen: boolean; setCurrentPeriod: (year: number, month: number) => void; setSidebarOpen: (open: boolean) => void; resetToCurrentMonth: () => void }
export const useAppStore = create<AppStore>((set) => { const { year, month } = getCurrentPeriod(); return { currentYear: year, currentMonth: month, sidebarOpen: true, setCurrentPeriod: (year, month) => set({ currentYear: year, currentMonth: month }), setSidebarOpen: (open) => set({ sidebarOpen: open }), resetToCurrentMonth: () => { const { year, month } = getCurrentPeriod(); set({ currentYear: year, currentMonth: month }) } } })
