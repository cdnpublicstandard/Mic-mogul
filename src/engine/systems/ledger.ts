import type { GameState } from '../types'
import { ECONOMY } from '../content/economy'

/** The ledger row for the current week (created on first use). */
export function ledgerRow(state: GameState): GameState['finance']['weeklyLedger'][number] {
  const L = state.finance.weeklyLedger
  let r = L[L.length - 1]
  if (!r || r.week !== state.week) {
    r = { week: state.week, income: {}, expenses: {} }
    L.push(r)
    if (L.length > ECONOMY.maxLedgerHistory) L.shift()
  }
  return r
}

/**
 * Every operating cash movement goes through here so the weekly statement always explains
 * the change in cash. Loans and repayments are financing and are kept off the statement.
 */
export function cashFlow(state: GameState, key: string, amount: number): void {
  if (!amount) return
  const r = ledgerRow(state)
  state.finance.cash += amount
  if (amount > 0) { r.income[key] = (r.income[key] ?? 0) + amount; state.finance.totalEarned += amount }
  else { r.expenses[key] = (r.expenses[key] ?? 0) - amount; state.finance.totalSpent -= amount }
}
