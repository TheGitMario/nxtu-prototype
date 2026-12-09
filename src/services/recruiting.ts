import { canManageRecruiting, canReferSomeone, canViewCandidatePages, type PermissionSubject } from './permissions.ts'

const DAY = 86_400_000
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const candidateStages = ['Applied', 'Intro call', 'Technical interview', 'Client interview', 'Offer'] as const
export const referralStages = ['Sent', 'Talking', 'Interviewing', 'Hired', 'Not this time'] as const
export type CandidateStage = typeof candidateStages[number]
export type ReferralStage = typeof referralStages[number]
export interface CandidateRecord {
  uid: string; name: string; email: string; role: string; recruiterUid: string; stage: CandidateStage
  endsAt: string; ended?: boolean; signedIn?: boolean; hired?: boolean
  nextStep?: { title: string; startsAt: string; duration: number; with: string }
}
export interface ReferralRecord {
  id: string; referrerUid: string; name: string; email: string; role: string; url?: string; note: string
  stage: ReferralStage; at: string; consentAt: string
}
interface SignInLink { token: string; uid: string; expiresAt: number; used: boolean }
export interface RecruitingState { candidates: CandidateRecord[]; referrals: ReferralRecord[]; links: SignInLink[] }
type Result<T> = { ok: true; data: T; state: RecruitingState } | { ok: false; error: string }
export const demoRecruiting = (now = Date.now()): RecruitingState => ({
  candidates: [{ uid:'demo-candidate-lena', name:'Lena Hoffmann', email:'lena.hoffmann@candidate.example', role:'Python Engineer', recruiterUid:'demo-diego',
    endsAt:new Date(now + 30 * DAY).toISOString(), stage:'Technical interview', signedIn:true,
    nextStep:{ title:'Technical interview', startsAt:'2026-12-11T15:00:00Z', duration:60, with:'Lucas, senior engineer at X-Team' } }],
  referrals: [
    {id:'demo-referral-joana',referrerUid:'demo-lucia',name:'Joana Pereira',email:'joana.pereira@email.example',role:'Senior React Native Engineer',
      note:'We shipped two apps together. Great with React Native and calm under pressure.',stage:'Sent',at:'2026-12-03T12:00:00Z',consentAt:'2026-12-03T12:00:00Z'},
    {id:'demo-referral-marco',referrerUid:'demo-rafa',name:'Marco Rossi',email:'marco.rossi@email.example',role:'Python Data Engineer',
      note:'We worked on a data platform together.',stage:'Talking',at:'2026-12-02T12:00:00Z',consentAt:'2026-12-02T12:00:00Z'},
  ], links: [],
})

