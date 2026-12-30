import { motion } from 'framer-motion'
import { AlertTriangle, Loader2, X } from 'lucide-react'

const BUTTON_VARIANTS = {
  primary:
    'bg-gold text-ink hover:bg-gold-bright shadow-[0_8px_30px_-8px_rgb(201_164_92/0.6)] disabled:bg-gold/40 disabled:text-ink/60 disabled:shadow-none',
  secondary:
    'border border-gold/50 text-gold-bright hover:border-gold hover:bg-gold/10 disabled:border-line disabled:text-ash',
  ghost: 'text-ash hover:text-bone hover:bg-smoke disabled:text-ash/50',
}

const BUTTON_SIZES = {
  md: 'h-11 px-5 text-sm',
  lg: 'h-14 px-8 text-base',
  sm: 'h-9 px-3.5 text-xs',
}

export function Button({ variant = 'primary', size = 'md', loading = false, disabled, className = '', children, ...props }) {
  const isDisabled = disabled || loading
  return (
    <motion.button
      whileHover={isDisabled ? undefined : { y: -1 }}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-wide transition-colors disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </motion.button>
  )
}

export function Panel({ as: Tag = 'div', className = '', children, ...props }) {
  return (
    <Tag
      className={`rounded-2xl border border-line bg-coal/80 shadow-2xl shadow-ink/60 backdrop-blur-md ${className}`}
      {...props}
    >
      {children}
    </Tag>
  )
}

export function Eyebrow({ children, className = '' }) {
  return (
    <p className={`font-display text-xs font-semibold uppercase tracking-[0.35em] text-gold ${className}`}>{children}</p>
  )
}

export function ScreenHeader({ eyebrow, title, description, align = 'center' }) {
  const alignment = align === 'center' ? 'items-center text-center' : 'items-start text-left'
  return (
    <motion.header
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`flex flex-col gap-3 ${alignment}`}
    >
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className="font-display text-3xl font-bold text-balance text-bone md:text-5xl">{title}</h1>
      {description && <p className="max-w-xl text-pretty leading-relaxed text-ash">{description}</p>}
    </motion.header>
  )
}

export function ErrorNotice({ error, onDismiss, className = '' }) {
  if (!error) return null
  const message = typeof error === 'string' ? error : error.message
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-start gap-3 rounded-xl border border-blood/40 bg-blood/10 px-4 py-3 text-sm leading-relaxed text-bone ${className}`}
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-blood" aria-hidden="true" />
      <p className="flex-1">{message}</p>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-ash hover:text-bone" aria-label="Dismiss error">
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </motion.div>
  )
}

export function Spinner({ label = 'Loading', className = '' }) {
  return (
    <div role="status" className={`flex flex-col items-center gap-3 text-ash ${className}`}>
      <Loader2 className="size-6 animate-spin text-gold" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

/** Animated "waiting on other players" state with optional progress. */
export function WaitingState({ title, description, current, total }) {
  const hasProgress = typeof current === 'number' && typeof total === 'number' && total > 0
  const pct = hasProgress ? Math.min(100, Math.round((current / total) * 100)) : null
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-5 py-6 text-center">
      <div className="flex gap-2" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-2.5 rounded-full bg-gold"
            animate={{ opacity: [0.25, 1, 0.25], y: [0, -4, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.18 }}
          />
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-lg font-semibold text-bone">{title}</p>
        {description && <p className="max-w-sm text-sm leading-relaxed text-ash">{description}</p>}
      </div>
      {hasProgress && (
        <div className="flex w-full max-w-xs flex-col gap-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-smoke">
            <motion.div
              className="h-full rounded-full bg-gold"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <p className="text-xs tabular-nums text-ash">
            {current} of {total} in
          </p>
        </div>
      )}
    </div>
  )
}

export function Avatar({ name = '?', size = 'md', highlight = false }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
  const sizes = { sm: 'size-9 text-xs', md: 'size-12 text-sm', lg: 'size-16 text-lg' }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full border font-display font-bold ${sizes[size]} ${
        highlight ? 'border-gold bg-gold/15 text-gold-bright' : 'border-line bg-smoke text-bone'
      }`}
    >
      {initials || '?'}
    </span>
  )
}
