'use client'

interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  showText?: boolean
}

const sizes = {
  xs: 16,
  sm: 24,
  md: 36,
  lg: 48,
  xl: 64,
}

/**
 * Chakana (Andean Cross) - Sacred Inca symbol
 * Represents the connection between worlds and cosmic order
 * Pixel art style with brand gradient (yellow → emerald)
 */
export function Logo({ size = 'md', className = '', showText = false }: LogoProps) {
  const pixelSize = sizes[size]

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg
        width={pixelSize}
        height={pixelSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
      >
        <defs>
          <linearGradient id="chakanaGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#facc15" />
            <stop offset="50%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id="chakanaGradientDark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ca8a04" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>

        {/* Chakana - Stepped Cross Pattern */}
        {/* Pixel art style using 2x2 unit squares on 24x24 grid */}

        {/* Top arm */}
        <rect x="10" y="0" width="4" height="2" fill="url(#chakanaGradient)" />
        <rect x="8" y="2" width="8" height="2" fill="url(#chakanaGradient)" />
        <rect x="10" y="4" width="4" height="2" fill="url(#chakanaGradient)" />

        {/* Right arm */}
        <rect x="18" y="6" width="2" height="4" fill="url(#chakanaGradient)" />
        <rect x="20" y="8" width="2" height="8" fill="url(#chakanaGradient)" />
        <rect x="22" y="10" width="2" height="4" fill="url(#chakanaGradient)" />

        {/* Bottom arm */}
        <rect x="10" y="18" width="4" height="2" fill="url(#chakanaGradient)" />
        <rect x="8" y="20" width="8" height="2" fill="url(#chakanaGradient)" />
        <rect x="10" y="22" width="4" height="2" fill="url(#chakanaGradient)" />

        {/* Left arm */}
        <rect x="4" y="6" width="2" height="4" fill="url(#chakanaGradient)" />
        <rect x="2" y="8" width="2" height="8" fill="url(#chakanaGradient)" />
        <rect x="0" y="10" width="2" height="4" fill="url(#chakanaGradient)" />

        {/* Center cross body */}
        <rect x="6" y="6" width="12" height="12" fill="url(#chakanaGradient)" />

        {/* Center hole (sacred void) */}
        <rect x="10" y="10" width="4" height="4" fill="#0a0a0f" />

        {/* Inner center dot (connection point) */}
        <rect x="11" y="11" width="2" height="2" fill="url(#chakanaGradient)" />

        {/* Corner steps - top left */}
        <rect x="6" y="4" width="2" height="2" fill="url(#chakanaGradient)" />
        <rect x="4" y="4" width="2" height="2" fill="url(#chakanaGradient)" />

        {/* Corner steps - top right */}
        <rect x="16" y="4" width="2" height="2" fill="url(#chakanaGradient)" />
        <rect x="18" y="4" width="2" height="2" fill="url(#chakanaGradient)" />

        {/* Corner steps - bottom left */}
        <rect x="6" y="18" width="2" height="2" fill="url(#chakanaGradient)" />
        <rect x="4" y="18" width="2" height="2" fill="url(#chakanaGradient)" />

        {/* Corner steps - bottom right */}
        <rect x="16" y="18" width="2" height="2" fill="url(#chakanaGradient)" />
        <rect x="18" y="18" width="2" height="2" fill="url(#chakanaGradient)" />
      </svg>

      {showText && (
        <span className="font-[var(--font-pixel)] text-[12px] uppercase tracking-wider text-[var(--oro-sun)] text-shadow-deep">
          PACHAMAMA
        </span>
      )}
    </div>
  )
}

/**
 * Favicon version - simplified for small sizes
 */
export function LogoIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="chakanaGradientIcon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#facc15" />
          <stop offset="50%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>

      {/* Simplified Chakana for favicon */}
      <rect x="9" y="1" width="6" height="4" fill="url(#chakanaGradientIcon)" />
      <rect x="1" y="9" width="4" height="6" fill="url(#chakanaGradientIcon)" />
      <rect x="19" y="9" width="4" height="6" fill="url(#chakanaGradientIcon)" />
      <rect x="9" y="19" width="6" height="4" fill="url(#chakanaGradientIcon)" />
      <rect x="5" y="5" width="14" height="14" fill="url(#chakanaGradientIcon)" />
      <rect x="9" y="9" width="6" height="6" fill="#0a0a0f" />
      <rect x="10" y="10" width="4" height="4" fill="url(#chakanaGradientIcon)" />
    </svg>
  )
}
