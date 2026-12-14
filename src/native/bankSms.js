import { Capacitor, registerPlugin } from '@capacitor/core'

export const isBankSmsAvailable = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export const BankSms = registerPlugin('BankSms')
