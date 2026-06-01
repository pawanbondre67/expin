import { useMemo, useRef, useState } from 'react'
import { Contact, FileUp, Loader2, ShieldAlert } from 'lucide-react'
import toast from 'react-hot-toast'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useFriendStore } from '@/store/friendStore'
import {
  avatarFromName,
  getContactPickerStatus,
  isAndroid,
  isChromeOnAndroid,
  pickContactsFromDevice,
  readContactsFromVCardFile,
} from '@/utils/contacts'
import { cn } from '@/lib/utils'

export function ImportContactsModal({ open, onClose }) {
  const addFriendsFromContacts = useFriendStore((s) => s.addFriendsFromContacts)
  const fileRef = useRef(null)
  const [contacts, setContacts] = useState([])
  const [selected, setSelected] = useState(new Set())
  const [loading, setLoading] = useState(false)

  const pickerStatus = useMemo(() => getContactPickerStatus(), [open])

  const reset = () => {
    setContacts([])
    setSelected(new Set())
    setLoading(false)
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const loadContacts = (list) => {
    const withAvatars = list.map((c) => ({
      ...c,
      avatar: avatarFromName(c.name),
    }))
    setContacts(withAvatars)
    setSelected(new Set(withAvatars.map((_, i) => i)))
  }

  const handlePickDevice = async () => {
    if (!pickerStatus.canPick) {
      toast.error(pickerStatus.hint, { duration: 5000 })
      return
    }

    setLoading(true)
    try {
      const picked = await pickContactsFromDevice()
      if (!picked.length) {
        toast('No contacts selected')
        return
      }
      loadContacts(picked)
    } catch (err) {
      if (err.message === 'INSECURE_CONTEXT') {
        toast.error('Use HTTPS — run npm run dev:https on your PC', {
          duration: 5000,
        })
      } else if (err.message === 'CONTACT_PICKER_UNSUPPORTED') {
        toast.error(pickerStatus.hint, { duration: 5000 })
      } else {
        toast.error('Could not open contacts')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleVCard = async (file) => {
    if (!file) return
    setLoading(true)
    try {
      const parsed = await readContactsFromVCardFile(file)
      if (!parsed.length) {
        toast.error('No contacts found in file')
        return
      }
      loadContacts(parsed)
      toast.success(`Found ${parsed.length} contact(s)`)
    } catch {
      toast.error('Invalid contact file')
    } finally {
      setLoading(false)
    }
  }

  const toggle = (index) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  const toggleAll = () => {
    if (selected.size === contacts.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(contacts.map((_, i) => i)))
    }
  }

  const handleImport = () => {
    const toAdd = contacts.filter((_, i) => selected.has(i))
    if (!toAdd.length) {
      toast.error('Select at least one contact')
      return
    }
    const { added, skipped } = addFriendsFromContacts(toAdd)
    toast.success(`Added ${added} person(s)${skipped ? `, ${skipped} skipped` : ''}`)
    handleClose()
  }

  const showPickButton =
    pickerStatus.canPick ||
    pickerStatus.reason === 'insecure' ||
    (isAndroid() && isChromeOnAndroid())

  return (
    <Dialog open={open} onClose={handleClose} title="Import from contacts">
      {contacts.length === 0 ? (
        <div className="space-y-4">
          {!pickerStatus.canPick && (
            <div
              className={cn(
                'flex gap-3 rounded-xl p-3 text-xs leading-relaxed',
                pickerStatus.reason === 'insecure'
                  ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-100'
                  : 'bg-amber-50 text-amber-950 dark:bg-amber-950/50 dark:text-amber-100',
              )}
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  {pickerStatus.reason === 'insecure'
                    ? 'HTTPS required for contact picker'
                    : 'Direct picker unavailable'}
                </p>
                <p className="mt-1 opacity-90">{pickerStatus.hint}</p>
                {pickerStatus.reason === 'insecure' && (
                  <p className="mt-2 font-mono text-[11px]">
                    PC: npm run dev:https
                    <br />
                    Phone: https://YOUR-PC-IP:5173
                  </p>
                )}
              </div>
            </div>
          )}

          {showPickButton && (
            <Button
              type="button"
              className="w-full touch-target"
              size="lg"
              onClick={handlePickDevice}
              disabled={loading}
              variant={pickerStatus.canPick ? 'default' : 'outline'}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Contact className="h-5 w-5" />
              )}
              Pick from device
            </Button>
          )}

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">or</p>

          <input
            ref={fileRef}
            type="file"
            accept=".vcf,text/vcard,text/x-vcard,*/*"
            className="hidden"
            onChange={(e) => {
              handleVCard(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full touch-target"
            size="lg"
            onClick={() => fileRef.current?.click()}
            disabled={loading}
          >
            <FileUp className="h-5 w-5" /> Import .vcf file
          </Button>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            No HTTPS? In Contacts app → Manage → Export → save .vcf, then import
            above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              className="text-sm font-medium text-accent"
              onClick={toggleAll}
            >
              {selected.size === contacts.length ? 'Deselect all' : 'Select all'}
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {selected.size} of {contacts.length}
            </span>
          </div>
          <ul className="max-h-[50vh] space-y-2 overflow-y-auto">
            {contacts.map((c, i) => (
              <li key={`${c.name}-${c.phone}-${i}`}>
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors',
                    selected.has(i)
                      ? 'border-accent bg-accent/10'
                      : 'border-slate-200 bg-transparent dark:border-slate-700',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                      selected.has(i)
                        ? 'bg-accent text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
                    )}
                  >
                    {c.avatar}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900 dark:text-white">{c.name}</p>
                    {c.phone && (
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{c.phone}</p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            className="w-full touch-target"
            size="lg"
            onClick={handleImport}
          >
            Add {selected.size} person{selected.size !== 1 ? 's' : ''}
          </Button>
          <Button type="button" variant="ghost" className="w-full" onClick={reset}>
            Choose different contacts
          </Button>
        </div>
      )}
    </Dialog>
  )
}
