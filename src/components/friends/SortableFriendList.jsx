import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { FriendCard } from '@/components/friends/FriendCard'
import { cn } from '@/lib/utils'

function SortableFriendItem({ friend, balance, onOpen, suppressClickRef }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: friend.id })

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn('list-none rounded-2xl', isDragging && 'opacity-40')}
    >
      <FriendCard
        friend={friend}
        balance={balance}
        sortable
        dragHandleRef={setActivatorNodeRef}
        dragAttributes={attributes}
        dragListeners={listeners}
        onOpen={() => {
          if (suppressClickRef.current) return
          onOpen()
        }}
      />
    </li>
  )
}

export function SortableFriendList({ items, onReorder }) {
  const navigate = useNavigate()
  const [activeId, setActiveId] = useState(null)
  const suppressClickRef = useRef(false)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const ids = items.map(({ friend }) => friend.id)
  const activeItem = items.find(({ friend }) => friend.id === activeId)

  const releaseDrag = () => {
    setActiveId(null)
    window.setTimeout(() => {
      suppressClickRef.current = false
    }, 100)
  }

  const handleDragEnd = ({ active, over }) => {
    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex((i) => i.friend.id === active.id)
      const newIndex = items.findIndex((i) => i.friend.id === over.id)
      if (oldIndex !== -1 && newIndex !== -1) {
        onReorder(oldIndex, newIndex)
      }
    }
    releaseDrag()
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragStart={({ active }) => {
        suppressClickRef.current = true
        setActiveId(active.id)
      }}
      onDragEnd={handleDragEnd}
      onDragCancel={releaseDrag}
    >
      <p className="mb-3 text-center text-xs text-slate-500 dark:text-slate-400">
        Drag the amount to reorder · tap the name to open
      </p>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2" aria-label="People list">
          {items.map(({ friend, balance }) => (
            <SortableFriendItem
              key={friend.id}
              friend={friend}
              balance={balance}
              suppressClickRef={suppressClickRef}
              onOpen={() => navigate(`/friends/${friend.id}`)}
            />
          ))}
        </ul>
      </SortableContext>

      <DragOverlay
        adjustScale={false}
        dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1)' }}
      >
        {activeItem ? (
          <FriendCard
            friend={activeItem.friend}
            balance={activeItem.balance}
            isDragging
            sortable
            className="scale-[1.02] shadow-xl"
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
