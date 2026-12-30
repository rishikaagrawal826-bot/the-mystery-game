import { AnimatePresence, motion } from 'framer-motion'
import { useGame } from './context/GameContext'
import { LandingScreen } from './screens/LandingScreen'
import { EntryScreen } from './screens/EntryScreen'
import { LobbyScreen } from './screens/LobbyScreen'
import { RoleRevealScreen } from './screens/RoleRevealScreen'
import { ClueSubmissionScreen } from './screens/ClueSubmissionScreen'
import { ClueRevealScreen } from './screens/ClueRevealScreen'
import { FirstVotingScreen } from './screens/FirstVotingScreen'
import { ShortlistScreen } from './screens/ShortlistScreen'
import { FinalVotingScreen, RevotingScreen } from './screens/FinalVotingScreen'
import { ResultsScreen } from './screens/ResultsScreen'

const SCREENS = {
  landing: LandingScreen,
  entry: EntryScreen,
  lobby: LobbyScreen,
  role: RoleRevealScreen,
  clue: ClueSubmissionScreen,
  clueReveal: ClueRevealScreen,
  vote: FirstVotingScreen,
  shortlist: ShortlistScreen,
  final: FinalVotingScreen,
  revote: RevotingScreen,
  results: ResultsScreen,
}

const PUBLIC_PHASES = ['landing', 'entry']

export default function App() {
  const { phase, roomId } = useGame()
  const activePhase = !roomId && !PUBLIC_PHASES.includes(phase) ? 'landing' : phase
  const Screen = SCREENS[activePhase] ?? LandingScreen

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activePhase}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Screen />
      </motion.div>
    </AnimatePresence>
  )
}
