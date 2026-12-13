import { useState } from 'react'
import { Card, Pill } from './kit'
import { RESEARCH_PROFILES } from '../../engine/content/researchDb'
import { checkResearch, researchCoverage, type ResearchCheck } from '../../engine/research'

/** Research database status, and a checker for research files (nothing is loaded into the game). */
export function ResearchDbCard() {
  const cov = researchCoverage(RESEARCH_PROFILES)
  const [check, setCheck] = useState<(ResearchCheck & { file: string }) | null>(null)
  const onFile = async (f: File | undefined) => {
    if (!f) return
    if (f.size > 5_000_000) { setCheck({ profiles: [], rejected: [], droppedFacts: 0, error: 'File is larger than 5 MB.', file: f.name }); return }
    setCheck({ ...checkResearch(await f.text()), file: f.name })
  }
  const fc = check && researchCoverage(check.profiles)
  return (
    <Card title="Real-person research database">
      <p className="text-sm">Profiles in this build: <Pill tone="info">{cov.profiles}</Pill> verified {cov.verified}, usable as guests {cov.usable}.</p>
      <p className="mt-1 text-xs text-muted">The database is empty on purpose: profiles are added only from public sources, with every fact sourced and licensed, and are never padded with guesses. Allegations, private life, health, beliefs, political views and quotations are never stored. A profile becomes a guest only with a license on record.</p>
      <label className="mt-2 block text-xs font-semibold">Check a research file
        <input type="file" accept="application/json,.json" className="mt-1 block text-xs" onChange={(e) => void onFile(e.target.files?.[0])} />
      </label>
      {check && (
        <div role="status" className="mt-2 rounded bg-panel2 p-2 text-xs">
          <p className="font-semibold">{check.file}</p>
          {check.error ? <p className="text-bad">{check.error}</p> : (
            <>
              <p>{check.profiles.length} profile{check.profiles.length === 1 ? '' : 's'} pass ({fc?.facts ?? 0} sourced facts from {fc?.sources ?? 0} sites); {check.rejected.length} rejected; {check.droppedFacts} facts dropped for missing sources or disallowed fields.</p>
              {check.rejected.length > 0 && <ul className="mt-1 max-h-28 overflow-auto text-muted">{check.rejected.slice(0, 20).map((r, i) => <li key={i}>{r.name}: {r.reason}</li>)}</ul>}
              <p className="mt-1 text-muted">Checked only. Nothing was added to your career.</p>
            </>
          )}
        </div>
      )}
    </Card>
  )
}
