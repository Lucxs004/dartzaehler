import { useState } from 'react'
import { ChartNoAxesColumn, Target, Trophy, Users } from 'lucide-react'
import ThemeButton from './components/ThemeButton'
import type { Id } from './logic/model'
import BracketScreen from './screens/BracketScreen'
import GameScreen from './screens/GameScreen'
import GameSetupScreen from './screens/GameSetupScreen'
import PlayersScreen from './screens/PlayersScreen'
import StatsScreen from './screens/StatsScreen'
import TournamentSetupScreen from './screens/TournamentSetupScreen'

const TABS = [
  { id: 'play', label: 'Spielen', Icon: Target },
  { id: 'tournament', label: 'Turnier', Icon: Trophy },
  { id: 'players', label: 'Spieler', Icon: Users },
  { id: 'stats', label: 'Statistik', Icon: ChartNoAxesColumn },
] as const

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('play')
  const [tournament, setTournament] = useState<Id>()
  const [statsTournament, setStatsTournament] = useState<Id>()
  const [matchId, setMatchId] = useState<Id>()

  // Während eines Spiels ohne Tab-Leiste
  if (matchId) {
    return (
      <main>
        <GameScreen key={matchId} matchId={matchId} onOpen={setMatchId} onExit={() => setMatchId(undefined)} />
      </main>
    )
  }

  return (
    <>
      {/* Mit dem Turnier als key beginnt dessen Statistik oben statt an der alten Scrollposition */}
      <main key={tab === 'stats' ? statsTournament : undefined}>
        {!(tab === 'tournament' && tournament) && <ThemeButton />}
        {tab === 'play' && <GameSetupScreen onOpen={setMatchId} />}
        {tab === 'tournament' &&
          (tournament ? (
            <BracketScreen tournamentId={tournament} onOpen={setMatchId} onExit={() => setTournament(undefined)} />
          ) : (
            <TournamentSetupScreen onOpen={setTournament} />
          ))}
        {tab === 'players' && <PlayersScreen />}
        {tab === 'stats' && <StatsScreen tournamentId={statsTournament} onOpen={setMatchId} onOpenTournament={setStatsTournament} />}
      </main>
      <nav className="tabbar">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon aria-hidden />
            {label}
          </button>
        ))}
      </nav>
    </>
  )
}
