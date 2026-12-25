import { useState } from 'react'
import { ChartNoAxesColumn, Target, Trophy, Users } from 'lucide-react'
import type { Id } from './logic/model'
import GameScreen from './screens/GameScreen'
import GameSetupScreen from './screens/GameSetupScreen'
import PlayScreen from './screens/PlayScreen'
import PlayersScreen from './screens/PlayersScreen'
import StatsScreen from './screens/StatsScreen'

const TABS = [
  { id: 'play', label: 'Spielen', Icon: Target },
  { id: 'tournament', label: 'Turnier', Icon: Trophy },
  { id: 'players', label: 'Spieler', Icon: Users },
  { id: 'stats', label: 'Statistik', Icon: ChartNoAxesColumn },
] as const

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('play')
  const [setup, setSetup] = useState(false)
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
        {tab === 'play' &&
          (setup ? (
            <GameSetupScreen onStart={openMatch} onCancel={() => setSetup(false)} />
          ) : (
            <PlayScreen onNew={() => setSetup(true)} onOpen={openMatch} />
          ))}
        {tab === 'tournament' && <EmptyScreen title="Turnier" text="Noch keine Turniere" />}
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

function EmptyScreen({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="empty">{text}</p>
    </>
  )
}
