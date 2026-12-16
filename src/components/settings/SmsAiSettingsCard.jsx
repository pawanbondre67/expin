import { useState } from 'react'
import toast from 'react-hot-toast'
import { Capacitor } from '@capacitor/core'
import { ExternalLink, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Select } from '@/components/ui/input'
import { useSettingsStore } from '@/store/settingsStore'
import { useConfirm } from '@/context/ConfirmContext'
import {
  SMS_AI_MODELS,
  analyzeSmsWithAi,
  toFriendlySmsAiError,
} from '@/services/ai/cloudflareSms'
import {
  isValidCloudflareAccountId,
  normalizeAiResult,
  redactSmsForAi,
} from '@/utils/smsRedact'
import { todayISO } from '@/utils/formatters'
import { smsAiCategories } from '@/utils/bankSmsAi'

const SAMPLE_SMS =
  'HDFC Bank: Rs.450.00 debited from a/c XX1234 on 12-12-26 to SWIGGY. Avl Bal Rs 12,345.67. Ref 123456789012'

/**
 * Read-only counterpart shown on the hosted site. Settings saved in a browser
 * would not reach the APK (separate origin, separate storage), and the browser
 * cannot call Workers AI anyway, so there is nothing here to edit.
 */
function BrowserSmsAiNotice() {
  const [showPreview, setShowPreview] = useState(false)

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-accent" />
            AI bank alert parsing
          </CardTitle>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Reads the bank alerts that reach your phone. Set up in the Android app.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          Android only
        </span>
      </CardHeader>

      <div className="space-y-3">
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Bank alerts always go to Money. AI never creates People ledger entries.
            OTP messages are dropped on-device and never sent.
          </p>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300">
          AI analysis reads messages from your SMS inbox on the Android device, so it
          runs in the app rather than in this browser. Open the Expin app on your
          phone → <strong>Settings → AI bank alert parsing</strong> to enable it and
          set the model, token and confidence threshold.
        </p>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => setShowPreview((value) => !value)}
        >
          {showPreview ? 'Hide preview' : 'Preview redaction'}
        </Button>

        {showPreview && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                Sample alert
              </p>
              <p className="mt-1 break-words text-slate-600 dark:text-slate-300">
                {SAMPLE_SMS}
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                What would be sent after redaction
              </p>
              <p className="mt-1 break-words text-slate-600 dark:text-slate-300">
                {redactSmsForAi(SAMPLE_SMS) || 'Dropped (OTP)'}
              </p>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

/**
 * Platform switch only, so neither branch calls hooks conditionally. AI parsing
 * reads the phone's SMS inbox, so the hosted browser build has nothing to
 * configure; `npm run dev` keeps the real card so the model can be tried through
 * the Vite proxy.
 */
export function SmsAiSettingsCard() {
  if (!Capacitor.isNativePlatform() && !import.meta.env.DEV) {
    return <BrowserSmsAiNotice />
  }
  return <SmsAiSettingsCardNative />
}

function SmsAiSettingsCardNative() {
  const settings = useSettingsStore()
  const confirm = useConfirm()
  const [testing, setTesting] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  const configured = Boolean(settings.smsAiToken.trim())

  const handleToggle = async () => {
    if (settings.smsAiEnabled) {
      settings.setSmsAiEnabled(false)
      toast.success('AI bank alert parsing paused')
      return
    }

    const ok = await confirm({
      title: 'Send redacted alerts to Cloudflare?',
      message:
        'Every bank alert your phone captures is redacted on this device, then sent to Cloudflare Workers AI for analysis. OTP messages are never sent. Account digits, references, balances and phone numbers are masked. Cloudflare processes the text under your account. You can turn this off at any time.',
      confirmLabel: 'Enable AI',
      cancelLabel: 'Cancel',
    })
    if (!ok) return

    settings.setSmsAiEnabled(true)
    settings.setSmsAiConsentAt(new Date().toISOString())
    toast.success('AI bank alert parsing enabled')
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      const current = useSettingsStore.getState()
      const categories = smsAiCategories(current)
      const raw = await analyzeSmsWithAi(
        {
          text: redactSmsForAi(SAMPLE_SMS),
          item: { sender: 'HDFCBK', date: todayISO() },
          categories,
        },
        current,
      )
      const ai = normalizeAiResult(raw, { date: todayISO() }, categories)
      if (ai?.isTransaction && ai.amount) {
        toast.success(
          `AI read: ${ai.type} · ${settings.currency}${ai.amount} · ${ai.category}`,
          { duration: 4000 },
        )
      } else if (ai) {
        toast('AI did not see a completed transaction in the sample.', {
          icon: '🤔',
        })
      } else {
        toast.error('AI returned an unexpected response')
      }
    } catch (error) {
      toast.error(toFriendlySmsAiError(error), { duration: 6000 })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-accent" />
            AI bank alert parsing
          </CardTitle>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Optional Cloudflare Workers AI reading of the bank alerts that reach
            your phone.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          Optional
        </span>
      </CardHeader>

      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Bank alerts always go to Money. AI never creates People ledger entries.
            OTP messages are dropped on-device and never sent.
          </p>
        </div>

        <Button
          className="w-full"
          variant={settings.smsAiEnabled ? 'outline' : 'default'}
          onClick={handleToggle}
        >
          {settings.smsAiEnabled ? 'Pause AI parsing' : 'Enable AI parsing'}
        </Button>

        {settings.smsAiEnabled && (
          <>
            {!configured && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                Add a Workers AI API token before alerts can be analyzed.
              </p>
            )}

            {!Capacitor.isNativePlatform() && (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                Development build: Test goes through the local Vite proxy, so keep{' '}
                <code className="font-mono">npm run dev</code> running. The installed
                Android app calls Cloudflare directly and is the only place real
                alerts are analyzed.
              </p>
            )}

            <div>
              <Label>Cloudflare account ID</Label>
              <Input
                value={settings.smsAiAccountId}
                onChange={(event) =>
                  settings.setSmsAiAccountId(event.target.value)
                }
                placeholder="023e105f4ecef8ad9ca31a8372d0c353"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
              />
              {!isValidCloudflareAccountId(settings.smsAiAccountId) ? (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  That is not a 32-character account ID, so the built-in account is
                  used instead.
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Pre-filled for this build. Change it to use another Cloudflare
                  account.
                </p>
              )}
            </div>
            <div>
              <Label>Workers AI API token</Label>
              <Input
                type="password"
                value={settings.smsAiToken}
                onChange={(event) =>
                  settings.setSmsAiToken(event.target.value)
                }
                placeholder="Token with Workers AI permission"
                autoComplete="off"
                spellCheck={false}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Stored on this device only and excluded from exports. Use a token
                scoped to Workers AI.
              </p>
            </div>

            <div>
              <Label>Model</Label>
              <Select
                value={settings.smsAiModel}
                onChange={(event) => settings.setSmsAiModel(event.target.value)}
              >
                {SMS_AI_MODELS.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label}
                  </option>
                ))}
              </Select>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                The free Workers plan includes 10,000 neurons/day — roughly 2,400
                alerts with Llama 3.1 8B (about 4 neurons each).
              </p>
            </div>

            <div>
              <Label>Auto-add threshold</Label>
              <Input
                type="number"
                inputMode="decimal"
                min="0.5"
                max="1"
                step="0.05"
                value={settings.smsAiAutoAddThreshold}
                onChange={(event) =>
                  settings.setSmsAiAutoAddThreshold(Number(event.target.value))
                }
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                At 0.9, only very confident parses are added automatically. Lower
                values automate more but may mis-file transactions.
              </p>
            </div>

            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              AI reads every captured alert first, so categories and merchants come
              from the model rather than a pattern list. The built-in parser is only
              a fallback for when AI is off or a request fails.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={() => setShowPreview((value) => !value)}
              >
                {showPreview ? 'Hide preview' : 'Preview redaction'}
              </Button>
              <Button
                variant="outline"
                onClick={handleTest}
                disabled={testing || !configured}
              >
                {testing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Test
              </Button>
            </div>

            {showPreview && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-200">
                    Sample alert
                  </p>
                  <p className="mt-1 break-words text-slate-600 dark:text-slate-300">
                    {SAMPLE_SMS}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-200">
                    Sent after redaction
                  </p>
                  <p className="mt-1 break-words text-slate-600 dark:text-slate-300">
                    {redactSmsForAi(SAMPLE_SMS) || 'Dropped (OTP)'}
                  </p>
                </div>
              </div>
            )}

            <a
              href="https://dash.cloudflare.com/?to=/:account/ai/workers-ai"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent"
            >
              Open Cloudflare Workers AI
              <ExternalLink className="h-3 w-3" />
            </a>
          </>
        )}
      </div>
    </Card>
  )
}
