import { create } from 'zustand'

// One short message at a time, e.g. "Added to bag" or "Removed. Undo".

export interface Toast {
  id: number
  message: string
  action?: { label: string; onClick: () => void }
}

interface ToastState {
  toast: Toast | null
  show: (message: string, action?: Toast['action'], durationMs?: number) => void
  dismiss: () => void
}

let timer: ReturnType<typeof setTimeout> | undefined
let nextId = 1

export const useToast = create<ToastState>((set) => ({
  toast: null,
  show: (message, action, durationMs = 4000) => {
    clearTimeout(timer)
    set({ toast: { id: nextId++, message, action } })
    timer = setTimeout(() => set({ toast: null }), durationMs)
  },
  dismiss: () => {
    clearTimeout(timer)
    set({ toast: null })
  },
}))