export function candidateFor(state: RecruitingState, account: PermissionSubject, now = Date.now()) {
  const record = state.candidates.find(row => row.uid === account.uid)
  return record && !record.hired && canViewCandidatePages(account, record, now) ? record : undefined
}
export function sendCandidateLink(state: RecruitingState, email: string, now: number, token: string) {
  const record = state.candidates.find(row => row.email === email.trim().toLowerCase() && !row.ended && !row.hired && Date.parse(row.endsAt) > now)
  if (!record) return state
  return { ...state, links: [...state.links.filter(link => link.uid !== record.uid), { uid: record.uid, token, expiresAt: now + DAY, used: false }] }
}
export function redeemCandidateLink(state: RecruitingState, token: string, now: number): Result<CandidateRecord> {
  const link = state.links.find(row => row.token === token && !row.used && row.expiresAt > now)
  const record = state.candidates.find(row => row.uid === link?.uid && !row.ended && !row.hired && Date.parse(row.endsAt) > now)
  if (!link || !record) return { ok:false, error:'That link expired or was already used.' }
  const data = { ...record, signedIn:true }
  return { ok:true, data, state:{ ...state, links:state.links.map(row => row.token === token ? {...row, used:true} : row),
    candidates:state.candidates.map(row => row.uid === record.uid ? data : row) } }
}
export function recruitingCandidates(state: RecruitingState, actor: PermissionSubject) {
  return canManageRecruiting(actor) ? state.candidates : []
}
export function addCandidate(state: RecruitingState, actor: PermissionSubject, input: Pick<CandidateRecord,'name'|'email'|'role'>, uid: string, now: number, token: string): Result<CandidateRecord> {
  if (!canManageRecruiting(actor)) return { ok:false, error:'Recruiting access is required.' }
  const email = input.email.trim().toLowerCase()
  if (!input.name.trim() || !emailPattern.test(email) || email.length > 254) return { ok:false, error:'Enter a name and a valid email address.' }
  if (state.candidates.some(row => row.email === email || row.uid === uid)) return { ok:false, error:'A candidate with this email already exists.' }
  const data: CandidateRecord = { uid, recruiterUid:actor.uid, name:input.name.trim(), email, role:input.role.trim(), stage:'Applied', endsAt:new Date(now + 30 * DAY).toISOString() }
  return { ok:true, data, state:sendCandidateLink({ ...state,candidates:[...state.candidates,data] },email,now,token) }
}
export type CandidateAction = { kind:'extend'|'end'|'resend' } | { kind:'hire'; memberUid?:string } | { kind:'edit'; stage:CandidateStage; nextStep:CandidateRecord['nextStep'] }
export function updateCandidate(state: RecruitingState, actor: PermissionSubject, uid: string, action: CandidateAction, now: number, token: string): Result<CandidateRecord> {
  if (!canManageRecruiting(actor)) return { ok:false, error:'Recruiting access is required.' }
  const record = state.candidates.find(row => row.uid === uid)
  if (!record || record.hired) return { ok:false, error:'This candidate is unavailable.' }
  let data = record
  switch (action.kind) {
    case 'extend': data = { ...data, ended:false, endsAt:new Date(Math.max(Date.parse(record.endsAt),now) + 30 * DAY).toISOString() }; break
    case 'end': data = { ...data, ended:true }; break
    case 'hire': data = { ...data, hired:true, ended:true }; break
    case 'resend':
      if (record.ended || Date.parse(record.endsAt) <= now) return { ok:false, error:'Extend access before sending another link.' }
      return { ok:true, data, state:sendCandidateLink(state,record.email,now,token) }
    case 'edit':
      if (!candidateStages.includes(action.stage) || (action.nextStep && (!Number.isFinite(Date.parse(action.nextStep.startsAt)) || !action.nextStep.title.trim() || action.nextStep.duration < 1))) return { ok:false, error:'Choose a stage and enter a valid next step.' }
      data = { ...data, stage:action.stage, nextStep:action.nextStep }
  }
  return { ok:true, data, state:{ ...state, candidates:state.candidates.map(row => row.uid === uid ? data : row),
    links:data.ended ? state.links.filter(link => link.uid !== uid) : state.links } }
}

interface ReferralInput { name: string; email: string; role: string; url: string; note: string; consent: boolean }
export function submitReferral(state: RecruitingState, actor: PermissionSubject, input: ReferralInput, id: string, now: number): Result<ReferralRecord> {
  if (!canReferSomeone(actor)) return { ok:false, error:'Sign in as an X-Teamer to refer someone.' }
  const email = input.email.trim().toLowerCase(), name = input.name.trim(), note = input.note.trim()
  if (!input.consent) return { ok:false, error:'Confirm they agreed to be contacted.' }
  if (!name || !emailPattern.test(email) || !note || (input.url && !/^https:\/\/(?:www\.)?(?:linkedin\.com|github\.com)\//i.test(input.url))) return { ok:false, error:'Check their name, email, profile link and how you know them.' }
  if (state.referrals.some(row => row.id === id)) return { ok:false, error:'This referral was already received.' }
  const at = new Date(now).toISOString()
  const data: ReferralRecord = { id, referrerUid:actor.uid, name, email, role:input.role, url:input.url || undefined, note, stage:'Sent', at, consentAt:at }
  return { ok:true,data,state:{ ...state, referrals:[...state.referrals,data] } }
}
export function referralsFor(state: RecruitingState, actor: PermissionSubject) {
  if (!canReferSomeone(actor)) return []
  return state.referrals.filter(row => row.referrerUid === actor.uid).map(({ id,name,role,stage,at }) => ({ id,name,role,stage,at }))
}
export function stageReferral(state: RecruitingState, actor: PermissionSubject, id: string, stage: ReferralStage): Result<ReferralRecord> {
  if (!canManageRecruiting(actor)) return { ok:false,error:'Recruiting access is required.' }
  const row = state.referrals.find(row => row.id === id)
  if (!row || !referralStages.includes(stage)) return { ok:false,error:'Referral unavailable.' }
  const data = {...row, stage}
  return {ok:true,data,state:{...state,referrals:state.referrals.map(row => row.id === id ? data : row)}}
}
