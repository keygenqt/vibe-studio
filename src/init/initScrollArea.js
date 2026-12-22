/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: Watches ScrollArea elements: overflow padding, scroll memory, follow mode, glide helpers.
 */

// scroll positions are a pure UI detail — module map, no re-renders
const positions = new Map()

// the watched areas: module map — the components subscribe, no re-renders
const watched = new Map()

// the bottom watchers: key → the listener set of `watchBottom`
const bottomWatchers = new Map()

// the overflow watchers: key → the listener set of `watchOverflow`
const overflowWatchers = new Map()

// the at-bottom flip: the anchoring toggles with it, the listeners
// learn the fresh value
const setAtBottom = (state, value) => {
  if (state.atBottom === value) return
  state.atBottom = value
  // the follow pin owns the position at the bottom: anchoring only
  // guards the free scroll against the content growth above
  if (state.follow) state.el.style.overflowAnchor = value ? 'none' : 'auto'
  const listeners = bottomWatchers.get(state.key)
  if (listeners) listeners.forEach(cb => cb(value))
}

// the overflow flip: no anchoring side effects, the listeners just
// learn the fresh value
const setOverflow = (state, value) => {
  if (state.overflow === value) return
  state.overflow = value
  const listeners = overflowWatchers.get(state.key)
  if (listeners) listeners.forEach(cb => cb(value))
}

// the flight guard: one switch point — blocks the pin and the scroll
// handling; cleared by the arrival, the user input or a new signal
const setFlight = (state, value) => {
  if (state.flying === value) return
  state.flying = value
}

// stops the running glide: the jump or the user input takes over
const stopGlide = state => {
  if (state.glideRaf) cancelAnimationFrame(state.glideRaf)
  state.glideRaf = 0
}

// forces the follow area with the key to its bottom and re-arms the
// follow — the smooth flag picks the flight or the instant jump
export function scrollToBottom(key, smooth = true) {
  // the pinned area keeps no position: the memory holds only the free scroll
  positions.delete(key)
  watched.forEach(state => {
    if (state.key !== key) return
    // the jump re-anchors at the bottom: the walk chain is stale,
    // the running glide fights the flight
    state.stepEl = null
    stopGlide(state)
    setAtBottom(state, true)
    if (smooth) {
      // the smooth flight: the flight state keeps the at-bottom flips
      // quiet on the way; the user input cancels the flight
      setFlight(state, true)
      state.pinnedAt = performance.now()
      state.el.scrollTo({ top: state.el.scrollHeight, behavior: 'smooth' })
    } else {
      setFlight(state, false)
      state.el.scrollTop = state.el.scrollHeight
      state.pinnedAt = performance.now()
    }
  })
}

// forces the follow area with the key to its top: the follow releases
// and the memory keeps the free-scroll position for the restore
export function scrollToTop(key, smooth = true) {
  watched.forEach(state => {
    if (state.key !== key) return
    state.stepEl = null
    stopGlide(state)
    setFlight(state, false)
    setAtBottom(state, false)
    if (smooth) {
      state.el.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      state.el.scrollTop = 0
    }
  })
}

// resolves `true` while the key's area sits at the bottom; the
// callback fires on the flips only
export function watchBottom(key, cb) {
  if (!bottomWatchers.has(key)) bottomWatchers.set(key, new Set())
  const listeners = bottomWatchers.get(key)
  listeners.add(cb)
  const state = [...watched.values()].find(watched => watched.key === key)
  if (state) cb(state.atBottom)
  return () => listeners.delete(cb)
}

// resolves `true` while the key's area overflows vertically; the
// callback fires on the flips only
export function watchOverflow(key, cb) {
  if (!overflowWatchers.has(key)) overflowWatchers.set(key, new Set())
  const listeners = overflowWatchers.get(key)
  listeners.add(cb)
  const state = [...watched.values()].find(watched => watched.key === key)
  if (state) cb(state.overflow)
  return () => listeners.delete(cb)
}

