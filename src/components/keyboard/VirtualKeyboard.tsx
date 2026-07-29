import { useState } from 'react'
import { useKeyboardContext } from '@/components/keyboard/KeyboardContext'
import { KEYBOARD_HEIGHT } from '@/components/keyboard/constants'

const LETTER_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm']
]

const SYMBOL_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
  ['.', ',', '?', '!', "'"]
]

export function VirtualKeyboard() {
  const { activeField, isVisible, hide } = useKeyboardContext()
  const [mode, setMode] = useState<'letters' | 'symbols'>('letters')
  const [shift, setShift] = useState(false)

  if (!isVisible) return null

  function typeChar(char: string) {
    if (!activeField) return
    const next = shift && mode === 'letters' ? char.toUpperCase() : char
    activeField.onChange(activeField.value + next)
    if (shift) setShift(false)
  }

  function backspace() {
    if (!activeField) return
    activeField.onChange(activeField.value.slice(0, -1))
  }

  function space() {
    if (!activeField) return
    activeField.onChange(activeField.value + ' ')
  }

  function clear() {
    if (!activeField) return
    activeField.onChange('')
  }

  const rows = mode === 'letters' ? LETTER_ROWS : SYMBOL_ROWS

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex flex-col border-t border-kiosk-border bg-kiosk-surface px-2 py-2 shadow-2xl"
      style={{ height: KEYBOARD_HEIGHT }}
    >
      <div className="mb-1 flex shrink-0 items-center justify-between px-1">
        <span className="text-kiosk-xs text-kiosk-textMuted">
          {activeField ? 'Typing…' : 'No field selected'}
        </span>
        <div className="flex gap-2">
          <button onClick={clear} className="rounded bg-kiosk-surfaceAlt px-2 py-1 text-kiosk-xs">
            Clear
          </button>
          <button onClick={hide} className="rounded bg-kiosk-surfaceAlt px-2 py-1 text-kiosk-xs">
            ⌨️ Hide Keyboard
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-1 justify-center gap-1.5">
            {row.map((key) => (
              <button
                key={key}
                onClick={() => typeChar(key)}
                className="h-full flex-1 max-w-[4.5rem] rounded-md bg-kiosk-surfaceAlt text-xl font-medium active:bg-kiosk-border"
              >
                {shift && mode === 'letters' ? key.toUpperCase() : key}
              </button>
            ))}
            {mode === 'letters' && i === 2 && (
              <button
                onClick={() => setShift((v) => !v)}
                className={`h-full flex-1 max-w-[6rem] rounded-md text-xl font-medium ${shift ? 'bg-sky-600' : 'bg-kiosk-surfaceAlt'}`}
              >
                ⇧
              </button>
            )}
            {mode === 'letters' && i === 2 && (
              <button onClick={backspace} className="h-full flex-1 max-w-[6rem] rounded-md bg-kiosk-surfaceAlt text-xl font-medium">
                ⌫
              </button>
            )}
            {mode === 'symbols' && i === 2 && (
              <button onClick={backspace} className="h-full flex-1 max-w-[6rem] rounded-md bg-kiosk-surfaceAlt text-xl font-medium">
                ⌫
              </button>
            )}
          </div>
        ))}

        <div className="flex flex-1 justify-center gap-1.5">
          <button
            onClick={() => setMode(mode === 'letters' ? 'symbols' : 'letters')}
            className="h-full w-24 rounded-md bg-kiosk-surfaceAlt text-base font-medium"
          >
            {mode === 'letters' ? '123' : 'ABC'}
          </button>
          <button onClick={space} className="h-full flex-1 rounded-md bg-kiosk-surfaceAlt text-lg font-medium">
            Space
          </button>
          <button onClick={hide} className="h-full w-28 rounded-md bg-sky-600 text-lg font-semibold">
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
