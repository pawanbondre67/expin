import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'

export const useSettingsStore = create(
  persist(
    (set, get) => ({
      currency: '₹',
      userName: 'You',
      monthlyBudget: 0,
      theme: 'light',
      pinHash: '',
      pinEnabled: false,
      isUnlocked: true,
      customCategories: [],
      savingsGoalTarget: 0,
      receiptApiKey: '',
      upiId: '',
      budgetAlertDismissedMonth: '',
      googleAccountEmail: '',
      lastDriveBackupAt: null,
      driveSyncFileId: null,
      lastSeenAppVersion: '',

      setCurrency: (currency) => set({ currency }),
      setUserName: (userName) => set({ userName }),
      setUpiId: (upiId) => set({ upiId: upiId.trim() }),
      setMonthlyBudget: (monthlyBudget) => set({ monthlyBudget }),
      setTheme: (theme) => set({ theme }),
      setPinHash: (pinHash) => set({ pinHash, pinEnabled: !!pinHash }),
      setPinEnabled: (pinEnabled) => set({ pinEnabled }),
      setUnlocked: (isUnlocked) => set({ isUnlocked }),
      setSavingsGoalTarget: (savingsGoalTarget) => set({ savingsGoalTarget }),
      setReceiptApiKey: (receiptApiKey) => set({ receiptApiKey }),
      dismissBudgetAlert: (month) => set({ budgetAlertDismissedMonth: month }),
      setGoogleAccountEmail: (googleAccountEmail) => set({ googleAccountEmail }),
      setLastDriveBackup: (at) => set({ lastDriveBackupAt: at }),
      setDriveSyncFileId: (driveSyncFileId) => set({ driveSyncFileId }),
      clearGoogleDriveMeta: () =>
        set({ googleAccountEmail: '', lastDriveBackupAt: null, driveSyncFileId: null }),
      setLastSeenAppVersion: (lastSeenAppVersion) => set({ lastSeenAppVersion }),

      addCustomCategory: (name, emoji) => {
        const trimmed = name.trim()
        if (!trimmed) return
        const exists = get().customCategories.some(
          (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
        )
        if (exists) return
        set((s) => ({
          customCategories: [
            ...s.customCategories,
            { id: uuid(), name: trimmed, emoji: emoji || '🏷️' },
          ],
        }))
      },

      removeCustomCategory: (id) =>
        set((s) => ({
          customCategories: s.customCategories.filter((c) => c.id !== id),
        })),

      updateCustomCategory: (id, data) =>
        set((s) => ({
          customCategories: s.customCategories.map((c) =>
            c.id === id ? { ...c, ...data, name: data.name?.trim() ?? c.name } : c,
          ),
        })),
    }),
    {
      name: 'expin-settings',
      partialize: (state) => {
        const { isUnlocked, ...rest } = state
        return rest
      },
    },
  ),
)
