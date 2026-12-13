interface AvatarProps {
  name: string
  url: string | null | undefined
  size?: 'sm' | 'md' | 'lg' | 'xl'
  ringColor?: string
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function Avatar({ name, url, size = 'md', ringColor }: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size]

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full object-cover bg-slate-800 border-2 border-slate-700`}
        style={ringColor ? { borderColor: ringColor } : undefined}
      />
    )
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-full bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 text-emerald-200 font-bold flex items-center justify-center border-2 border-slate-700 select-none`}
      style={ringColor ? { borderColor: ringColor } : undefined}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  )
}
