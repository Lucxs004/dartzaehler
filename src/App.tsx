import { useState } from 'react'
import { ChartNoAxesColumn, Target, Trophy, Users } from 'lucide-react'
import ThemeButton from './components/ThemeButton'
import type { Id } from './logic/model'
import BracketScreen from './screens/BracketScreen'
import GameScreen from './screens/GameScreen'
import GameSetupScreen from './screens/GameSetupScreen'
import PlayScreen from './screens/PlayScreen'
import PlayersScreen from './screens/PlayersScreen'
import StatsScreen from './screens/StatsScreen'
import TournamentSetupScreen from './screens/TournamentSetupScreen'
import TournamentsScreen from './screens/TournamentsScreen'

const TABS = [
  { id: 'play', label: 'Spielen', Icon: Target },
  { id: 'tournament', label: 'Turnier', Icon: Trophy },
  { id: 'players', label: 'Spieler', Icon: Users },
  { id: 'stats', label: 'Statistik', Icon: ChartNoAxesColumn },
] as const

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('play')
  const [setup, setSetup] = useState(false)
  const [tournament, setTournament] = useState<Id | 'new'>()
  const [matchId, setMatchId] = useState<Id>()

  function openMatch(id: Id) {
    setSetup(false)
    setMatchId(id)
  }

  // Während eines Spiels ohne Tab-Leiste
  if (matchId) {
    return (
      <main>
        <GameScreen key={matchId} matchId={matchId} onOpen={openMatch} onExit={() => setMatchId(undefined)} />
      </main>
    )
  }

  return (
    <>
      <main>
        {!(tab === 'play' && setup) && !(tab === 'tournament' && tournament) && <ThemeButton />}
        {tab === 'play' &&
          (setup ? (
            <GameSetupScreen onStart={openMatch} onCancel={() => setSetup(false)} />
          ) : (
            <PlayScreen onNew={() => setSetup(true)} onOpen={openMatch} />
          ))}
        {tab === 'tournament' &&
          (tournament === 'new' ? (
            <TournamentSetupScreen onStart={setTournament} onCancel={() => setTournament(undefined)} />
          ) : tournament ? (
            <BracketScreen tournamentId={tournament} onOpen={openMatch} onExit={() => setTournament(undefined)} />
          ) : (
            <TournamentsScreen onNew={() => setTournament('new')} onOpen={setTournament} />
          ))}
        {tab === 'players' && <PlayersScreen />}
        {tab === 'stats' && <StatsScreen onOpen={openMatch} />}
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
