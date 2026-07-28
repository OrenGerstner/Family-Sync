import type { ReactNode } from 'react'
import { KeyboardContextProvider, useKeyboardContext } from '@/components/keyboard/KeyboardContext'
import { VirtualKeyboard } from '@/components/keyboard/VirtualKeyboard'
import { KEYBOARD_HEIGHT } from '@/components/keyboard/constants'

export function KeyboardProvider({ children }: { children: ReactNode }) {
  return (
    <KeyboardContextProvider>
      <KeyboardAwareViewport>{children}</KeyboardAwareViewport>
      <VirtualKeyboard />
    </KeyboardContextProvider>
  )
}

/**
 * Shrinks the kiosk viewport to the space above the on-screen keyboard
 * (rather than letting the keyboard float over fixed-at-bottom UI, like an
 * inline "add" row at the end of a list) so the active field is never
 * permanently covered, per PRD section 8. KioskShell's root uses h-full
 * instead of h-screen specifically so this wrapper controls the real
 * height.
 */
function KeyboardAwareViewport({ children }: { children: ReactNode }) {
  const { isVisible } = useKeyboardContext()
  return (
    <div style={{ height: isVisible ? `calc(100vh - ${KEYBOARD_HEIGHT}px)` : '100vh' }} className="overflow-hidden">
      {children}
    </div>
  )
}

/** Manual "⌨️ Show Keyboard" control required by PRD section 8, for
 * screens where the user wants to reopen the keyboard without refocusing a
 * field (e.g. after tapping Hide Keyboard). */
export function ShowKeyboardButton({ className }: { className?: string }) {
  const { isVisible, show, hide } = useKeyboardContext()
  return (
    <button
      type="button"
      onClick={() => (isVisible ? hide() : show())}
      className={className ?? 'rounded-md bg-kiosk-surfaceAlt px-2 py-1 text-kiosk-xs'}
    >
      {isVisible ? '⌨️ Hide Keyboard' : '⌨️ Show Keyboard'}
    </button>
  )
}
