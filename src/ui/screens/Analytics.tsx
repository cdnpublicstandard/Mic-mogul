import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useState } from 'react'
import { useGame } from '../../store/game'
import { Card, Empty, Meter, Stat, fmt } from '../components/kit'
import { audienceSummary } from '../../engine/systems/audience'
import { credibility } from '../../engine/systems/util'
import { viewpointDiversity } from '../../engine/systems/social'
import type { GameState, PoliticalAxis } from '../../engine/types'
import { REPUTATION_GROUPS, REPUTATION_TRAITS } from '../../engine/types'
import { BlocsCard, CampaignsCard } from '../components/politics'

export function politicalSummary(g: GameState): string {
  if (g.politicsSamples < 3) return 'Not yet defined'
  const p = g.publicPolitics
  const lr = p.economic * 0.5 + p.social * 0.5
  const side = lr < -0.35 ? 'Left' : lr < -0.12 ? 'Centre-left' : lr > 0.35 ? 'Right' : lr > 0.12 ? 'Centre-right' : 'Centrist'
  const est = p.establishment < -0.3 ? ', anti-establishment' : p.establishment > 0.3 ? ', establishment' : ''
  return side + est
}

const LABELS: Record<PoliticalAxis, [string, string]> = {
  economic: ['Redistribution', 'Free markets'], social: ['Progressive', 'Traditional'], cultural: ['Cosmopolitan', 'Heritage'],
  institutionalTrust: ['Distrust', 'Trust institutions'], establishment: ['Anti-establishment', 'Establishment'], civilLiberties: ['Security', 'Liberty'],
  internationalism: ['Isolationist', 'Internationalist'], environment: ['Low priority', 'Environment first'], populism: ['Technocratic', 'Populist'],
  engagement: ['Apolitical', 'Highly political'], openness: ['Closed', 'Open to opposing views'], evidence: ['Intuition', 'Evidence-led'], partisanship: ['Non-partisan', 'Partisan'],
}

export function AudienceScreen() {
  const { game } = useGame()
  const g = game!
  const { segs, total, loyal, casual } = audienceSummary(g)
  const [sort, setSort] = useState<'listeners' | 'trust' | 'fatigue'>('listeners')
  const rows = [...segs].sort((a, b) => sort === 'trust' ? b.trust - a.trust : sort === 'fatigue' ? b.fatigue - a.fatigue : b.listeners - a.listeners)
  const data = segs.filter((s) => s.listeners > 0).slice(0, 12).map((s) => ({ name: s.name.split(' ').slice(0, 3).join(' '), listeners: Math.round(s.listeners), loyal: Math.round(s.loyal) }))
  const lastEp = g.episodes[g.episodes.length - 1]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Audience analytics</h1>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Total listeners" value={fmt(total)} />
        <Stat label="Loyal" value={fmt(loyal)} />
        <Stat label="Casual" value={fmt(casual)} />
        <Stat label="Paying members" value={fmt(g.audience.payingMembers)} sub={g.flags.membershipsEnabled ? 'memberships on' : 'memberships off'} />
        <Stat label="Weekly growth" value={`${(g.audience.weeklyGrowth * 100).toFixed(1)}%`} tone={g.audience.weeklyGrowth >= 0 ? 'good' : 'bad'} />
        <Stat label="Peak" value={fmt(g.audience.peakListeners)} />
      </div>
      <Card title="Segments (simulated populations)">
        {data.length === 0 ? <Empty>No listeners yet. Publish an episode!</Empty> : (
          <div className="h-64" role="img" aria-label="Listeners by audience segment">
            <ResponsiveContainer><BarChart data={data} layout="vertical" margin={{ left: 20 }}><CartesianGrid stroke="var(--line)" strokeDasharray="3 3" /><XAxis type="number" stroke="var(--muted)" fontSize={11} tickFormatter={(v) => fmt(v)} /><YAxis type="category" dataKey="name" stroke="var(--muted)" fontSize={10} width={150} /><Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)' }} formatter={(v) => fmt(Number(v))} /><Bar dataKey="listeners" fill="var(--accent2)" /><Bar dataKey="loyal" fill="var(--accent)" /></BarChart></ResponsiveContainer>
          </div>
        )}
      </Card>
      <Card title="Segment detail" actions={<select aria-label="Sort segments" className="rounded bg-panel2 px-2 py-1 text-xs" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="listeners">By listeners</option><option value="trust">By trust</option><option value="fatigue">By fatigue</option></select>}>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th>Segment</th><th>Age</th><th>Region</th><th className="text-right">Listeners</th><th className="text-right">Penetration</th><th className="text-right">Trust</th><th className="text-right">Fatigue</th><th className="text-right">Sentiment</th><th>Platform</th></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id} className="border-t border-line"><td className="py-1">{s.name}</td><td>{s.ageBand}</td><td className="text-muted">{s.region}</td><td className="text-right">{fmt(Math.round(s.listeners))}</td><td className="text-right">{((s.listeners / s.population) * 100).toFixed(2)}%</td><td className="text-right">{Math.round(s.trust)}</td><td className="text-right">{Math.round(s.fatigue)}</td><td className={`text-right ${s.sentiment >= 0 ? 'text-good' : 'text-bad'}`}>{Math.round(s.sentiment)}</td><td className="text-muted">{s.platformPref}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Every segment reacts to each episode on its own: topic fit, ideological distance, quality, controversy tolerance and topic fatigue. {lastEp ? `Last episode: +${fmt(lastEp.newListeners)} new, −${fmt(lastEp.lostListeners)} lost.` : ''}</p>
      </Card>
    </div>
  )
}

