// Typed fetch wrapper for the Vote-R backend. Admin auth is a bearer token
// (not a session cookie) stored in localStorage -- cookies don't reliably
// cross from this frontend's domain to the API's on mobile browsers that
// block third-party cookies, since the two are deployed on different domains.

// Empty by default: dev uses the Vite proxy and prod is assumed same-origin.
// Set VITE_API_BASE_URL (e.g. https://api.example.com) when the frontend
// and backend are deployed on different origins.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

const TOKEN_STORAGE_KEY = 'admin_token'

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    // localStorage can throw (private browsing, blocked storage); treat
    // that the same as "not logged in" rather than crashing the app.
    return null
  }
}

function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Same as above -- login just won't persist across reloads.
  }
}

export interface Category {
  id: number
  name: string
  code_letter: string
  description: string | null
  is_active: boolean
  created_at: string
}

export interface Nomination {
  id: number
  category_id: number
  nominator_name: string
  nominator_phone: string
  nominee_name: string
  nominee_phone: string
  nominee_id: number | null
  status: 'pending' | 'approved' | 'rejected'
  rejection_reason: string | null
  reviewed_at: string | null
  created_at: string
}

export interface NomineeSummary {
  id: number
  code: string
  full_name: string
  category_id: number
}

export interface Nominee extends NomineeSummary {
  phone: string
  is_active: boolean
  deactivation_reason: string | null
  created_at: string
}

export interface Admin {
  name: string
  email: string
}

export interface AuditLogEntry {
  id: number
  admin_id: number
  action: string
  entity_type: string
  entity_id: number
  details: Record<string, unknown> | null
  created_at: string
}

export type VotingState = 'not_scheduled' | 'upcoming' | 'open' | 'paused' | 'closed'

export interface VotingStatus {
  state: VotingState
  is_open: boolean
  vote_fee_pesewas: number
  vote_fee_display: string
  voting_opens_at: string | null
  voting_closes_at: string | null
}

export interface VotingSettings {
  id: number
  vote_fee_pesewas: number
  voting_opens_at: string | null
  voting_closes_at: string | null
  voting_paused: boolean
  updated_at: string | null
  updated_by: number | null
}

export type TransactionStatus = 'pending' | 'success' | 'failed' | 'cancelled'

export interface TransactionSummary {
  reference: string
  nominee_code: string | null
  nominee_name: string | null
  quantity: number
  amount_cedis: string
  status: TransactionStatus
  needs_review: boolean
  review_reason: string | null
  last_status_outcome: string | null
  last_status_note: string | null
  callback_sent_at: string | null
  callback_attempts: number
  created_at: string
  phone: string
  minutes_since_fulfilment: number | null
}

export interface NominationInput {
  category_id: number
  nominee_name: string
  nominee_phone: string
  nominator_name: string
  nominator_phone: string
}

// Thrown for any non-OK response. `status` lets callers special-case 401s.
export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {}
  if (options.body) headers['Content-Type'] = 'application/json'
  if (token) headers['Authorization'] = `Bearer ${token}`

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = await response.json()
      if (body && typeof body.error === 'string') {
        message = body.error
      }
    } catch {
      // Body wasn't JSON - fall back to the generic message above.
    }
    throw new ApiError(message, response.status)
  }

  // Some endpoints (e.g. logout) may return no content.
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

// --- Public ---

export function getCategories(): Promise<Category[]> {
  return request('/api/categories')
}

// --- Admin: categories ---

export function getAllCategories(): Promise<Category[]> {
  return request('/api/admin/categories')
}

export interface CategoryInput {
  name: string
  code_letter: string
  description?: string
}

