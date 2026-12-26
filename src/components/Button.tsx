import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon } from './Icon'

type Variant = 'violet' | 'mint' | 'coral' | 'yellow' | 'white'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  icon?: string
  children: ReactNode
}

const variantClass: Record<Variant, string> = {
  violet: 'btn-violet',
  mint: 'btn-mint',
  coral: 'btn-coral',
  yellow: 'btn-yellow',
  white: 'btn-white',
}

export function Button({ variant = 'violet', icon, children, className = '', ...rest }: ButtonProps) {
  return (
    <button className={`${variantClass[variant]} font-label text-label-lg ${className}`} {...rest}>
      {icon && <Icon name={icon} className="text-title-lg" />}
      <span>{children}</span>
    </button>
  )
}
