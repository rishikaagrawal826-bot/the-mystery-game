import { Search } from 'lucide-react'

export function Logo({ size = 'sm' }) {
  if (size === 'lg') {
    return (
      <h1 className="flex flex-col items-center gap-2 text-center">
        <span className="font-display text-sm font-semibold uppercase tracking-[0.6em] text-ash">The</span>
        <span className="text-gold-gradient font-display text-5xl font-extrabold uppercase leading-none tracking-[0.08em] md:text-7xl lg:text-8xl">
          Mystery Game
        </span>
      </h1>
    )
  }
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-full border border-gold/50 bg-gold/10">
        <Search className="size-4 text-gold" aria-hidden="true" />
      </span>
      <span className="font-display text-sm font-bold uppercase tracking-[0.2em] text-bone">
        The Mystery Game
      </span>
    </div>
  )
}
