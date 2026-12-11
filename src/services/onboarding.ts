export type WelcomeCase = 'new' | 'xtu' | 'hired'
type BuiltInWelcomeStep = 'arrival' | 'consent' | 'identity' | 'private' | 'tags' | 'house' | 'card'
export type WelcomeStep = BuiltInWelcomeStep | `custom-${string}`
export type WelcomeStepContent = { headline?:string; text?:string; picture?:string; button?:string }
export interface WelcomeVersion {
  id: number; steps: WelcomeStep[]; reward: number; content?: Partial<Record<WelcomeStep,WelcomeStepContent>>
}
export type CardColour = 'violet' | 'gold' | 'green' | 'coral' | 'blue'
export const cardColours: Record<CardColour,string> = { violet:'#7B3BF0', gold:'#F5C542', green:'#3DD68C', coral:'#FF7A6B', blue:'#4FB3FF' }
export interface WelcomeProgress {
  version: WelcomeVersion; case: WelcomeCase; completed: WelcomeStep[]; finished?: boolean
  answers: { slack?: boolean; calendar?: boolean; weeklyEmail?: boolean; noticeAt?: string; helps?: string; into?: string; birthday?: string; house?: string
    announce?: boolean; copyHeadStart?: boolean; cardColour?: CardColour; timeZone?: string
    /** A photo picked during onboarding, as an image data URL. */
    photo?: string
    /** Corrections to the HR record made on Is this you? */
    role?: string; city?: string }
  wizardUid: string; booking?: string
  /** Set when the newcomer reaches the Wizard step: the sixth piece lights up then, booked or not. */
  metWizard?: boolean
}
export const defaultWelcome: WelcomeVersion = { id:1, steps:['arrival','consent','identity','private','tags','house','card'], reward:100 }
export const welcomeTitles: Record<BuiltInWelcomeStep,string> = { arrival:'Arrival', consent:'Before we start', identity:'Is this you?', private:'Your private details', tags:'Make your mark', house:'Find your House', card:'Your card' }
export const welcomeTitle = (step:WelcomeStep) => welcomeTitles[step as BuiltInWelcomeStep] ?? 'New step'
export function welcomeSteps(version: WelcomeVersion, source: WelcomeCase) {
  return version.steps.filter(step => source === 'xtu' ? step !== 'house' && step !== 'tags' : step !== 'private')
}

/**
 * The card meter. Every step after Arrival is a piece, then the Wizard.
 * A new X-Teamer has six: Notice, Details, Tags, House, Card, Wizard. Someone from XTU has five.
 */
export type WelcomePiece = WelcomeStep | 'wizard'
export const pieceLabels: Record<string,string> = { consent:'Notice', identity:'Details', private:'Private', tags:'Tags', house:'House', card:'Card', wizard:'Wizard' }
export const pieceLabel = (piece:WelcomePiece, version?:WelcomeVersion) => pieceLabels[piece] ?? version?.content?.[piece as WelcomeStep]?.headline ?? 'Step'
export function welcomePieces(steps: WelcomeStep[]): WelcomePiece[] {
  return [...steps.filter(step => step !== 'arrival'), 'wizard']
}
export function piecesDone(progress: WelcomeProgress, steps: WelcomeStep[]) {
  const done = steps.filter(step => step !== 'arrival' && progress.completed.includes(step)).length
  return done + (progress.booking || progress.finished ? 1 : 0)
}

/** The step's kicker on desktop. */
export const welcomeKickers: Record<string,string> = { consent:'Notice', identity:'Details', private:'Details', tags:'Tags', house:'House', card:'Your X-Teamer card' }

/** Fictional tag suggestions with how many X-Teamers use each. */
export const tagSuggestions = {
  helps: [['Figma',14],['UX research',8],['Design systems',6],['Prototyping',5]] as [string,number][],
  into: [['Football',12],['Coffee',9],['Reading',7],['Hiking',6]] as [string,number][],
}
export const tagCounts: Record<string,number> = { Drawing:12, 'Product design':9, Accessibility:7,
  ...Object.fromEntries([...tagSuggestions.helps,...tagSuggestions.into]) }
export const splitTags = (text?: string) => (text ?? '').split(',').map(tag => tag.trim()).filter(Boolean)

/** The four Houses, in the order the House answers point to them. */
export const welcomeHouses = [
  { name:'Chronos', motto:'Time is on our side', members:58 },
  { name:'Forge', motto:'Built, not born', members:61 },
  { name:'Quantum', motto:'Every outcome, at once', members:55 },
  { name:'Tachyon', motto:'Where energy becomes light', members:60 },
]
/** Each answer leans toward the House at the same position. The House with the most answers is suggested. */
export function houseLean(answers: number[]) {
  const counts = welcomeHouses.map((_,index) => answers.filter(answer => answer === index).length)
  const top = Math.max(...counts)
  const suggested = top ? welcomeHouses[answers.find(answer => counts[answer] === top)!].name : undefined
  return { counts, suggested }
}

export interface NewcomerStepState { key: 'mark' | 'wizard' | 'book' | 'call' | 'hello'; label: string; done: boolean }
/** The five first steps on the Feed after onboarding. */
export function newcomerFirstSteps(progress: WelcomeProgress | undefined, wizardName: string, extra: { call?: boolean; hello?: boolean }): NewcomerStepState[] {
  return [
    { key:'mark', label:'Make your mark', done:!!progress?.completed.includes('tags') || !!progress?.finished },
    { key:'wizard', label:'Meet your Wizard', done:!!(progress?.metWizard || progress?.finished) },
    { key:'book', label:`Book your call with ${wizardName}`, done:!!progress?.booking },
    { key:'call', label:'Join the New at X-Team call', done:!!extra.call },
    { key:'hello', label:'Say hi in the feed', done:!!extra.hello },
  ]
}

export const welcomeCases = { new:'New X-Teamer', xtu:'From XTU', hired:'Hired candidate' }
export const newcomerAssignments = [
  { uid:'demo-eugenia', wizardUid:'demo-rafa', case:'new' },
  { uid:'demo-lucia', wizardUid:'demo-rafa', case:'xtu' },
] as const
