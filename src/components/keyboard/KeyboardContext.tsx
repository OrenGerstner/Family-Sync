import { createContext, useContext, useRef, useState, type ReactNode } from 'react'

export interface ActiveKeyboardField {
  id: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
}

interface KeyboardContextValue {
  activeField: ActiveKeyboardField | null
  isVisible: boolean
  focusField: (field: ActiveKeyboardField) => void
  blurField: (id: string) => void
  show: () => void
  hide: () => void
}

const KeyboardContext = createContext<KeyboardContextValue | null>(null)

export function KeyboardContextProvider({ children }: { children: ReactNode }) {
  const [activeField, setActiveField] = useState<ActiveKeyboardField | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const activeFieldRef = useRef<ActiveKeyboardField | null>(null)

  function focusField(field: ActiveKeyboardField) {
    activeFieldRef.current = field
    setActiveField(field)
    setIsVisible(true)
  }

  function blurField(id: string) {
    if (activeFieldRef.current?.id === id) {
      // Keep the keyboard open but let a subsequent focusField swap the
      // target; only fully close on explicit hide()/Done so tapping the
      // keyboard itself doesn't dismiss it.
    }
  }

  function show() {
    setIsVisible(true)
  }

  function hide() {
    setIsVisible(false)
  }

  return (
    <KeyboardContext.Provider value={{ activeField, isVisible, focusField, blurField, show, hide }}>
      {children}
    </KeyboardContext.Provider>
  )
}

export function useKeyboardContext() {
  const ctx = useContext(KeyboardContext)
  if (!ctx) throw new Error('useKeyboardContext must be used within KeyboardContextProvider')
  return ctx
}
