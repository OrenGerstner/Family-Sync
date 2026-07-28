import { useEffect, useId, useRef } from 'react'
import { useKeyboardContext } from '@/components/keyboard/KeyboardContext'

interface KioskTextFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  multiline?: boolean
  maxLength?: number
}

/** Text input used inside kiosk-mode forms. Renders read-only so the iPad's
 * native keyboard never appears; typing happens exclusively through the
 * in-app virtual keyboard (PRD section 8). Opens the keyboard automatically
 * on focus and keeps the shared keyboard context in sync with this field's
 * latest value/onChange while it's the active target. */
export function KioskTextField({ value, onChange, placeholder, className, multiline, maxLength }: KioskTextFieldProps) {
  const id = useId()
  const { activeField, focusField, show } = useKeyboardContext()
  const isActive = activeField?.id === id
  const elementRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null)

  useEffect(() => {
    if (isActive) {
      focusField({ id, value, onChange, multiline })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, value])

  function handleFocus() {
    focusField({ id, value, onChange, multiline })
    show()
  }

  const sharedProps = {
    value,
    readOnly: true,
    placeholder,
    onFocus: handleFocus,
    maxLength,
    className: `${className ?? ''} ${isActive ? 'ring-2 ring-sky-500' : ''} cursor-pointer`
  }

  if (multiline) {
    return <textarea ref={elementRef as React.RefObject<HTMLTextAreaElement>} {...sharedProps} rows={3} />
  }
  return <input ref={elementRef as React.RefObject<HTMLInputElement>} {...sharedProps} type="text" />
}
