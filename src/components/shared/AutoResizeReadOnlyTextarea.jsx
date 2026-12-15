/**
 * @file Shared read-only textarea that automatically expands or shrinks vertically to fit its content.
 */
import { useLayoutEffect, useRef } from 'react'

function AutoResizeReadOnlyTextarea({ value, className = '', ariaLabel = 'Text area' }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const adjustHeight = () => {
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
    }
    adjustHeight()
    let observer = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(adjustHeight)
      observer.observe(el)
    }
    window.addEventListener('resize', adjustHeight)
    return () => {
      if (observer) observer.disconnect()
      window.removeEventListener('resize', adjustHeight)
    }
  }, [value])

  return (
    <textarea
      ref={ref}
      readOnly
      tabIndex={-1}
      rows={1}
      aria-label={ariaLabel}
      value={value}
      className={className}
    />
  )
}

export default AutoResizeReadOnlyTextarea
