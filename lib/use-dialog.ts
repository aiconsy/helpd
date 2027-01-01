'use client'

import { useCallback, useEffect, useId, useRef } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ')

/**
 * Keyboard behaviour for a modal panel: focus moves in when it opens, Tab and
 * Shift+Tab stay inside it, Escape closes it, and focus returns to the control
 * that opened it. The dialogs previously had none of this, so keyboard and
 * screen-reader users could tab into the dimmed page behind the panel and there
 * was no way to dismiss it without a mouse.
 *
 * The panel is found by id rather than a ref so the hook can be used from a
 * plain JSX attribute list: spread `role`, `aria-modal`, `tabIndex`, `id` and
 * `onKeyDown` as returned in `panelProps`, and point `aria-labelledby` at your
 * own heading id.
 */
export function useDialogA11y(open: boolean, onClose: () => void) {
  const panelId = useId()
  const previouslyFocused = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    previouslyFocused.current = document.activeElement as HTMLElement | null
    const panel = document.getElementById(panelId)
    if (!panel) return
    const first = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
    ;(first ?? panel).focus()

    return () => {
      previouslyFocused.current?.focus()
    }
  }, [open, panelId])

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const panel = event.currentTarget
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((element) => element.offsetParent !== null)
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    },
    [onClose]
  )

  return {
    panelProps: {
      id: panelId,
      role: 'dialog' as const,
      'aria-modal': true as const,
      tabIndex: -1,
      onKeyDown
    }
  }
}
