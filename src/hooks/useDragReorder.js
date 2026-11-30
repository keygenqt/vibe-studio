/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks']
 * INFO: Drag reorder of a list: rows slide open a drop slot, one commit on the drop.
 */
import * as React from 'react'

import { usePointerMove } from './usePointerMove'
import { usePointerUp } from './usePointerUp'

// the drop slot: how many other rows the pointer has passed midwise
const slotFor = (data, y) => {
  let next = 0
  data.rects.forEach((rect, index) => {
    if (index !== data.start && y > rect.top + rect.height / 2) next += 1
  })
  return next
}

export function useDragReorder({ items, onCommit }) {
  // wraps the rendered rows: its direct children are the measured slots
  const containerRef = React.useRef(null)
  // the gesture: the slot rects, the start Y and index, the live target
  const gesture = React.useRef(null)
  const [dragging, setDragging] = React.useState(false)
  // the raw pointer delta of the dragged card and the live drop slot
  const [offset, setOffset] = React.useState(0)
  const [target, setTarget] = React.useState(null)
  // the committed order held until the fresh collection confirms it
  const [pendingIds, setPendingIds] = React.useState(null)

  const callbacks = React.useRef({ onCommit })
  callbacks.current = { onCommit }

  // the fresh collection confirms the pending order or kills it
  React.useEffect(() => {
    if (!pendingIds) return
    const ids = (items ?? []).map(item => item.id)
    const sameSet = ids.length === pendingIds.length && pendingIds.every(id => ids.includes(id))
    const sameOrder = sameSet && ids.every((id, index) => id === pendingIds[index])
    if (sameOrder || !sameSet) setPendingIds(null)
  }, [items, pendingIds])

  usePointerMove({
    target: window,
    enabled: dragging,
    onEvent: event => {
      const data = gesture.current
      if (!data) return
      setOffset(event.clientY - data.startY)
      data.target = slotFor(data, event.clientY)
      setTarget(data.target)
    },
  })

  usePointerUp({
    target: window,
    enabled: dragging,
    onEvent: () => {
      const data = gesture.current
      if (!data) return
      gesture.current = null
      setDragging(false)
      setTarget(null)
      // the final order: the dragged row pulled out and dropped at the slot
      const ids = [...data.ids]
      const [moved] = ids.splice(data.start, 1)
      ids.splice(data.target, 0, moved)
      // a drop at the same slot commits nothing
      if (ids.every((id, index) => id === data.ids[index])) return
      // the override holds until the fresh collection lands with the order
      setPendingIds(ids)
      Promise.resolve(callbacks.current.onCommit?.(ids)).catch(() => setPendingIds(null))
    },
  })

  // a cancelled gesture (system interruption) aborts without a commit
  React.useEffect(() => {
    if (!dragging) return
    const onCancel = () => {
      if (!gesture.current) return
      gesture.current = null
      setDragging(false)
      setTarget(null)
    }
    window.addEventListener('pointercancel', onCancel)
    return () => window.removeEventListener('pointercancel', onCancel)
  }, [dragging])

  // the display list: the pending order, then the copy
  const ordered = React.useMemo(() => {
    if (pendingIds) {
      const byId = new Map((items ?? []).map(item => [item.id, item]))
      return pendingIds.map(id => byId.get(id)).filter(Boolean)
    }
    return items ?? null
  }, [items, pendingIds])

  // the grip handler of the row at the given display position
  const handleProps = React.useCallback(
    index => ({
      onPointerDown: event => {
        if (event.button !== 0 || !containerRef.current) return
        event.preventDefault()
        const rows = (ordered ?? []).length
        const children = Array.from(containerRef.current.children)
        if (rows < 2 || children.length !== rows) return
        const data = {
          rects: children.map(el => el.getBoundingClientRect()),
          ids: (ordered ?? []).map(item => item.id),
          startY: event.clientY,
          start: index,
        }
        data.target = slotFor(data, event.clientY)
        gesture.current = data
        setDragging(true)
        setOffset(0)
        setTarget(data.target)
      },
    }),
    [ordered]
  )

  // the dragged card follows the cursor; the other rows slide one
  // slot toward the old slot, so the drop hole travels to the target
  const itemStyle = React.useCallback(
    index => {
      if (!dragging || !gesture.current || target === null) return undefined
      const data = gesture.current
      if (index === data.start) {
        return { position: 'relative', zIndex: 1, transform: `translateY(${offset}px)` }
      }
      const p = index < data.start ? index : index - 1
      const final = p < target ? p : p + 1
      const shift = data.rects[final].top - data.rects[index].top
      return {
        position: 'relative',
        transition: 'transform 150ms ease',
        transform: `translateY(${shift}px)`,
      }
    },
    [dragging, target, offset]
  )

  return { containerRef, ordered, dragging, handleProps, itemStyle }
}
