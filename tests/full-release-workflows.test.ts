import assert from 'node:assert/strict'
import test from 'node:test'
import { demoCandidate, mockData } from '../src/mock/mockData.ts'
import { addCandidate, candidateFor, demoRecruiting, redeemCandidateLink, referralsFor, sendCandidateLink, stageReferral, submitReferral, updateCandidate } from '../src/services/recruiting.ts'
import { defaultWelcome, welcomeSteps } from '../src/services/onboarding.ts'
import { appPath, readRoute } from '../src/services/routes.ts'

const member = mockData.people.find(person => person.uid === 'demo-lucia')!
const recruiter = mockData.people.find(person => person.uid === 'demo-diego')!
const day = 86_400_000
const now = Date.parse('2026-12-08T12:00:00Z')

test('Recruiting authorizes candidate creation and limits single-use links and accounts separately', () => {
  const state = demoRecruiting(now)
  const input = {name:'A Candidate',email:' CANDIDATE@testing.example ',role:'Engineer'}
  assert.equal(addCandidate(state,member,input,'c2',now,'secret').ok,false)
  const added = addCandidate(state,recruiter,input,'c2',now,'secret')
  assert.ok(added.ok)
  assert.equal(Date.parse(added.data.endsAt),now+30*day)
  assert.equal(added.data.email,'candidate@testing.example')
  assert.equal(sendCandidateLink(added.state,'unknown@testing.example',now,'replacement'),added.state)
  assert.equal(redeemCandidateLink(added.state,'secret',now+day).ok,false)
  const signedIn = redeemCandidateLink(added.state,'secret',now+1)
  assert.ok(signedIn.ok)
  assert.equal(redeemCandidateLink(signedIn.state,'secret',now+2).ok,false)
  assert.equal(candidateFor(signedIn.state,member,now+2),undefined)
  assert.equal(candidateFor(signedIn.state,{...demoCandidate,uid:'c2'},now+2)?.name,'A Candidate')
  const ended = updateCandidate(signedIn.state,recruiter,'c2',{kind:'end'},now+2,'unused')
  assert.ok(ended.ok)
  assert.equal(candidateFor(ended.state,{...demoCandidate,uid:'c2'},now+3),undefined)
  assert.equal(sendCandidateLink(ended.state,added.data.email,now+3,'unused'),ended.state)
})

test('Referral submission requires consent and status reads withhold the recruiting details', () => {
  const state = demoRecruiting(now)
  const input = {name:'Example Person',email:'person@testing.example',role:'Engineer',url:'https://github.com/example',note:'Internal referral note.',consent:false}
  assert.equal(submitReferral(state,member,input,'ref',now).ok,false)
  const sent = submitReferral(state,member,{...input,consent:true},'ref',now)
  assert.ok(sent.ok)
  assert.equal(stageReferral(sent.state,member,'ref','Hired').ok,false)
  const hired = stageReferral(sent.state,recruiter,'ref','Hired')
  assert.ok(hired.ok)
  assert.deepEqual(referralsFor(hired.state,member).filter(row => row.id==='ref'),[{id:'ref',name:input.name,role:input.role,stage:'Hired',at:new Date(now).toISOString()}])
  assert.deepEqual(referralsFor(hired.state,demoCandidate),[])
})

test('Welcome case steps and Full Release URLs remain scoped', () => {
  assert.equal(welcomeSteps(defaultWelcome,'new').length,6)
  assert.equal(welcomeSteps(defaultWelcome,'hired').length,6)
  assert.deepEqual(welcomeSteps(defaultWelcome,'xtu'),['arrival','consent','identity','private','card'])
  for (const base of ['/','/nxtu-prototype/']) {
    assert.deepEqual(readRoute(appPath('/candidate/ready',base),base),{kind:'candidate-page',page:'ready'})
    assert.deepEqual(readRoute(appPath('/admin/onboarding',base),base),{kind:'screen',screen:'admin'})
    assert.deepEqual(readRoute(appPath('/items/ledger',base),base),{kind:'screen',screen:'itemLedger'})
    assert.deepEqual(readRoute(appPath('/orders',base),base),{kind:'screen',screen:'orders'})
    assert.deepEqual(readRoute(appPath('/admin/unknown',base),base),{kind:'not-found'})
  }
})

test('onboarding counts six pieces for a new X-Teamer and five from XTU, without Arrival', async () => {
  const { welcomePieces, piecesDone, houseLean, newcomerFirstSteps } = await import('../src/services/onboarding.ts')
  assert.deepEqual(welcomePieces(welcomeSteps(defaultWelcome,'new')),['consent','identity','tags','house','card','wizard'])
  assert.equal(welcomePieces(welcomeSteps(defaultWelcome,'xtu')).length,5)
  const progress = { version:defaultWelcome, case:'new' as const, completed:['arrival','consent'] as const, answers:{}, wizardUid:'demo-rafa' }
  const steps = welcomeSteps(defaultWelcome,'new')
  assert.equal(piecesDone({...progress,completed:[...progress.completed]},steps),1)
  assert.equal(piecesDone({...progress,completed:[...steps],metWizard:true},steps),5)
  assert.equal(piecesDone({...progress,completed:[...steps],booking:'2026-12-14T13:00:00Z'},steps),6)
  assert.deepEqual(houseLean([]),{ counts:[0,0,0,0], suggested:undefined })
  assert.equal(houseLean([1,0,1]).suggested,'Forge')
  const first = newcomerFirstSteps({...progress,completed:[...steps],finished:true},'Rafa',{})
  assert.deepEqual(first.map(step => [step.label,step.done]),[['Make your mark',true],['Meet your Wizard',true],['Book your call with Rafa',false],['Join the New at X-Team call',false],['Say hi in the feed',false]])
})