export function ReputationScreen() {
  const { game } = useGame()
  const g = game!
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reputation & political identity</h1>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Reputation by group">
          <div className="space-y-2">{REPUTATION_GROUPS.map((k) => <Meter key={k} label={k.replace(/([A-Z])/g, ' $1').toLowerCase()} value={g.reputation[k]} />)}</div>
        </Card>
        <Card title={`Character traits · Credibility ${credibility(g)}`}>
          <div className="space-y-2">{REPUTATION_TRAITS.map((k) => <Meter key={k} label={k.replace(/([A-Z])/g, ' $1').toLowerCase()} value={g.traits[k]} />)}</div>
          <div className="mt-3"><Meter label="viewpoint diversity (last 20 guests)" value={viewpointDiversity(g)} tip="How varied your guests' views are, in any direction. High diversity slowly builds trust with journalists and the politically engaged." /></div>
          <p className="mt-3 text-xs text-muted">Popularity, credibility, fame and wealth are separate. You can be famous and distrusted, or trusted and obscure.</p>
        </Card>
        <Card title={`Public identity: ${politicalSummary(g)}`}>
          {g.politicsSamples < 3 ? <Empty>Your public identity forms from the guests, topics and framing you publish. Publish a few episodes.</Empty> : (
            <div className="space-y-2">
              {(Object.keys(LABELS) as PoliticalAxis[]).map((k) => {
                const v = g.publicPolitics[k]
                return (
                  <div key={k}>
                    <div className="flex justify-between text-[10px] text-muted"><span>{LABELS[k][0]}</span><span>{LABELS[k][1]}</span></div>
                    <div className="relative h-2 rounded-full bg-panel2" role="meter" aria-label={`${LABELS[k][0]} to ${LABELS[k][1]}`} aria-valuenow={Math.round(v * 100)} aria-valuemin={-100} aria-valuemax={100}>
                      <div className="absolute top-[-2px] h-3 w-1.5 rounded bg-accent" style={{ left: `calc(${((v + 1) / 2) * 100}% - 3px)` }} />
                      <div className="absolute left-1/2 top-0 h-2 w-px bg-line" />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <p className="mt-3 text-xs text-muted">No position is rewarded or punished by itself. Identity changes who wants to book with you, which segments listen, and which sponsors fit.</p>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BlocsCard />
        <CampaignsCard />
      </div>
    </div>
  )
}
