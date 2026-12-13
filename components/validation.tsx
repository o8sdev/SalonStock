'use client'
import { useEffect } from 'react'

export function ValidationMessages() {
  useEffect(() => {
    function localize(event: Event) {
      const f = event.target
      if (!(
        f instanceof HTMLInputElement ||
        f instanceof HTMLTextAreaElement ||
        f instanceof HTMLSelectElement
      ))
        return
      f.setCustomValidity('')
      const v = f.validity
      if (event.type === 'invalid')
        f.setCustomValidity(
          v.valueMissing
            ? 'Bu sahəni doldurun.'
            : v.typeMismatch && f.type === 'email'
              ? 'Düzgün e-poçt ünvanı daxil edin.'
              : v.tooShort
                ? 'Daha uzun dəyər daxil edin.'
                : f.title || 'Daxil etdiyiniz məlumatı yoxlayın.',
        )
    }
    const events = ['invalid', 'input', 'change']
    for (const name of events) document.addEventListener(name, localize, true)
    return () => {
      for (const name of events) document.removeEventListener(name, localize, true)
    }
  }, [])
  return null
}
