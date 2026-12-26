import type { CSSProperties } from 'react'

type IconProps = {
  name: string
  className?: string
  filled?: boolean
  style?: CSSProperties
}

export function Icon({ name, className = 'text-title-md', filled = false, style }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      aria-hidden="true"
      style={{ ...(filled ? { fontVariationSettings: "'FILL' 1" } : {}), ...style }}
    >
      {name}
    </span>
  )
}
