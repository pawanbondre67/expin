import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { format } from 'date-fns'
import { v4 as uuid } from 'uuid'
import { useExpenseStore } from './expenseStore'

export const useRecurringStore = create(
  persist(
    (set, get) => ({
      items: [],

      addRecurring: (data) => {
        const item = {
          id: uuid(),
          type: data.type || 'expense',
          amount: Number(data.amount),
          category: data.category,
          note: data.note || '',
          dayOfMonth: Math.min(28, Math.max(1, Number(data.dayOfMonth) || 1)),
          lastRunMonth: '',
          active: true,
          createdAt: Date.now(),
        }
        set((s) => ({ items: [item, ...s.items] }))
        return item
      },

      removeRecurring: (id) =>
        set((s) => ({ items: s.items.filter((i) => i.id !== id) })),

      toggleRecurring: (id) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.id === id ? { ...i, active: !i.active } : i,
          ),
        })),

      processDueItems: () => {
        const today = new Date()
        const monthKey = format(today, 'yyyy-MM')
        const day = today.getDate()
        const expenseStore = useExpenseStore.getState()
        let created = 0

        const updated = get().items.map((item) => {
          if (!item.active || item.lastRunMonth === monthKey) return item
          if (day < item.dayOfMonth) return item

          expenseStore.addExpense({
            type: item.type,
            amount: item.amount,
            category: item.category,
            note: `${item.note} (recurring)`.trim(),
            date: format(today, 'yyyy-MM-dd'),
            isRecurring: true,
          })
          created += 1
          return { ...item, lastRunMonth: monthKey }
        })

        if (created > 0) set({ items: updated })
        return created
      },

      clearAll: () => set({ items: [] }),
    }),
    { name: 'expin-recurring' },
  ),
)