export function createCategory(input: CategoryInput): Promise<Category> {
  return request('/api/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateCategory(
  id: number,
  input: Partial<{ name: string; code_letter: string; description: string; is_active: boolean }>,
): Promise<Category> {
  return request(`/api/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function deleteCategory(id: number): Promise<void> {
  return request(`/api/categories/${id}`, {
    method: 'DELETE',
  })
}

export function createNomination(input: NominationInput): Promise<Nomination> {
  return request('/api/nominations', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function getNominees(categoryId: number): Promise<NomineeSummary[]> {
  return request(`/api/nominees?category_id=${categoryId}`)
}

// --- Voting status (public) ---

export function getVotingStatus(): Promise<VotingStatus> {
  return request('/api/voting/status')
}

// --- Nomination status (public) ---

export type NominationState = 'open' | 'closed' | 'closing_scheduled'

export interface NominationStatus {
  state: NominationState
  is_open: boolean
  nominations_closes_at: string | null
}

export function getNominationStatus(): Promise<NominationStatus> {
  return request('/api/nominations/status')
}

// --- Admin: nomination settings ---

export interface NominationSettings {
  nominations_closed: boolean
  nominations_closes_at: string | null
  state: NominationState
  pending_nominations_count: number
}

export function getNominationSettings(): Promise<NominationSettings> {
  return request('/api/admin/nomination-settings')
}

export function updateNominationSettings(input: {
  nominations_closed?: boolean
  nominations_closes_at?: string | null
}): Promise<NominationSettings> {
  return request('/api/admin/nomination-settings', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// --- Admin: voting settings ---

export function getVotingSettings(): Promise<VotingSettings> {
  return request('/api/admin/voting-settings')
}

export function updateVotingSettings(input: {
  vote_fee_cedis?: string
  voting_opens_at?: string | null
  voting_closes_at?: string | null
}): Promise<VotingSettings> {
  return request('/api/admin/voting-settings', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function pauseVoting(): Promise<VotingSettings> {
  return request('/api/admin/voting/pause', { method: 'POST' })
}

export function resumeVoting(): Promise<VotingSettings> {
  return request('/api/admin/voting/resume', { method: 'POST' })
}

// --- Admin: transactions ---

export function getTransactions(
  params: { status?: string; needs_review?: boolean; callback_overdue?: boolean } = {},
): Promise<TransactionSummary[]> {
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.needs_review) query.set('needs_review', '1')
  if (params.callback_overdue) query.set('callback_overdue', '1')
  const queryString = query.toString()
  return request(`/api/admin/transactions${queryString ? `?${queryString}` : ''}`)
}

// --- Auth ---

export async function login(email: string, password: string): Promise<Admin> {
  const data = await request<Admin & { token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  setStoredToken(data.token)
  return { name: data.name, email: data.email }
}

export async function logout(): Promise<void> {
  try {
    await request('/api/auth/logout', { method: 'POST' })
  } finally {
    // Clear the token even if the request itself fails -- logging out
    // locally should never be blocked by a flaky network call.
    setStoredToken(null)
  }
}

export function getCurrentAdmin(): Promise<Admin> {
  return request('/api/auth/me')
}

// --- Admin: nominations ---

export function getNominations(params: { status?: string; category_id?: number } = {}): Promise<Nomination[]> {
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.category_id) query.set('category_id', String(params.category_id))
  const queryString = query.toString()
  return request(`/api/nominations${queryString ? `?${queryString}` : ''}`)
}

export function approveNomination(id: number): Promise<Nominee> {
  return request(`/api/nominations/${id}/approve`, { method: 'POST' })
}

export function rejectNomination(id: number, reason: string): Promise<Nomination> {
  return request(`/api/nominations/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

export function mergeNomination(id: number, nomineeId: number): Promise<Nomination> {
  return request(`/api/nominations/${id}/merge`, {
    method: 'POST',
    body: JSON.stringify({ nominee_id: nomineeId }),
  })
}

// --- Admin: nominees ---

export function getNominee(id: number): Promise<Nominee> {
  return request(`/api/nominees/${id}`)
}

export function updateNominee(id: number, input: { full_name?: string; phone?: string }): Promise<Nominee> {
  return request(`/api/nominees/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function deactivateNominee(id: number, reason: string): Promise<Nominee> {
  return request(`/api/nominees/${id}/deactivate`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

// --- Rankings (public) ---

export interface RankingNominee {
  rank: number
  code: string
  full_name: string
  // Present only when the server has vote counts turned on for the
  // public page (rankings_show_counts) -- absent otherwise. Never
  // computed, estimated or defaulted on the frontend: a missing key
  // means no count is shown for that nominee, full stop.
  votes?: number
  // Present only when show_levels is true AND the nominee's category is
  // levels_ready -- an integer 0-20, how close this nominee is to its
  // category leader. Never shown as a number on the public page, only
  // translated into a standing bar width and a text label.
  level?: number
}

export interface RankingCategory {
  id: number
  name: string
  // Present only when show_levels is true. Standing bars for this
  // category's nominees only render once this is true.
  levels_ready?: boolean
  nominees: RankingNominee[]
}

export type RankingsResponse =
  | { visible: true; generated_at: string; show_counts: boolean; show_levels: boolean; categories: RankingCategory[] }
  | { visible: false; message: string }

export function getRankings(): Promise<RankingsResponse> {
  return request('/api/rankings')
}

// --- Admin: tallies ---

export interface TallyNominee {
  rank: number
  code: string
  full_name: string
  is_active: boolean
  votes: number
  successful_payments: number
}

export interface TallyCategory {
  id: number
  name: string
  is_test: boolean
  is_active: boolean
  total_votes: number
  successful_payments: number
  // Pre-formatted display text (e.g. "GH₵12.50"), same as VotingStatus.vote_fee_display --
  // never reparsed or recalculated on the frontend.
  vote_amount_cedis: string
  nominees: TallyNominee[]
}

export interface TalliesIntegrity {
  success_transactions_without_vote: number
  votes_without_success_transaction: number
  amount_mismatch_count: number
  integrity_ok: boolean
}

export interface AdminTallies {
  categories: TallyCategory[]
  totals: {
    total_votes: number
    successful_payments: number
    vote_amount_cedis: string
    unconfirmed: { count: number; amount_cedis: string }
  }
  integrity: TalliesIntegrity
}

export function getAdminTallies(includeTest: boolean): Promise<AdminTallies> {
  return request(`/api/admin/tallies?include_test=${includeTest ? '1' : '0'}`)
}

// --- Admin: ranking settings ---

export interface RankingSettings {
  rankings_visible: boolean
  rankings_show_counts: boolean
  rankings_show_levels: boolean
}

export function getRankingSettings(): Promise<RankingSettings> {
  return request('/api/admin/ranking-settings')
}

export function updateRankingSettings(input: {
  rankings_visible?: boolean
  rankings_show_counts?: boolean
  rankings_show_levels?: boolean
}): Promise<RankingSettings> {
  return request('/api/admin/ranking-settings', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// --- Admin: audit log ---

export function getAuditLog(action?: string): Promise<AuditLogEntry[]> {
  const query = action ? `?action=${encodeURIComponent(action)}` : ''
  return request(`/api/audit-log${query}`)
}
