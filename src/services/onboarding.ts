export type WelcomeCase = 'new' | 'xtu' | 'hired'
type BuiltInWelcomeStep = 'arrival' | 'consent' | 'identity' | 'private' | 'tags' | 'house' | 'card'
export type WelcomeStep = BuiltInWelcomeStep | `custom-${string}`
export type WelcomeStepContent = { headline?:string; text?:string; picture?:string; button?:string }
export interface WelcomeVersion {
  id: number; steps: WelcomeStep[]; reward: number; content?: Partial<Record<WelcomeStep,WelcomeStepContent>>
}
export interface WelcomeProgress {
  version: WelcomeVersion; case: WelcomeCase; completed: WelcomeStep[]; finished?: boolean
  answers: { slack?: boolean; calendar?: boolean; noticeAt?: string; helps?: string; into?: string; birthday?: string; house?: string; announce?: boolean; copyHeadStart?: boolean }
  wizardUid: string; booking?: string
}
export const defaultWelcome: WelcomeVersion = { id:1, steps:['arrival','consent','identity','private','tags','house','card'], reward:100 }
export const welcomeTitles: Record<BuiltInWelcomeStep,string> = { arrival:'Arrival', consent:'Before we start', identity:'Is this you?', private:'Your private details', tags:'Make your mark', house:'Find your House', card:'Your card' }
export const welcomeTitle = (step:WelcomeStep) => welcomeTitles[step as BuiltInWelcomeStep] ?? 'New step'
export function welcomeSteps(version: WelcomeVersion, source: WelcomeCase) {
  return version.steps.filter(step => source === 'xtu' ? step !== 'house' && step !== 'tags' : step !== 'private')
}
export const welcomeCases = { new:'New X-Teamer', xtu:'From XTU', hired:'Hired candidate' }
export const newcomerAssignments = [
  { uid:'demo-eugenia', wizardUid:'demo-rafa', case:'new' },
  { uid:'demo-lucia', wizardUid:'demo-rafa', case:'xtu' },
] as const
