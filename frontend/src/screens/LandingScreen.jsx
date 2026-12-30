import { motion } from 'framer-motion'
import { Eye, Search, Shield, Users } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { Logo } from '../components/Logo'
import { Button } from '../components/ui'
import { useGame } from '../context/GameContext'

const ROLES = [
  { icon: Eye, title: 'Truth Holder', text: 'Knows what really happened. Must slip a secret word into their clue.' },
  { icon: Shield, title: 'Helper', text: 'Knows who the Holder is. Covers for them without saying the word.' },
  { icon: Search, title: 'Investigators', text: 'Read every clue. Find the one who knows too much.' },
]

const fade = (delay) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] },
})

export function LandingScreen() {
  const { goTo } = useGame()

  return (
    <AppShell showChrome={false} background="full">
      <div className="flex flex-1 flex-col items-center justify-center gap-12 py-10 text-center">
        <motion.div {...fade(0.1)} className="flex items-center gap-2 rounded-full border border-gold/30 bg-ink/60 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.25em] text-gold backdrop-blur">
          <Users className="size-3.5" aria-hidden="true" />
          5–10 players · Social deduction
        </motion.div>

        <motion.div {...fade(0.25)}>
          <Logo size="lg" />
        </motion.div>

        <motion.p {...fade(0.5)} className="max-w-xl text-pretty text-lg leading-relaxed text-bone/85 md:text-xl">
          Everyone has a theory. <span className="text-gold-bright">One person knows the truth.</span> One is secretly
          covering for them.
        </motion.p>

        <motion.div {...fade(0.7)} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <Button size="lg" className="flex-1" onClick={() => goTo('entry', { entryMode: 'create' })}>
            Create Room
          </Button>
          <Button size="lg" variant="secondary" className="flex-1 bg-ink/50 backdrop-blur" onClick={() => goTo('entry', { entryMode: 'join' })}>
            Join Room
          </Button>
        </motion.div>

        <motion.ul {...fade(0.95)} className="grid w-full max-w-4xl grid-cols-1 gap-3 pt-6 md:grid-cols-3" aria-label="Roles">
          {ROLES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col gap-2 rounded-2xl border border-line/80 bg-ink/60 p-5 text-left backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Icon className="size-4 text-gold" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-bone">{title}</h2>
              </div>
              <p className="text-sm leading-relaxed text-ash">{text}</p>
            </li>
          ))}
        </motion.ul>
      </div>
    </AppShell>
  )
}
