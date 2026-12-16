import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import {
  DEFAULT_SMS_AI_MODEL,
  FALLBACK_CLOUDFLARE_ACCOUNT_ID,
  FALLBACK_CLOUDFLARE_AI_TOKEN,
} from '@/services/ai/cloudflareSms'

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
      smsAiEnabled: false,
      smsAiConsentAt: null,
      smsAiAccountId: FALLBACK_CLOUDFLARE_ACCOUNT_ID,
      smsAiToken: FALLBACK_CLOUDFLARE_AI_TOKEN,
      smsAiModel: DEFAULT_SMS_AI_MODEL,
      smsAiAutoAddThreshold: 0.9,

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

      setSmsAiEnabled: (smsAiEnabled) => set({ smsAiEnabled }),
      setSmsAiConsentAt: (smsAiConsentAt) => set({ smsAiConsentAt }),
      setSmsAiAccountId: (smsAiAccountId) =>
        set({ smsAiAccountId: smsAiAccountId.trim() }),
      setSmsAiToken: (smsAiToken) => set({ smsAiToken: smsAiToken.trim() }),
      setSmsAiModel: (smsAiModel) => set({ smsAiModel }),
      setSmsAiAutoAddThreshold: (smsAiAutoAddThreshold) =>
        set({ smsAiAutoAddThreshold }),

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
        const rest = { ...state }
        delete rest.isUnlocked
        return rest
      },
    },
  ),
)
