import { motion } from 'framer-motion'
import { Check, FileText, Quote } from 'lucide-react'
import { Avatar } from './ui'

export function PlayerCard({ player, isYou, isHost, index = 0 }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.92, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
        isYou ? 'border-gold/50 bg-gold/5' : 'border-line bg-smoke/60'
      }`}
    >
      <Avatar name={player.name} highlight={isYou} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-semibold text-bone">{player.name}</span>
        <span className="text-xs text-ash">
          {[isYou && 'You', isHost && 'Host'].filter(Boolean).join(' · ') || 'Ready'}
        </span>
      </div>
    </motion.li>
  )
}

export function EmptySeat() {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-dashed border-line/70 px-4 py-3 text-ash/60">
      <span aria-hidden="true" className="size-12 rounded-full border border-dashed border-line/70" />
      <span className="text-sm">Open seat</span>
    </li>
  )
}

export function SituationCard({ situation, label = 'The Case' }) {
  if (!situation) return null
  return (
    <section className="relative overflow-hidden rounded-2xl border border-gold/25 bg-coal/90 p-6 md:p-8">
      <div className="mb-3 flex items-center gap-2 text-gold">
        <FileText className="size-4" aria-hidden="true" />
        <h2 className="font-display text-xs font-semibold uppercase tracking-[0.35em]">{label}</h2>
      </div>
      <p className="text-pretty font-display text-xl leading-relaxed text-bone md:text-2xl">{situation}</p>
    </section>
  )
}

export function ClueCard({ clue, author, index, isYours }) {
  const exhibit = String.fromCharCode(65 + (index % 26))
  return (
    <motion.article
      initial={{ opacity: 0, y: 24, rotate: index % 2 ? 1.5 : -1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.55, delay: 0.15 + index * 0.09, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-col gap-4 rounded-2xl border p-5 ${
        isYours ? 'border-gold/50 bg-gold/5' : 'border-line bg-coal/90'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-gold">Exhibit {exhibit}</span>
        <Quote className="size-4 text-gold/40" aria-hidden="true" />
      </div>
      <p className="flex-1 text-pretty text-lg leading-relaxed text-bone">{`“${clue}”`}</p>
      <div className="flex items-center gap-2 border-t border-line pt-3">
        <Avatar name={author ?? '?'} size="sm" highlight={isYours} />
        <span className="text-sm font-medium text-ash">
          {author ?? 'Anonymous'}
          {isYours && ' (you)'}
        </span>
      </div>
    </motion.article>
  )
}

export function SuspectCard({ player, clue, selected, disabled, onSelect, index = 0, votes }) {
  return (
    <motion.button
      type="button"
      onClick={() => onSelect?.(player.id)}
      disabled={disabled}
      aria-pressed={selected}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={disabled ? undefined : { y: -3 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      className={`relative flex flex-col gap-3 rounded-2xl border p-5 text-left transition-colors disabled:cursor-not-allowed ${
        selected
          ? 'border-gold bg-gold/10 shadow-glow'
          : 'border-line bg-coal/90 hover:border-gold/40 disabled:opacity-60 disabled:hover:border-line'
      }`}
    >
      <div className="flex items-center gap-3">
        <Avatar name={player.name} highlight={selected} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold text-bone">{player.name}</span>
          {typeof votes === 'number' && (
            <span className="text-xs tabular-nums text-ash">
              {votes} {votes === 1 ? 'vote' : 'votes'}
            </span>
          )}
        </div>
        <span
          aria-hidden="true"
          className={`flex size-6 items-center justify-center rounded-full border transition-colors ${
            selected ? 'border-gold bg-gold text-ink' : 'border-line'
          }`}
        >
          {selected && <Check className="size-3.5" />}
        </span>
      </div>
      {clue && <p className="line-clamp-3 text-sm leading-relaxed text-ash">{`“${clue}”`}</p>}
    </motion.button>
  )
}

export function VoteTally({ tally, highlightIds = [] }) {
  if (!tally?.length) return null
  const max = Math.max(1, ...tally.map((t) => t.votes))
  const sorted = [...tally].sort((a, b) => b.votes - a.votes)
  return (
    <ul className="flex flex-col gap-3" aria-label="Vote tally">
      {sorted.map((row, i) => {
        const highlighted = highlightIds.includes(row.id) || highlightIds.includes(row.name)
        return (
          <li key={row.id} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className={highlighted ? 'font-semibold text-gold-bright' : 'text-bone'}>{row.name}</span>
              <span className="tabular-nums text-ash">{row.votes}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-smoke">
              <motion.div
                className={`h-full rounded-full ${highlighted ? 'bg-gold' : 'bg-ash/40'}`}
                initial={{ width: 0 }}
                animate={{ width: `${(row.votes / max) * 100}%` }}
                transition={{ duration: 0.8, delay: 0.2 + i * 0.08, ease: 'easeOut' }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
