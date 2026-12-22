import { avatarAssetFor } from '../services/avatarAssets.ts'
import { quickLinks } from '../services/quickLinks.ts'
import type { Balance, Banner, CalendarEvent, Group, ItemDefinition, SpaceSubmission, Person, Post, PreviewRole, Profile, Reply, ThanksJoin, Trophy, InboxItem, TrophyAward, Preferences, SpaceDefinition } from '../types.ts'
// Strictly fictional fixtures. No member exports, live records or real portraits.
export const fictionalRoster = [
  {
    "key": "mateo",
    "displayName": "Mateo Alvarez",
    "roleTitle": "Staff Backend Engineer",
    "city": "Medellín",
    "timeZone": "America/Bogota",
    "house": "Tachyon",
    "helpsWith": [
      "Go",
      "Postgres",
      "Distributed Systems"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "klara",
    "displayName": "Klara Lindqvist",
    "roleTitle": "Senior Product Designer",
    "city": "Stockholm",
    "timeZone": "Europe/Stockholm",
    "house": "Quantum",
    "helpsWith": [
      "Design Systems",
      "Figma",
      "Accessibility"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "kenji",
    "displayName": "Kenji Takahashi",
    "roleTitle": "Platform Engineer",
    "city": "Tokyo",
    "timeZone": "Asia/Tokyo",
    "house": "Chronos",
    "helpsWith": [
      "Kubernetes",
      "Terraform",
      "Rust"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "amara",
    "displayName": "Amara Okafor",
    "roleTitle": "Engineering Manager",
    "city": "Lagos",
    "timeZone": "Africa/Lagos",
    "house": "Tachyon",
    "helpsWith": [
      "Mentorship",
      "Agile",
      "Node.js"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "sofia",
    "displayName": "Sofia Rossi",
    "roleTitle": "Frontend Engineer",
    "city": "Milan",
    "timeZone": "Europe/Rome",
    "house": "Quantum",
    "helpsWith": [
      "React",
      "TypeScript",
      "CSS Animation"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "diego-morales",
    "displayName": "Diego Morales",
    "roleTitle": "Mobile Engineer iOS",
    "city": "Mexico City",
    "timeZone": "America/Mexico_City",
    "house": "Forge",
    "helpsWith": [
      "Swift",
      "SwiftUI",
      "CoreData"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "hannah",
    "displayName": "Hannah Novak",
    "roleTitle": "QA Automation Lead",
    "city": "Prague",
    "timeZone": "Europe/Prague",
    "house": "Chronos",
    "helpsWith": [
      "Playwright",
      "Cypress",
      "CI/CD"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "tariq",
    "displayName": "Tariq Al-Mansoor",
    "roleTitle": "Cloud Security Engineer",
    "city": "Amman",
    "timeZone": "Asia/Amman",
    "house": "Forge",
    "helpsWith": [
      "AWS",
      "AppSec",
      "Zero Trust"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "beatriz",
    "displayName": "Beatriz Costa",
    "roleTitle": "Data Engineer",
    "city": "Curitiba",
    "timeZone": "America/Sao_Paulo",
    "house": "Tachyon",
    "helpsWith": [
      "Python",
      "dbt",
      "Snowflake"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "liam",
    "displayName": "Liam O'Connor",
    "roleTitle": "Full-Stack Developer",
    "city": "Dublin",
    "timeZone": "Europe/Dublin",
    "house": "Quantum",
    "helpsWith": [
      "Next.js",
      "GraphQL",
      "Prisma"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "nadia-benali",
    "displayName": "Nadia Benali",
    "roleTitle": "UX Researcher",
    "city": "Casablanca",
    "timeZone": "Africa/Casablanca",
    "house": "Chronos",
    "helpsWith": [
      "User Interviews",
      "Prototyping",
      "IA"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "viktor",
    "displayName": "Viktor Petrov",
    "roleTitle": "DevOps Engineer",
    "city": "Sofia",
    "timeZone": "Europe/Sofia",
    "house": "Forge",
    "helpsWith": [
      "Docker",
      "GitHub Actions",
      "Linux"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "mei-ling",
    "displayName": "Mei-Ling Chen",
    "roleTitle": "Machine Learning Engineer",
    "city": "Taipei",
    "timeZone": "Asia/Taipei",
    "house": "Tachyon",
    "helpsWith": [
      "PyTorch",
      "LLMs",
      "Python"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "lucas",
    "displayName": "Lucas Ferreira",
    "roleTitle": "Senior Android Engineer",
    "city": "São Paulo",
    "timeZone": "America/Sao_Paulo",
    "house": "Quantum",
    "helpsWith": [
      "Kotlin",
      "Jetpack Compose",
      "Firebase"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "ananya",
    "displayName": "Ananya Deshmukh",
    "roleTitle": "Technical Writer",
    "city": "Bengaluru",
    "timeZone": "Asia/Kolkata",
    "house": "Chronos",
    "helpsWith": [
      "API Docs",
      "Markdown",
      "DevRel"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "samir",
    "displayName": "Samir Haddad",
    "roleTitle": "Solutions Architect",
    "city": "Montreal",
    "timeZone": "America/Toronto",
    "house": "Forge",
    "helpsWith": [
      "System Design",
      "Microservices",
      "GCP"
    ],
    "buddyVolunteer": true
  },
  {
    "key": "freja",
    "displayName": "Freja Sørensen",
    "roleTitle": "Creative Technologist",
    "city": "Copenhagen",
    "timeZone": "Europe/Copenhagen",
    "house": "Quantum",
    "helpsWith": [
      "WebGL",
      "Three.js",
      "Pixel Art"
    ],
    "buddyVolunteer": false
  },
  {
    "key": "gabe",
    "displayName": "Gabe Kowalski",
    "roleTitle": "Site Reliability Engineer",
    "city": "Kraków",
    "timeZone": "Europe/Warsaw",
    "house": "Chronos",
    "helpsWith": [
      "Observability",
      "Grafana",
      "Go"
    ],
    "buddyVolunteer": false
  }
]

export const people: Person[] = [
  ['lucia', 'Lucía Martín'], ['nadia', 'Nadia Khan'], ['rafa', 'Rafa Alves'],
  ['teo', 'Teo Benítez'], ['kwame', 'Kwame Owusu'], ['priya', 'Priya Rao'],
  ['ana', 'Ana Silva'], ['eugenia', 'Eugenia Sosa'], ['diego', 'Diego Ibarra'], ['vault', 'Vault Demo'],
].map<Person>(([key, displayName]) => ({ uid: `demo-${key}`, displayName,
  accountType: 'member',
  grants: key === 'ana' ? [{ kind: 'admin', superadmin: true }] : key === 'vault' ? [{ kind: 'vault_team' }]
    : key === 'rafa' ? [{ kind: 'wizard', spaceIds: ['vault', 'xforest'] }] : key === 'diego' ? [{ kind: 'recruiter' }] : [],
  newcomer: key === 'eugenia', groupManager: key === 'kwame', avatarAssetId: avatarAssetFor(`demo-${key}`) }))
people.push(...fictionalRoster.map(p => ({ uid: `demo-${p.key}`, displayName: p.displayName, accountType: 'member' as const, grants: [], newcomer: false, groupManager: false, avatarAssetId: avatarAssetFor(`demo-${p.key}`) })))
// One fictional pairing for the Secret Santa shipping preview.
export const santaShippingAssignment = { recipientUid:'demo-lucia', santaUid:'demo-priya', organizerUid:'demo-ana' }
export const spaceMaker: Person = {
  uid: 'demo-space-maker', displayName: 'Space Maker', accountType: 'member',
  grants: [{ kind: 'space_maker', sandboxId: 'demo-sandbox' }], newcomer: false, groupManager: false, avatarAssetId: null,
}
export const publicVisitor: Person = {
  uid: 'public-visitor', displayName: 'Public Visitor', accountType: 'visitor',
  grants: [], newcomer: false, groupManager: false, avatarAssetId: null,
}
export const demoCandidate: Person = {
  uid: 'demo-candidate-lena', displayName: 'Lena Hoffmann', accountType: 'candidate',
  grants: [], newcomer: false, groupManager: false, avatarAssetId: null,
}
export const previewPersonas: Record<PreviewRole, string> = {
  'Public Visitor': publicVisitor.uid, Member: 'demo-lucia', Newcomer: 'demo-eugenia',
  Wizard: 'demo-rafa', Recruiter: 'demo-diego', 'Vault team': 'demo-vault', Candidate: demoCandidate.uid, 'Space Maker': spaceMaker.uid, Admin: 'demo-ana',
}
export const startingBalances: Record<string, Balance> = Object.fromEntries(people.map(person => [person.uid, {
  xcoin: person.uid === 'demo-lucia' ? 1550 : person.uid === 'demo-rafa' ? 1000 : 500,
  candy_cane: person.uid === 'demo-lucia' ? 2 : 3, arena_token: person.uid === 'demo-lucia' ? 4 : 0,
}]))
export const itemTypes: ItemDefinition[] = [
  { id: 'xcoin', icon: 'preset:coin', name: 'X-Coins', showInTopBar: true },
  { id: 'candy_cane', icon: 'preset:cane', name: 'Candy canes', showInTopBar: true, type: 'coins', season: 'S13', endsAt: '2027-01-01T00:00:00Z' },
  { id: 'arena_token', icon: 'preset:arena', name: 'Arena tokens', showInTopBar: false },
]
export const storeItems = [
  { id: 'hoodie', name: 'XLBL hoodie', price: 1200, ships: true },
  { id: 'tee', name: 'XLBL tee', price: 600, ships: true },
  { id: 'cap', name: 'Cap', price: 500, ships: true },
  { id: 'mug', name: 'Mug', price: 400, ships: true },
  { id: 'socks', name: 'Socks', price: 300, ships: true },
  { id: 'stickers', name: 'Sticker pack', price: 150, ships: true },
  { id: 'wallpapers', name: 'Phone wallpaper pack', price: 50, ships: false },
]
export { quickLinks }
export const spaces: SpaceDefinition[] = [
  { id: 'vault', name: 'The Vault', opensWith: 'bars_on', available: true, reviewed: true, permissions: { whoIsLooking: true, items: true, postInHome: false }, givePerPersonMax: 0, endsAt: null },
  { id: 'xforest', name: 'XForest', opensWith: 'bars_off', available: true, reviewed: true, permissions: { whoIsLooking: true, items: true, postInHome: false }, givePerPersonMax: 0, endsAt: null },
  ...['X-Academy', 'Secret Santa 2026', 'Arena S13', 'XHQ Live'].map((name, i) => ({ id: `standin-${i}`, name, opensWith: 'bars_on' as const, available: false, reviewed: false, permissions: { whoIsLooking: false, items: false, postInHome: false }, givePerPersonMax: 0, endsAt: null })),
]
// Invented starting forest; totals are always computed from these House counts.
export const forest = { Tachyon:5, Chronos:3, Forge:2, Quantum:2 }
export const treePrice = 200
export const newcomerSteps = [
  { key: 'mark', label: 'Make your mark', line: 'Tags on your card, picked during onboarding.', trigger: 'onboarding_tags' },
  { key: 'wizard', label: 'Meet your Wizard', line: 'Reach the Wizard step in onboarding.', trigger: 'onboarding_wizard' },
  { key: 'book', label: 'Book your call with Rafa', line: 'Pick a time from your Wizard’s free times.', trigger: 'wizard_call_booked' },
  { key: 'call', label: 'Join the New at X-Team call', line: "Say I’m in to the next one.", trigger: 'rsvp_newcomer_call' },
  { key: 'hello', label: 'Say hi in the feed', line: 'Post anything, or reply to someone.', trigger: 'first_home_post_or_reply' },
]
export const newcomer = { uid: 'demo-eugenia', buddyUid: 'demo-rafa', steps: newcomerSteps.map(step => ({ ...step, doneAt: null })) }
export const trophies: Trophy[] = [
  ...[10,25,50,100].map(n => ({ id: `received-${n}`, name: `${n} thanks received`, value: 'servant_heart' as const, kind: 'automatic' as const, metric: 'thanks_received', threshold: n })),
  ...[1,10,50,100].map(n => ({ id: `given-${n}`, name: n === 1 ? 'First thanks given' : `${n} thanks given`, value: 'grateful_mind' as const, kind: 'automatic' as const, metric: 'thanks_given', threshold: n })),
  ...[1,10,25].map(n => ({ id: `challenge-${n}`, name: n === 1 ? 'First challenge' : `${n} challenges taken`, value: 'kmf' as const, kind: 'automatic' as const, metric: 'challenges_taken', threshold: n })),
  { id: 'events-5', name: '5 events attended', value: 'kmf', kind: 'automatic', metric: 'events_attended', threshold: 5 },
  { id: 'lisbon-2026', name: 'Lisbon Outpost 2026', value: 'was_there', kind: 'given', metric: null, threshold: null },
  ...[
    ['arena-s12','Arena S12 · second place'], ['idol-2026','The Idol 2026 · finalist'],
    ['xsummit-2022','X-Summit 2022'], ['xsummit-2026','X-Summit 2026'],
    ...[1,2,3,4,5].map(year => [`anniversary-${year}`,`Year ${year} as a member`]),
    ['outpost-bronze','Outpost Bronze'], ['outpost-silver','Outpost Silver'],
  ].map(([id,name]) => ({ id, name, value:'was_there' as const, kind:'given' as const, metric:null, threshold:null })),
]
export const trophyAwards: Record<string, string[]> = {
  'demo-lucia': ['received-10', 'given-1', 'challenge-1','xsummit-2026','anniversary-1','anniversary-2','anniversary-3','anniversary-4','anniversary-5'],
  'demo-nadia': ['received-10', 'received-25', 'given-1', 'challenge-1', 'challenge-10'],
}
for (const person of people.filter(person => person.uid !== 'demo-lucia').slice(0,22)) {
  trophyAwards[person.uid] = [...(trophyAwards[person.uid] ?? []),'lisbon-2026']
}
export const counters: Record<string, Record<string, number>> = {
  'demo-lucia': { thanksReceived: 23, thanksGiven: 1, challengesTaken: 9, eventsAttended: 0, outposts:5 },
  'demo-nadia': { thanksReceived: 48, thanksGiven: 31, challengesTaken: 10, eventsAttended: 0, outposts:1 },
}
export const orders: import('../types.ts').SpaceOrder[] = [{ id: 'demo-order-tee', uid: 'demo-lucia', spaceId: 'vault', itemLabel: 'XLBL tee', price: 600, status: 'shipped', placedAt: '2026-12-02T12:00:00Z', openingInventory:true, shipTo: ['Lucía Martín', 'Calle Ejemplo, 12', 'Madrid', '28000', 'Spain'] }]
// Home feed seed (version 0.5). Invented people, groups, posts and numbers only.
export const profiles: Profile[] = [
  ['lucia', 'Senior React Native Developer', 'Madrid', 'Tachyon'], ['nadia', 'Mobile Engineer', 'Lagos', 'Quantum'],
  ['rafa', 'Backend Engineer', 'Porto Alegre', 'Chronos'], ['teo', 'Frontend Engineer', 'Bogotá', 'Forge'],
  ['kwame', 'Engineering Lead', 'Accra', 'Tachyon'], ['priya', 'Experiences Designer', 'Pune', 'Chronos'],
  ['ana', 'Community Admin', 'Lisbon', 'Quantum'], ['eugenia', 'Product Designer', 'Montevideo', 'Quantum'],
  ['diego', 'QA Engineer', 'Buenos Aires', 'Forge'], ['vault', 'Vault Team', 'Lisbon', 'Forge'],
].map(([key, roleTitle, city, house], index) => ({ uid: `demo-${key}`, roleTitle, city, house,
  timeZone: ['Europe/Madrid', 'Africa/Lagos', 'America/Sao_Paulo', 'America/Bogota', 'Africa/Accra', 'Asia/Kolkata', 'Europe/Lisbon', 'America/Montevideo', 'America/Argentina/Buenos_Aires', 'Europe/Lisbon'][index],
  xteamerSince: key === 'lucia' ? '2021-03-15' : key === 'nadia' ? '2019-08-15' : index === 7 ? '2026-12-01' : `202${index % 4 + 1}-03-01`,
  helpsWith: [['TypeScript', 'React'], ['Mobile', 'Build pipelines'], ['APIs', 'PostgreSQL'], ['React', 'CSS'], ['Mentoring', 'Architecture'], ['Pixel art', 'Community games'], ['Community', 'Events'], ['Product design', 'Accessibility'], ['Testing', 'Automation'], ['Vault orders']][index],
  into: [['Football', 'Drawing'], ['Coffee', 'Reading'], ['Football', 'Cooking'], ['Reading', 'Drawing'], ['Football', 'Coffee'], ['Drawing', 'Hiking'], ['Coffee', 'Hiking'], ['Drawing', 'Reading'], ['Football', 'Pixel art'], ['Coffee']][index],
}))
profiles.push(...fictionalRoster.map((p, i) => ({ uid: `demo-${p.key}`, roleTitle: p.roleTitle, city: p.city, timeZone: p.timeZone, house: p.house, helpsWith: p.helpsWith, into: ['Coffee', 'Reading', 'Pixel art'].slice(i % 2), xteamerSince: `202${i % 4 + 1}-03-01` })))
export const groups: Group[] = [
  { id:'g-coffee', name:'Coffee break sketches', about:'A tiny November drawing sprint, now complete.', tags:['Drawing','Coffee'], access:'open', lifetime:'until_date', endsAt:'2026-11-30T23:59:00Z', status:'closed', closedHow:'date', memberUids:['demo-rafa','demo-teo'], managerUid:'demo-rafa',hasNewFor:[] },
  { id: 'g-football', tags: ['Football'], name: 'X-Chuteiras', about: 'Weekend football, any level.', access: 'open', lifetime: 'forever', memberUids: ['demo-rafa', 'demo-kwame', 'demo-teo', 'demo-diego'], managerUid: 'demo-kwame', hasNewFor: ['demo-lucia'] },
  { id: 'g-claude', goal: 'Pass the certification exam as a crew.', tags: ['Learning'], name: 'Claude Certified, together', about: 'Pass the exam as a crew.', access: 'open', lifetime: 'until_goal', memberUids: ['demo-nadia', 'demo-priya', 'demo-ana', 'demo-lucia'], managerUid: 'demo-priya', hasNewFor: [] },
  { id: 'g-bookclub', tags: ['Reading'], name: 'Night Shift Book Club', about: 'One short book a month.', access: 'invite_only', lifetime: 'forever', memberUids: ['demo-kwame', 'demo-nadia', 'demo-teo'], managerUid: 'demo-kwame', hasNewFor: ['demo-nadia'] },
  { id: 'g-pixel', endsAt: '2026-12-31T23:59:00Z', tags: ['Pixel art', 'Drawing'], name: 'Pixel Art Club', about: 'Show and tell, every other week.', access: 'open', lifetime: 'until_date', memberUids: ['demo-eugenia', 'demo-diego'], managerUid: 'demo-diego', hasNewFor: ['demo-eugenia'] },
]
groups.forEach((g, i) => { g.memberUids.push(...fictionalRoster.filter((_, j) => j % groups.length === i).map(p => `demo-${p.key}`)) })
// Append after the original roster distribution so every other fictional membership stays intact.
groups.push({ id:'g-lisbon', badge:'LX', name:'Lisbon Outpost 2027', about:'Plans, travel notes and local tips for our fictional Lisbon Outpost in 2027.', tags:['Lisbon','Outposts'], access:'invite_only', lifetime:'until_date', endsAt:'2027-03-31T23:59:00Z', memberUids:['demo-lucia','demo-ana','demo-nadia','demo-rafa','demo-teo','demo-kwame','demo-diego','demo-priya','demo-eugenia'], managerUid:'demo-ana', hasNewFor:[] })
const base = { edited: false, photos: 0, linkPreview: null }
export const posts: Post[] = [
  { ...base, id: 'p01', type: 'thanks', authorUid: 'demo-rafa', groupId: null, publishedAt: '2026-12-03T11:20:00Z', replyCount: 3,
    body: 'Stayed after hours to unblock my release build. Saved my Friday.', reactionCounts: { high_five: 14, heart: 9, check: 2, '🔥': 3 },
    thanks: { toUid: 'demo-nadia', coins: 20, joinerUids: ['demo-kwame', 'demo-teo', 'demo-priya', 'demo-diego'], joinCount: 4, totalCoins: 90,
      latestLines: [{ uid: 'demo-kwame', line: 'The cache trick alone was worth it.' }, { uid: 'demo-teo', line: 'Same here, thank you Nadia.' }] } },
  { ...base, id: 'p02', type: 'challenge', authorUid: 'demo-priya', groupId: null, publishedAt: '2026-12-03T09:05:00Z', replyCount: 31,
    body: 'Road to X-MAS, Door 3. Show us your festive desk.', reactionCounts: { high_five: 22, heart: 11, check: 18 },
    challenge: { template: 'A photo of your desk plus 5 words on why it is yours.', photoRequired: true, minWords: 5, maxWords: 40, replies: 'public', endsLabel: 'Ends Dec 6', takenCount: 31 },
    reward: { itemTypeId: 'xcoin', amountEach: 20, maxPeople: 50, paidCount: 31 } },
  { ...base, id: 'p03', type: 'plain', question: true, authorUid: 'demo-teo', groupId: null, spaceId: 'standin-0', publishedAt: '2026-12-03T07:40:00Z', replyCount: 6,
    body: 'Anyone shipped a React Native app with a custom native module lately?\n\nI am stuck on a Gradle sync that only fails on CI. Local builds are fine, CI says the module cannot be resolved.\n\n@{demo-kwame} you mentioned something similar last quarter?\n\nWhat I tried so far:\n- cleaned the cache\n- pinned the plugin version\n- rebuilt the lockfile\n\nAny pointers welcome, even half ideas.',
    reactionCounts: { high_five: 2, heart: 1, check: 0 } },
  { ...base, id: 'p04', type: 'poll', authorUid: 'demo-diego', groupId: null, publishedAt: '2026-12-02T18:30:00Z', replyCount: 9,
    body: 'Friday call snack vote. Be honest.', reactionCounts: { high_five: 1, heart: 4, check: 0 },
    poll: { options: [{ label: 'Churros', votes: 14 }, { label: 'Empanadas', votes: 22 }, { label: 'Brigadeiros', votes: 19 }], endsLabel: 'Ends in 3 days' } },
  { ...base, id: 'p05', type: 'plain', authorUid: 'demo-ana', groupId: null, spaceId: 'vault', publishedAt: '2026-12-02T15:00:00Z', replyCount: 4,
    body: 'Door 5 is a secret. Bonus quests for the week and one shortcut to the Vault drop.', reactionCounts: { high_five: 8, heart: 5, check: 1 },
    lock: { itemTypeId: 'candy_cane', amount: 3 } },
  { ...base, id: 'p06', type: 'auto', authorUid: 'nxtu', groupId: null, publishedAt: '2026-12-02T10:10:00Z', replyCount: 7,
    body: '', reactionCounts: { high_five: 10, heart: 6, check: 0 },
    auto: { kind: 'new_member', headline: 'Eugenia Sosa joined X-Team', detail: 'Product Designer · Montevideo', buttonText: 'Say hi', countLine: '7 said hi' } },
  { ...base, id: 'p07', type: 'auto', authorUid: 'nxtu', groupId: null, publishedAt: '2026-12-01T12:00:00Z', replyCount: 12,
    body: '', reactionCounts: { high_five: 5, heart: 13, check: 0, '🎂': 9 },
    auto: { kind: 'birthday', headline: 'Diego Ibarra turns another year awesome today 🎂', detail: 'Buenos Aires', buttonText: 'Wish Diego well', countLine: '12 wishes' } },
  { ...base, id: 'p08', type: 'plain', authorUid: 'demo-kwame', groupId: 'g-football', publishedAt: '2026-12-01T20:15:00Z', replyCount: 5,
    body: 'Saturday 5-a-side is on. Two spots left, bring a dark shirt and a light one.', reactionCounts: { high_five: 3, heart: 0, check: 6 } },
  { ...base, id: 'p09', type: 'plain', authorUid: 'demo-teo', groupId: 'g-bookclub', publishedAt: '2026-12-01T09:30:00Z', replyCount: 2,
    body: 'December pick is up. Short one, so no excuses.', reactionCounts: { high_five: 0, heart: 3, check: 1 } },
  { ...base, id: 'p10', type: 'auto', authorUid: 'nxtu', groupId: null, publishedAt: '2026-11-29T16:00:00Z', replyCount: 15,
    body: '', reactionCounts: { high_five: 19, heart: 7, check: 4 },
    auto: { kind: 'challenge_closed', participantUids: ['demo-nadia', 'demo-rafa', 'demo-teo', 'demo-kwame', 'demo-ana'], headline: 'Door 1 is done: 84 people took it', detail: 'Door 2 opens tomorrow', buttonText: 'See the replies', countLine: null } },
  { ...base, id: 'p11', type: 'auto', authorUid: 'nxtu', groupId: 'g-claude', publishedAt: '2026-11-28T14:00:00Z', replyCount: 8,
    body: '', reactionCounts: { high_five: 11, heart: 2, check: 9 },
    auto: { kind: 'group_goal', headline: 'Claude Certified, together reached its goal', detail: '10 passes', buttonText: 'See the group', countLine: null } },
  { ...base, id: 'p12', type: 'plain', authorUid: 'demo-nadia', groupId: null, publishedAt: '2026-11-27T10:30:00Z', replyCount: 11, photos: 3,
    body: 'Lisbon Outpost 2026 recap. Best coffee, worst jokes, great crowd.', reactionCounts: { high_five: 26, heart: 18, check: 3, '🚀': 5 },
    linkPreview: { title: 'Outposts: what to pack', site: 'outposts (simulated link)' } },
]
// Posts that arrive while the feed is open, behind the "new posts" pill. Their time is just after the demo clock.
export const incomingPosts: Post[] = [
  { ...base, id: 'q01', type: 'plain', authorUid: 'demo-kwame', groupId: 'g-football', publishedAt: '2026-12-03T13:50:00Z', replyCount: 0,
    body: 'Pitch confirmed for Saturday, 10:00. Bring water.', reactionCounts: { high_five: 0, heart: 0, check: 0 } },
  { ...base, id: 'q02', type: 'plain', authorUid: 'demo-teo', groupId: null, publishedAt: '2026-12-03T13:52:00Z', replyCount: 0,
    body: 'Update: it was the lockfile. Thank you all.', reactionCounts: { high_five: 0, heart: 0, check: 0 } },
]

// Thread seed (version 0.6). Replies are oldest first per post. Reply counts on posts are the full totals, so a thread can show fewer.
const noReactions = { high_five: 0, heart: 0, check: 0 }
const reply = (id: string, postId: string, authorUid: string, publishedAt: string, body: string, extra: Partial<Reply> = {}): Reply =>
  ({ id, postId, authorUid, body, photos: 0, publishedAt, quotedReplyId: null, byThanked: false, reactionCounts: { ...noReactions }, ...extra })
export const replies: Reply[] = [
  reply('audit6-reply-nadia', 'p04', 'demo-nadia', '2026-12-03T13:35:00Z', 'Empanadas have my vote too. Bring enough for the whole call!', { quotedReplyId: 'r11' }),
  reply('audit6-reply-teo', 'p04', 'demo-teo', '2026-12-03T12:50:00Z', 'Churros for me. See you on the call!', { quotedReplyId: 'r11' }),
  reply('polish-entry-0', 'p02', 'demo-mateo', '2026-12-03T12:20:00Z', "I brought a paper snowflake and a very patient desk plant.", { entry: true }),
  reply('polish-entry-1', 'p02', 'demo-klara', '2026-12-03T12:21:00Z', "A tiny lamp makes the whole corner feel festive.", { entry: true }),
  reply('polish-entry-2', 'p02', 'demo-kenji', '2026-12-03T12:22:00Z', "My keyboard has lights and my coffee has cinnamon.", { entry: true }),
  reply('polish-entry-3', 'p02', 'demo-amara', '2026-12-03T12:23:00Z', "One little garland is enough for my workspace.", { entry: true }),
  reply('polish-entry-4', 'p02', 'demo-sofia', '2026-12-03T12:24:00Z', "A folded paper tree beside my notebook today.", { entry: true }),
  reply('polish-entry-5', 'p02', 'demo-diego-morales', '2026-12-03T12:25:00Z', "I made a pixel snowflake for the second screen.", { entry: true }),

  reply('r01', 'p01', 'demo-kwame', '2026-12-03T11:40:00Z', 'Seconded. The cache trick alone was worth the evening.', { reactionCounts: { high_five: 3, heart: 1, check: 0 } }),
  reply('r02', 'p01', 'demo-nadia', '2026-12-03T12:05:00Z', 'You are welcome, Rafa. Happy it shipped.', { byThanked: true, reactionCounts: { high_five: 5, heart: 4, check: 0 } }),
  reply('r03', 'p01', 'demo-nadia', '2026-12-03T12:07:00Z', 'Next one is on me. I owe the build server a coffee too.', { byThanked: true, reactionCounts: { high_five: 2, heart: 3, check: 0, '😂': 2 } }),
  reply('r04', 'p02', 'demo-teo', '2026-12-03T09:30:00Z', 'My desk, my lamp, my mug collection. Everything is exactly where it should not be.', { photos: 1, entry: true, reactionCounts: { high_five: 4, heart: 2, check: 1 } }),
  reply('r05', 'p02', 'demo-nadia', '2026-12-03T10:10:00Z', 'Fairy lights, two screens, one plant that survives on spite.', { photos: 1, entry: true, reactionCounts: { high_five: 6, heart: 5, check: 0 } }),
  reply('r06', 'p02', 'demo-diego', '2026-12-03T10:45:00Z', 'Messy desk, tidy tests, festive socks under it.', { photos: 1, entry: true, reactionCounts: { high_five: 1, heart: 1, check: 0 } }),
  reply('r07', 'p03', 'demo-kwame', '2026-12-03T08:10:00Z', 'I think it was the Gradle wrapper version. Check that CI uses the same one you do locally.', { reactionCounts: { high_five: 1, heart: 0, check: 3 } }),
  reply('r08', 'p03', 'demo-priya', '2026-12-03T08:25:00Z', 'Also compare the JDK. CI images drift quietly.', { reactionCounts: { high_five: 0, heart: 0, check: 2 } }),
  reply('r09', 'p03', 'demo-teo', '2026-12-03T08:40:00Z', 'Pinning the wrapper did not help. JDK is next.', { quotedReplyId: 'r07', reactionCounts: { high_five: 0, heart: 1, check: 0 } }),
  reply('r10', 'p03', 'demo-diego', '2026-12-03T09:50:00Z', 'Happy to pair on it after lunch if you are still stuck.', { reactionCounts: { high_five: 1, heart: 2, check: 0 } }),
  reply('r11', 'p04', 'demo-lucia', '2026-12-02T18:50:00Z', 'Empanadas, obviously. This was never a vote.', { reactionCounts: { high_five: 2, heart: 0, check: 0 } }),
  reply('r12', 'p04', 'demo-rafa', '2026-12-02T19:20:00Z', 'Brigadeiros are a food group. I will not be taking questions.', { quotedReplyId: 'r11', reactionCounts: { high_five: 3, heart: 2, check: 0 } }),
  reply('r13', 'p06', 'demo-rafa', '2026-12-02T10:30:00Z', 'Welcome, Eugenia! I am your buddy. Ask me anything.', { reactionCounts: { high_five: 4, heart: 3, check: 0 } }),
  reply('r14', 'p06', 'demo-ana', '2026-12-02T11:00:00Z', 'Welcome aboard, Eugenia!', { reactionCounts: { high_five: 2, heart: 1, check: 0 } }),
  reply('r15', 'p06', 'demo-lucia', '2026-12-02T12:15:00Z', 'Welcome! The Pixel Art Club is a good first stop.', { reactionCounts: { high_five: 1, heart: 1, check: 0 } }),
  reply('r16', 'p07', 'demo-lucia', '2026-12-01T12:30:00Z', 'Happy birthday, Diego!', { reactionCounts: { high_five: 1, heart: 2, check: 0 } }),
  reply('r17', 'p07', 'demo-kwame', '2026-12-01T13:10:00Z', 'Many happy returns. Cake is on the pitch Saturday.', { reactionCounts: { high_five: 2, heart: 1, check: 0 } }),
  reply('r18', 'p08', 'demo-lucia', '2026-12-01T20:40:00Z', 'Count me in, dark shirt packed.', { reactionCounts: { high_five: 1, heart: 0, check: 2 } }),
  reply('r19', 'p08', 'demo-diego', '2026-12-01T21:05:00Z', 'Second spot is mine.', { quotedReplyId: 'r18', reactionCounts: { high_five: 0, heart: 0, check: 1 } }),
  reply('r20', 'p09', 'demo-nadia', '2026-12-01T10:15:00Z', 'Read it on the train. It is shorter than my commute.', { reactionCounts: { high_five: 0, heart: 2, check: 0 } }),
  reply('r21', 'p10', 'demo-priya', '2026-11-29T16:20:00Z', 'Door 1 replies were something else. Thank you, everyone.', { reactionCounts: { high_five: 3, heart: 2, check: 0 } }),
  reply('r22', 'p10', 'demo-teo', '2026-11-29T17:00:00Z', 'Waiting for Door 2 already.', { reactionCounts: { high_five: 1, heart: 0, check: 0 } }),
  reply('r23', 'p12', 'demo-lucia', '2026-11-27T11:00:00Z', 'The worst jokes were the best part.', { reactionCounts: { high_five: 2, heart: 1, check: 0 } }),
  reply('r24', 'p12', 'demo-nadia', '2026-11-27T11:30:00Z', 'Thank you for coming. Same crew next year?', { quotedReplyId: 'r23', reactionCounts: { high_five: 1, heart: 2, check: 0 } }),
]
// Who said thanks too on the seeded thanks card (p01). Coins add up to the card's 70 from joiners (90 in total with Rafa's 20).
export const thanksJoins: ThanksJoin[] = [
  { postId: 'p01', uid: 'demo-kwame', line: 'The cache trick alone was worth it.', coins: 30 },
  { postId: 'p01', uid: 'demo-teo', line: 'Same here, thank you Nadia.', coins: 20 },
  { postId: 'p01', uid: 'demo-priya', line: 'You make the rest of us look good.', coins: 10 },
  { postId: 'p01', uid: 'demo-diego', line: 'Thank you for the patience.', coins: 10 },
]
// What each persona already reacted with at the start. Counts in each post include these.
export const seedReactions: Record<string, Record<string, string[]>> = {
  'demo-lucia': { p01: ['high_five'], p10: ['check'], r01: ['high_five'], r07: ['check'] },
}
export const banners: Banner[] = [
  { id: 'b1', image: 'event-road-to-xmas-door', target: { kind: 'post', value: 'p02' }, order: 1, title: 'Road to X-MAS is open', line: 'Door 3 is live. Candy canes unlock the secret ones.', buttonText: 'Open Door 3', buttonColor: 'white', tone: 'ink', dotTone: 'light', lastEditedByUid: 'demo-ana', lastEditedAt: '2026-12-02T16:40:00Z' },
  { id: 'b2', image: '/art/watchman-tabs.jpg', target: { kind: 'link', value: 'https://nxtu.example/beta' }, order: 2, title: 'NXTU beta test', line: 'Be one of the first to try the new community.', buttonText: 'Join the beta', buttonColor: 'black', tone: 'gold', dotTone: 'dark', lastEditedByUid: 'demo-ana', lastEditedAt: '2026-12-01T10:05:00Z' },
  { id: 'b3', image: 'event-new-at-x-team', eventId: 'e1', order: 3, title: 'New at X-Team call', line: 'Friday, 15:00 UTC. Say hi to this month’s joiners.', buttonText: 'See the event', buttonColor: 'black', tone: 'light', dotTone: 'dark', lastEditedByUid: 'demo-ana', lastEditedAt: '2026-11-30T09:20:00Z' },
]
// Fictional event fixtures. Counts are computed from these fictional attendee IDs plus live RSVPs.
export const upNext: CalendarEvent[] = [
  { id: 'e1', title: 'New at X-Team call', startsAt: '2026-12-04T15:00:00Z', endsAt: '2026-12-04T16:00:00Z', kind: 'official', goingCount: 9, about: 'Meet the fictional December crew and bring your questions.', link: 'https://calls.example/welcome', creatorTimeZone: 'Europe/Lisbon', attendeeUids: ['demo-nadia','demo-rafa','demo-teo','demo-kwame','demo-priya','demo-ana','demo-eugenia','demo-diego','demo-vault'] },
  { id: 'e2', title: 'Road to X-MAS: Door 4 live draw', startsAt: '2026-12-05T17:00:00Z', endsAt: '2026-12-05T18:00:00Z', kind: 'official', goingCount: 4, about: 'A fictional festive draw. No real prizes or broadcast.', link: 'https://calls.example/door-four', spaceId: 'vault', attendeeUids: ['demo-rafa','demo-teo','demo-priya','demo-ana'] },
  { id: 'e3', invitedUids: ['demo-lucia'], title: 'Pixel Art Club: show and tell', startsAt: '2026-12-08T18:00:00Z', endsAt: '2026-12-08T19:00:00Z', kind: 'group', groupId: 'g-pixel', goingCount: 2, about: 'Bring one tiny drawing and the story behind it.', link: 'https://calls.example/pixels', attendeeUids: ['demo-eugenia','demo-diego'] },
  { id: 'e4', invitedUids: ['demo-lucia'], title: 'X-Chuteiras: weekend kickoff', startsAt: '2026-12-05T14:00:00Z', endsAt: '2026-12-05T15:00:00Z', kind: 'group', groupId: 'g-football', goingCount: 2, about: 'A fictional pre-match catch-up. All skill levels welcome.', link: 'https://calls.example/kickoff', attendeeUids: ['demo-kwame','demo-rafa'] },
  { id: 'e5', title: 'Night Shift: December book chat', startsAt: '2026-12-06T20:00:00Z', endsAt: '2026-12-06T21:00:00Z', kind: 'group', groupId: 'g-bookclub', goingCount: 2, about: 'Members-only discussion of our fictional monthly read.', link: 'https://calls.example/books', attendeeUids: ['demo-kwame','demo-nadia'] },
]

// Fictional roster RSVPs; group-event attendees must be members.
upNext.forEach((event, i) => {
  const group = groups.find(g => g.id === event.groupId)
  const additions = fictionalRoster.filter((p, j) => j % 2 === i % 2 && (!group || group.memberUids.includes(`demo-${p.key}`))).slice(0, 4).map(p => `demo-${p.key}`)
  event.attendeeUids = [...new Set([...(event.attendeeUids ?? []), ...additions])]
  event.goingCount = event.attendeeUids.length
})

// Inbox and trophy dates are invented fixture data. Historical balance is already included in startingBalances.
export const seedTrophyAwards: TrophyAward[] = Object.entries(trophyAwards).flatMap(([uid, ids]) => ids.map((trophyId, i) => ({ uid, trophyId, awardedAt: `2026-11-${String(20 + i).padStart(2, '0')}T12:00:00Z` })))
export const inbox: InboxItem[] = [
  { id: 'in-audit6-nadia', uid: 'demo-lucia', kind: 'reply', actorUids: ['demo-nadia'], postId: 'p04', replyId: 'audit6-reply-nadia', text: 'replied to your comment: “Empanadas have my vote too. Bring enough for the whole call!”', publishedAt: '2026-12-03T13:35:00Z', needsAction: true },
  { id: 'in-audit6-teo', uid: 'demo-lucia', kind: 'reply', actorUids: ['demo-teo'], postId: 'p04', replyId: 'audit6-reply-teo', text: 'replied to your comment: “Churros for me. See you on the call!”', publishedAt: '2026-12-03T12:50:00Z', needsAction: false },
  // Historical reward already included in the unchanged starting balance; not a new transaction.
  { id: 'in-audit6-reward', uid: 'demo-lucia', kind: 'reward', actorUids: [], postId: 'p10', text: 'for a completed Road to X-MAS door.', delta: 20, itemTypeId: 'xcoin', publishedAt: '2026-12-03T10:30:00Z', needsAction: false },
  { id: 'in-reply-lucia', uid: 'demo-lucia', kind: 'reply', actorUids: ['demo-rafa'], postId: 'p04', replyId: 'r12', text: 'replied to your comment: “Brigadeiros are a food group.”', publishedAt: '2026-12-03T12:15:00Z', needsAction: true },
  { id: 'in-reaction-lucia', uid: 'demo-lucia', kind: 'reactions', actorUids: ['demo-rafa', 'demo-teo'], postId: 'p04', replyId: 'r11', text: 'reacted to your reply: “Empanadas, obviously.”', publishedAt: '2026-12-03T11:45:00Z', needsAction: false },
  { id: 'in-thanks-nadia', uid: 'demo-nadia', kind: 'thanks', actorUids: ['demo-rafa'], postId: 'p01', text: 'thanked you: “Stayed after hours to unblock my release build.”', delta: 20, itemTypeId: 'xcoin', publishedAt: '2026-12-03T11:20:00Z', needsAction: true },
  { id: 'in-reward-nadia', uid: 'demo-nadia', kind: 'reward', actorUids: [], postId: 'p02', text: 'Your festive desk challenge reward arrived.', delta: 20, itemTypeId: 'xcoin', publishedAt: '2026-12-03T10:10:00Z', needsAction: false },
  { id: 'in-reward-teo', uid: 'demo-teo', kind: 'reward', actorUids: [], postId: 'p02', text: 'Your festive desk challenge reward arrived.', delta: 20, itemTypeId: 'xcoin', publishedAt: '2026-12-03T09:30:00Z', needsAction: false },
]

export const defaultPreferences: Preferences = { buddyVolunteer: false, allEventsToGoogle: false, repliesAndMentions: true, thanksAndRewards: true, reactions: true, trophies: true }
export const seededPreferences: Record<string, Preferences> = Object.fromEntries(fictionalRoster.map(p => [`demo-${p.key}`, { ...defaultPreferences, buddyVolunteer: p.buddyVolunteer }]))
// Fictional pending metadata only. Approval creates a directory stand-in, never loads code.
export const spaceSubmissions: SpaceSubmission[] = [
 { id: 'submission-seed-1', uid: spaceMaker.uid, name: 'Orbit Arcade', link: 'https://orbit.example/app', picture: 'https://orbit.example/cover.png', opensWith: 'bars_off', endsAt: null, permissions: { whoIsLooking: true, items: true, postInHome: false }, givePerPersonMax: 5, status: 'pending_review' },
 { id: 'submission-seed-2', uid: 'demo-ana', name: 'Campfire Stories', link: 'https://campfire.example/app', picture: 'https://campfire.example/cover.png', opensWith: 'bars_on', endsAt: null, permissions: { whoIsLooking: true, items: false, postInHome: false }, givePerPersonMax: 0, status: 'pending_review' },
]
export const mockData = { schemaVersion: 1, fictional: true, seededPreferences, spaceSubmissions, forest, treePrice, defaultPreferences, inbox, seedTrophyAwards, people, profiles, startingBalances, itemTypes, storeItems, quickLinks, spaces, newcomer, trophies, trophyAwards, counters, orders, groups, posts, incomingPosts, replies, thanksJoins, seedReactions, banners, upNext }
export type DemoData = typeof mockData