// glides the nearest scroller (`data-scroll-key`) so the element
// lands at its top with the offset; the release mimics a user scroll
export function glideTop(el, offset = 8) {
  const container = el?.closest('[data-scroll-key]')
  if (!el || !container) return
  const state = watched.get(container)
  if (!state) return
  // a fresh glide cancels the previous one: two loops fight
  stopGlide(state)
  if (state.follow && state.atBottom) {
    // the release: the machine must read the scroll as a user scroll
    state.inputAt = performance.now()
    setFlight(state, false)
    setAtBottom(state, false)
    // the 10px pre-jump leaves the tolerance zone at once: the slow
    // start of the glide must not re-arm the follow
    container.scrollTop -= 10
  }
  let frames = 60
  const step = () => {
    state.glideRaf = 0
    if (!el.isConnected || frames-- === 0) return
    // the target recomputes per frame: the lazy markdown upgrades
    // shift the content while the glide is running
    const delta = el.getBoundingClientRect().top - container.getBoundingClientRect().top - offset
    if (Math.abs(delta) <= 1) {
      container.scrollTop += delta
      return
    }
    container.scrollTop += delta * 0.25
    state.glideRaf = requestAnimationFrame(step)
  }
  state.glideRaf = requestAnimationFrame(step)
}

// walks the chat by bubbles: the step lands the neighbor of the last
// target — the chain ignores the landing drift of the lazy markdown
export function scrollStep(key, direction, offset = 8) {
  const state = [...watched.values()].find(item => item.key === key)
  if (!state) return
  const bubbles = [...state.el.querySelectorAll('[data-bubble]')]
  if (bubbles.length === 0) return
  const rect = state.el.getBoundingClientRect()
  // the chain base: the stored target while it lives in the DOM
  const base = state.stepEl && state.stepEl.isConnected ? bubbles.indexOf(state.stepEl) : -1
  if (direction === 'up') {
    // the first hidden head: the last bubble above the viewport — a
    // sliver with the hidden caption is not walked past
    const index =
      base > 0
        ? base - 1
        : bubbles.reduce(
            (acc, el, index) => (el.getBoundingClientRect().top < rect.top ? index : acc),
            -1
          )
    if (index < 0) {
      // above the first bubble the only content is the top itself
      state.stepEl = null
      stopGlide(state)
      state.el.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    state.stepEl = bubbles[index]
    glideTop(state.stepEl, offset)
    return
  }
  // the next unvisited bubble: after the first visible head; with no
  // head in the viewport — the first bubble below the bottom edge
  let index = base >= 0 ? base + 1 : -1
  if (index === -1) {
    const first = bubbles.findIndex(el => {
      const top = el.getBoundingClientRect().top
      return top >= rect.top && top < rect.bottom
    })
    index =
      first !== -1
        ? first + 1
        : bubbles.findIndex(el => el.getBoundingClientRect().top >= rect.bottom)
  }
  if (index < 0 || index >= bubbles.length) {
    // the walk end: the un-scrolled tail below is the bottom's job
    state.stepEl = null
    scrollToBottom(key)
    return
  }
  state.stepEl = bubbles[index]
  glideTop(state.stepEl, offset)
}

// watches every .ScrollArea in the document: toggles ScrollAreaPadded
// while content overflows vertically, keeps scrollTop by data-scroll-key,
// pins the follow areas to their bottom
export function initScrollArea() {
  const pending = new Map()
  let raf = 0

  const check = (el, state) => {
    const overflow = el.scrollHeight > el.clientHeight
    const padded = overflow && el.dataset.scrollStatic === undefined
    el.classList.toggle('ScrollAreaPadded', padded)
    setOverflow(state, overflow)
    if (state.follow) {
      // the saved offset waits for the real content: the loader has
      // nothing to restore against
      if (state.restore !== null) {
        if (el.dataset.scrollReady === undefined) return
        const offset = state.restore
        state.restore = null
        el.scrollTop = Math.max(el.scrollHeight - offset, 0)
        return
      }
      // the follow mode: at-bottom areas pin before the paint, the
      // flight retargets its animation to the growing bottom
      if (state.flying) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
        return
      }
      // the overflow is gone while the follow sits released: the bottom
      // is the only position left — re-arm ahead of the clamp event
      if (!overflow && !state.atBottom) {
        if (state.key !== undefined) positions.delete(state.key)
        state.pinnedAt = performance.now()
        setAtBottom(state, true)
      }
      if (state.atBottom) {
        const before = el.scrollTop
        el.scrollTop = el.scrollHeight
        // only a pin that moved the position backs the release gate:
        // no-op pins are not corrections
        if (el.scrollTop !== before) state.pinnedAt = performance.now()
      }
      return
    }
    if (state.key !== undefined && !state.touched) {
      el.scrollTop = positions.get(state.key) ?? 0
    }
  }

  const flush = () => {
    raf = 0
    pending.forEach((state, el) => check(el, state))
    pending.clear()
  }
  const queue = (el, state) => {
    if (!raf) raf = requestAnimationFrame(flush)
    pending.set(el, state)
  }

  const resize = new ResizeObserver(entries => {
    entries.forEach(entry => {
      const state = watched.get(entry.target)
      if (state) queue(entry.target, state)
    })
  })

  const watch = el => {
    if (watched.has(el)) return
    const state = {
      el,
      key: el.dataset.scrollKey,
      touched: false,
      follow: el.dataset.scrollFollow !== undefined,
      atBottom: true,
      overflow: false,
      restore: null,
      lastScrollTop: el.scrollTop,
      flying: false,
      inputAt: 0,
      pinnedAt: 0,
      stepEl: null,
      glideRaf: 0,
    }
    // the follow area restores its saved free-scroll offset; without
    // one it opens pinned to the bottom
    const saved = state.follow && state.key !== undefined ? positions.get(state.key) : undefined
    if (saved !== undefined) {
      state.restore = saved
      state.atBottom = false
    }
    if (state.follow) el.style.overflowAnchor = state.atBottom ? 'none' : 'auto'
    // the fresh area answers the registered bottom watchers at once
    const listeners = bottomWatchers.get(state.key)
    if (listeners) listeners.forEach(cb => cb(state.atBottom))
    // the overflow watchers too, the value is still the unmeasured default
    const overflowListeners = overflowWatchers.get(state.key)
    if (overflowListeners) overflowListeners.forEach(cb => cb(state.overflow))
    // the user input cancels the smooth flight and backs the follow
    // release: the position is theirs
    state.cancelFlight = () => {
      state.inputAt = performance.now()
      setFlight(state, false)
      // the user takes the position: the walk chain starts over
      state.stepEl = null
      stopGlide(state)
    }
    state.onScroll = () => {
      state.touched = true
      if (state.follow) {
        const previousTop = state.lastScrollTop
        state.lastScrollTop = el.scrollTop
        // a few px of clamp tolerance: a tiny shrink at the bottom is
        // not a user scroll — the follow must survive it
        const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 8
        // the flight: the intermediate positions change nothing, the
        // arrival clears it
        if (state.flying) {
          if (atBottom) setFlight(state, false)
          return
        }
        // the bottom offset is the memory of the free scroll: reaching
        // the bottom drops it and re-arms the follow — the upward move
        // inside the tolerance is leaving the bottom, not arriving
        if (atBottom && el.scrollTop >= previousTop) {
          if (state.key !== undefined) positions.delete(state.key)
          setAtBottom(state, true)
        } else {
          // the follow releases only on an upward move backed by input
          // newer than the last correction — a clamp phantom at a rebuild has none
          if (el.scrollTop < previousTop && state.inputAt > state.pinnedAt) {
            setAtBottom(state, false)
          }
          // the memory exists only under the released follow: the gap
          // of a pinned area is the content growth under the pin, not
          // a user scroll — its saved offset poisons the restore
          if (!state.atBottom) {
            if (state.key !== undefined) {
              positions.set(state.key, el.scrollHeight - el.scrollTop)
            }
          } else if (state.key !== undefined) {
            positions.delete(state.key)
          }
        }
      } else if (state.key !== undefined) {
        positions.set(state.key, el.scrollTop)
      }
    }
    el.addEventListener('scroll', state.onScroll, { passive: true })
    el.addEventListener('wheel', state.cancelFlight, { passive: true })
    el.addEventListener('pointerdown', state.cancelFlight, { passive: true })
    el.addEventListener('keydown', state.cancelFlight, { passive: true })
    resize.observe(el)
    watched.set(el, state)
    queue(el, state)
  }

  const forget = el => {
    const state = watched.get(el)
    if (!state) return
    stopGlide(state)
    el.removeEventListener('scroll', state.onScroll)
    el.removeEventListener('wheel', state.cancelFlight)
    el.removeEventListener('pointerdown', state.cancelFlight)
    el.removeEventListener('keydown', state.cancelFlight)
    resize.unobserve(el)
    pending.delete(el)
    watched.delete(el)
  }

  const find = node => {
    if (!(node instanceof Element)) return []
    return node.classList.contains('ScrollArea')
      ? [node, ...node.querySelectorAll('.ScrollArea')]
      : [...node.querySelectorAll('.ScrollArea')]
  }

  const mutation = new MutationObserver(muts => {
    muts.forEach(m => {
      m.addedNodes.forEach(node => find(node).forEach(watch))
      m.removedNodes.forEach(node => find(node).forEach(forget))
      const target = m.target instanceof Element ? m.target : m.target?.parentElement
      const el = target?.closest('.ScrollArea')
      const state = el && watched.get(el)
      if (state) queue(el, state)
    })
  })
  mutation.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-scroll-ready'],
  })
  find(document.body).forEach(watch)
}
