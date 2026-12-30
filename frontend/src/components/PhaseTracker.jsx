const STEPS = [
  { id: 'lobby', label: 'Lobby', phases: ['lobby'] },
  { id: 'role', label: 'Role', phases: ['role'] },
  { id: 'clue', label: 'Clues', phases: ['clue', 'clueReveal'] },
  { id: 'vote', label: 'Vote', phases: ['vote', 'shortlist'] },
  { id: 'final', label: 'Final Vote', phases: ['final', 'revote'] },
  { id: 'results', label: 'Verdict', phases: ['results'] },
]

export function PhaseTracker({ phase }) {
  const activeIndex = STEPS.findIndex((s) => s.phases.includes(phase))
  if (activeIndex < 0) return null

  return (
    <nav aria-label="Game progress" className="mx-auto max-w-6xl px-4 pb-3 md:px-6">
      <ol className="flex items-center gap-1.5">
        {STEPS.map((step, i) => {
          const state = i < activeIndex ? 'done' : i === activeIndex ? 'active' : 'todo'
          return (
            <li key={step.id} className="flex flex-1 flex-col gap-1.5" aria-current={state === 'active' ? 'step' : undefined}>
              <span
                className={`h-0.5 rounded-full transition-colors duration-500 ${
                  state === 'todo' ? 'bg-line' : 'bg-gold'
                } ${state === 'active' ? 'shadow-[0_0_12px_rgb(201_164_92/0.8)]' : ''}`}
              />
              <span
                className={`hidden text-[11px] font-medium uppercase tracking-widest sm:block ${
                  state === 'active' ? 'text-gold-bright' : state === 'done' ? 'text-bone/70' : 'text-ash/60'
                }`}
              >
                {step.label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
