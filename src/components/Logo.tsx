export function Logo({ className = 'h-9 w-auto' }: { className?: string }) {
  // Inline SVG (same artwork as public/assets/idearena_logo_horizontal.svg) so the
  // wordmark colours can adapt to the dark theme via CSS classes (PRD §5, §14).
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 248 64"
      fill="none"
      className={className}
      role="img"
      aria-label="IDEArena"
    >
      <path d="M27.5 4.8C30.3 3.2 33.7 3.2 36.5 4.8L54.2 15C57 16.6 58.7 19.6 58.7 22.8V41.2C58.7 44.4 57 47.4 54.2 49L36.5 59.2C33.7 60.8 30.3 60.8 27.5 59.2L9.8 49C7 47.4 5.3 44.4 5.3 41.2V22.8C5.3 19.6 7 16.6 9.8 15L27.5 4.8Z" fill="#6C4CF1" stroke="#1F1B3A" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M21 24L13.5 32L21 40" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M43 24L50.5 32L43 40" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27.5 23.8C27.5 22.5 28.9 21.7 30 22.4L40.5 29.6C41.5 30.3 41.5 31.7 40.5 32.4L30 39.6C28.9 40.3 27.5 39.5 27.5 38.2V23.8Z" fill="#FFC93C" stroke="#1F1B3A" strokeWidth="2.2" strokeLinejoin="round" />
      <text x="72" y="43" fontFamily="Fredoka, 'Nunito', sans-serif" fontSize="34" fontWeight="700" letterSpacing="-0.5">
        <tspan className="logo-word-ide" fill="#6C4CF1">IDE</tspan><tspan className="logo-word-arena" fill="#1F1B3A">Arena</tspan>
      </text>
    </svg>
  )
}

export function LogoIcon({ className = 'h-9 w-9' }: { className?: string }) {
  return <img src="/assets/idearena_icon.svg" alt="" aria-hidden="true" className={className} />
}
