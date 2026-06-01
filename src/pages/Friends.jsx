import { useState } from 'react'
import { UserPlus, Users, Contact } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { FriendCard } from '@/components/friends/FriendCard'
import { GroupSplitModal } from '@/components/friends/GroupSplitModal'
import { ImportContactsModal } from '@/components/friends/ImportContactsModal'
import { useFriends } from '@/hooks/useFriends'
import { useFriendStore } from '@/store/friendStore'

export function Friends() {
  const { balances } = useFriends()
  const addFriend = useFriendStore((s) => s.addFriend)
  const [open, setOpen] = useState(false)
  const [contactsOpen, setContactsOpen] = useState(false)
  const [splitOpen, setSplitOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [avatar, setAvatar] = useState('😊')

  const handleAdd = (e) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Enter a name')
      return
    }
    const friend = addFriend({ name, avatar, phone })
    if (!friend) {
      toast.error('Person with this number already exists')
      return
    }
    toast.success(`${name} added`)
    setName('')
    setPhone('')
    setAvatar('😊')
    setOpen(false)
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => setOpen(true)} className="touch-target">
          <UserPlus className="h-4 w-4" /> Add
        </Button>
        <Button
          variant="outline"
          onClick={() => setContactsOpen(true)}
          className="touch-target"
        >
          <Contact className="h-4 w-4" /> Contacts
        </Button>
      </div>
      <Button
        variant="outline"
        className="w-full touch-target"
        onClick={() => setSplitOpen(true)}
      >
        <Users className="h-4 w-4" /> Split group bill
      </Button>

      {balances.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 py-16 text-center dark:border-slate-700">
          <p className="text-slate-500 dark:text-slate-400">
            No people yet. Add manually or import from your phone contacts.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {balances.map(({ friend, balance }) => (
            <FriendCard key={friend.id} friend={friend} balance={balance} />
          ))}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title="Add person">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rahul"
              required
            />
          </div>
          <div>
            <Label>Phone (optional)</Label>
            <Input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
          <div>
            <Label>Avatar (emoji)</Label>
            <Input
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              maxLength={2}
            />
          </div>
          <Button type="submit" className="w-full touch-target" size="lg">
            Add person
          </Button>
        </form>
      </Dialog>

      <ImportContactsModal
        open={contactsOpen}
        onClose={() => setContactsOpen(false)}
      />

      <GroupSplitModal open={splitOpen} onClose={() => setSplitOpen(false)} />
    </div>
  )
}
