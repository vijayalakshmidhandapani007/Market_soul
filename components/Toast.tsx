'use client'

import { useState, useEffect, useCallback } from 'react'

interface ToastMessage {
  id: number
  text: string
  color?: string
}

let toastId = 0
let addToastFn: ((text: string, color?: string) => void) | null = null

export function showToast(text: string, color = '#f59e0b') {
  addToastFn?.(text, color)
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast = useCallback((text: string, color = '#f59e0b') => {
    const id = ++toastId
    setToasts((prev) => [...prev, { id, text, color }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000)
  }, [])

  useEffect(() => {
    addToastFn = addToast
    return () => { addToastFn = null }
  }, [addToast])

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 200, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-fadeIn"
          style={{
            background: '#111114', border: `1px solid ${t.color}`, padding: 16,
            fontFamily: 'var(--font-mono)', fontSize: 12, color: t.color,
            borderRadius: 4, maxWidth: 360,
          }}
        >
          {t.text}
        </div>
      ))}
    </div>
  )
}
