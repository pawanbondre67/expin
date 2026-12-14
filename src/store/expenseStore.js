import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import {
  filterMainMoneyEntries,
  filterByMonth,
  getDailyTotals,
  getMonthlyTotals,
  isPeopleMoneyEntry,
} from '@/utils/calculations'
import { PEOPLE_CATEGORY } from '@/utils/categories'
import { useFriendStore } from './friendStore'

function normalizePeopleExpense(expense) {
  return expense.linkedFriendId || expense.linkedPeople
    ? { ...expense, category: PEOPLE_CATEGORY }
    : expense
}

export const useExpenseStore = create(
  persist(
    (set, get) => ({
      expenses: [],

      addExpense: (data) => {
        const entry = {
          id: uuid(),
          type: data.type,
          amount: Number(data.amount),
          category:
            data.linkedFriendId || data.linkedPeople
              ? PEOPLE_CATEGORY
              : data.category || 'Other',
          note: data.note || '',
          date: data.date,
          linkedFriendId: data.linkedFriendId || null,
          linkedPeople: Boolean(data.linkedPeople || data.linkedFriendId),
          source: data.source || 'manual',
          smsFingerprint: data.smsFingerprint || null,
          smsFingerprints: Array.isArray(data.smsFingerprints)
            ? data.smsFingerprints
            : data.smsFingerprint
              ? [data.smsFingerprint]
              : [],
          smsSources: Array.isArray(data.smsSources) ? data.smsSources : [],
          createdAt: Date.now(),
        }
        set((state) => ({ expenses: [entry, ...state.expenses] }))
        return entry
      },

      deleteExpense: (id) => {
        useFriendStore.getState().purgeTransactionsForExpense(id)
        set((state) => ({
          expenses: state.expenses.filter((e) => e.id !== id),
        }))
      },

      updateExpense: (id, data) => {
        set((state) => ({
          expenses: state.expenses.map((e) =>
            e.id === id
              ? {
                  ...e,
                  ...data,
                  category: isPeopleMoneyEntry(e)
                    ? PEOPLE_CATEGORY
                    : data.category ?? e.category,
                  amount: Number(data.amount ?? e.amount),
                }
              : e,
          ),
        }))
      },

      getByDate: (date) => get().expenses.filter((e) => e.date === date),

      getMonthlyTotals: (month) => getMonthlyTotals(get().expenses, month),

      getDailyTotals: (month) => getDailyTotals(get().expenses, month),

      getByMonth: (month) =>
        filterByMonth(filterMainMoneyEntries(get().expenses), month),

      clearAll: () => set({ expenses: [] }),

      importExpenses: (expenses) =>
        set({ expenses: expenses.map(normalizePeopleExpense) }),
    }),
    {
      name: 'expin-expenses',
      merge: (persistedState, currentState) => {
        const merged = { ...currentState, ...persistedState }
        return {
          ...merged,
          expenses: Array.isArray(merged.expenses)
            ? merged.expenses.map(normalizePeopleExpense)
            : [],
        }
      },
    },
  ),
)
