/** Shared destinations for the desktop rail and mobile Hub. */
export const quickLinks = [
  { label: 'People Portal', target: 'https://people.x-team.com/login' },
  { label: 'Unleash', target: 'https://unleash.x-team.com/' },
  { label: 'Handbook', target: 'https://handbook.x-team.com/' },
  { label: 'Service Desk', target: 'https://x-team-internal.atlassian.net/servicedesk/customer/portals' },
].map(link => ({ ...link, kind: 'external' as const, simulated: false }))
