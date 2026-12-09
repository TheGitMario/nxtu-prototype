import type { AccountAccess, LegacyAccountRole, Person, ScopedGrant } from '../types.ts'

export type PermissionSubject = Pick<AccountAccess, 'uid'> & Partial<AccountAccess> & Pick<Person, 'roles'>

function accountType(account: PermissionSubject | undefined) {
  if (!account || account.status === 'disabled' || account.roles?.includes('guest')) return 'visitor'
  return account.accountType ?? (account.roles?.includes('candidate') ? 'candidate' :
    account.roles?.some(role => role === 'member' || role === 'admin' || role === 'vault_team' || role === 'space_maker') ? 'member' : 'visitor')
}

function hasGrant(account: PermissionSubject | undefined, kind: ScopedGrant['kind']) {
  if (accountType(account) !== 'member' || !account) return false
  if (account.roles && !account.roles.includes(kind as LegacyAccountRole)) return false
  return account.grants?.some(grant => grant.kind === kind) ?? account.roles?.includes(kind as LegacyAccountRole) ?? false
}

export const isSpaceMaker = (account: PermissionSubject | undefined) => accountType(account) === 'member' &&
  (account?.grants?.some(grant => grant.kind === 'space_maker') ?? account?.roles?.includes('space_maker') ?? false)
export const isAdministrator = (account: PermissionSubject | undefined) => hasGrant(account, 'admin') && !isSpaceMaker(account)
export const canAccessCommunityData = (account: PermissionSubject | undefined) => accountType(account) === 'member' && !isSpaceMaker(account)
export const canIssueXCoins = isAdministrator
export const canManageInviteCodes = (account: PermissionSubject | undefined) => isAdministrator(account) || (hasGrant(account, 'recruiter') && !isSpaceMaker(account))
export const canFulfillVaultOrders = (account: PermissionSubject | undefined) => hasGrant(account, 'vault_team') && !isSpaceMaker(account)
export const canAccessCandidateArea = (account: PermissionSubject | undefined, candidateUid?: string) =>
  accountType(account) === 'candidate' && (candidateUid === undefined || account?.uid === candidateUid)

export const isWizard = (account: PermissionSubject | undefined) => canAccessCommunityData(account) && hasGrant(account, 'wizard')
export const canManageRecruiting = (account: PermissionSubject | undefined) =>
  isAdministrator(account) || (canAccessCommunityData(account) && hasGrant(account, 'recruiter'))
export const canSeeCoinValue = (account: PermissionSubject | undefined) =>
  isAdministrator(account) && !!account?.grants?.some(grant => grant.kind === 'admin' && grant.superadmin)
export const canReferSomeone = canAccessCommunityData
export const canManageClients = isAdministrator
export const canSwitchHouse = isAdministrator
export const canGrantAchievement = isAdministrator
export const canAddEvent = isAdministrator

/** Candidate sessions also require a matching, unexpired recruiting record. */
export function canViewCandidatePages(account: PermissionSubject | undefined, access: { uid: string; endsAt: string; ended?: boolean }, now: number) {
  return canAccessCandidateArea(account, access.uid) &&
    !access.ended && Date.parse(access.endsAt) > now
}

export function canSeeNewcomer(account: PermissionSubject | undefined, assignedWizardUid: string | undefined) {
  return isAdministrator(account) || (isWizard(account) && !!account && account.uid === assignedWizardUid)
}

export function canReadItems(account: PermissionSubject | undefined, ownerUid: string) {
  return isAdministrator(account) || (canAccessCommunityData(account) && account?.uid === ownerUid)
}

export type PrivateDetailsAccess = 'owner' | 'staff' | 'fulfilment' | 'none'
export function privateDetailsAccess(account: PermissionSubject | undefined, ownerUid: string): PrivateDetailsAccess {
  if (!canAccessCommunityData(account)) return 'none'
  if (account?.uid === ownerUid) return 'owner'
  if (isAdministrator(account) || isWizard(account)) return 'staff'
  if (canFulfillVaultOrders(account)) return 'fulfilment'
  return 'none'
}

export function canCreateSpace(account: PermissionSubject | undefined, scope: { kind: 'live' } | { kind: 'sandbox'; id: string } = { kind: 'live' }) {
  if (scope.kind === 'live') return isAdministrator(account)
  return isSpaceMaker(account) && (account?.grants?.some(grant => grant.kind === 'space_maker' && grant.sandboxId === scope.id) ?? false)
}

export function canOperateExistingSpace(account: PermissionSubject | undefined, spaceId: string) {
  return isAdministrator(account) || (!isSpaceMaker(account) && hasGrant(account, 'wizard') &&
    !!account?.grants?.some(grant => grant.kind === 'wizard' && grant.spaceIds.includes(spaceId)))
}
