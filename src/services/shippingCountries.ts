// ISO region codes with international calling prefixes. NANP regions share +1.
const dialingCodes: Record<string, string> = {
  AD:'376', AE:'971', AF:'93', AG:'1', AI:'1', AL:'355', AM:'374', AO:'244', AR:'54', AS:'1', AT:'43', AU:'61', AW:'297', AX:'358', AZ:'994',
  BA:'387', BB:'1', BD:'880', BE:'32', BF:'226', BG:'359', BH:'973', BI:'257', BJ:'229', BL:'590', BM:'1', BN:'673', BO:'591', BQ:'599', BR:'55', BS:'1', BT:'975', BW:'267', BY:'375', BZ:'501',
  CA:'1', CC:'61', CD:'243', CF:'236', CG:'242', CH:'41', CI:'225', CK:'682', CL:'56', CM:'237', CN:'86', CO:'57', CR:'506', CU:'53', CV:'238', CW:'599', CX:'61', CY:'357', CZ:'420',
  DE:'49', DJ:'253', DK:'45', DM:'1', DO:'1', DZ:'213', EC:'593', EE:'372', EG:'20', EH:'212', ER:'291', ES:'34', ET:'251',
  FI:'358', FJ:'679', FK:'500', FM:'691', FO:'298', FR:'33', GA:'241', GB:'44', GD:'1', GE:'995', GF:'594', GG:'44', GH:'233', GI:'350', GL:'299', GM:'220', GN:'224', GP:'590', GQ:'240', GR:'30', GT:'502', GU:'1', GW:'245', GY:'592',
  HK:'852', HN:'504', HR:'385', HT:'509', HU:'36', ID:'62', IE:'353', IL:'972', IM:'44', IN:'91', IO:'246', IQ:'964', IR:'98', IS:'354', IT:'39', JE:'44', JM:'1', JO:'962', JP:'81',
  KE:'254', KG:'996', KH:'855', KI:'686', KM:'269', KN:'1', KP:'850', KR:'82', KW:'965', KY:'1', KZ:'7',
  LA:'856', LB:'961', LC:'1', LI:'423', LK:'94', LR:'231', LS:'266', LT:'370', LU:'352', LV:'371', LY:'218',
  MA:'212', MC:'377', MD:'373', ME:'382', MF:'590', MG:'261', MH:'692', MK:'389', ML:'223', MM:'95', MN:'976', MO:'853', MP:'1', MQ:'596', MR:'222', MS:'1', MT:'356', MU:'230', MV:'960', MW:'265', MX:'52', MY:'60', MZ:'258',
  NA:'264', NC:'687', NE:'227', NF:'672', NG:'234', NI:'505', NL:'31', NO:'47', NP:'977', NR:'674', NU:'683', NZ:'64', OM:'968',
  PA:'507', PE:'51', PF:'689', PG:'675', PH:'63', PK:'92', PL:'48', PM:'508', PN:'64', PR:'1', PS:'970', PT:'351', PW:'680', PY:'595', QA:'974',
  RE:'262', RO:'40', RS:'381', RU:'7', RW:'250', SA:'966', SB:'677', SC:'248', SD:'249', SE:'46', SG:'65', SH:'290', SI:'386', SJ:'47', SK:'421', SL:'232', SM:'378', SN:'221', SO:'252', SR:'597', SS:'211', ST:'239', SV:'503', SX:'1', SY:'963', SZ:'268',
  TC:'1', TD:'235', TG:'228', TH:'66', TJ:'992', TK:'690', TL:'670', TM:'993', TN:'216', TO:'676', TR:'90', TT:'1', TV:'688', TW:'886', TZ:'255',
  UA:'380', UG:'256', US:'1', UY:'598', UZ:'998', VA:'39', VC:'1', VE:'58', VG:'1', VI:'1', VN:'84', VU:'678', WF:'681', WS:'685', XK:'383', YE:'967', YT:'262', ZA:'27', ZM:'260', ZW:'263',
}
const display = new Intl.DisplayNames(['en'], { type: 'region' })
export const shippingCountries = Object.keys(dialingCodes)
  .map(code => ({ code, name: code === 'HK' ? 'Hong Kong' : display.of(code) ?? code }))
  .sort((a,b) => a.name.localeCompare(b.name))

export function shippingCountryCode(value: string): string {
  const code = value.trim().toUpperCase()
  return Object.hasOwn(dialingCodes, code) ? code
    : shippingCountries.find(country => country.name.toUpperCase() === code)?.code ?? ''
}
export const shippingCountryName = (code: string) => shippingCountries.find(country => country.code === code)?.name ?? code
export const phonePrefix = (code: string) => Object.hasOwn(dialingCodes, code) ? `+${dialingCodes[code]}` : ''
// Demo locales where the form does not ask for a postal code.
const postalOptional = new Set(['AE','AG','AO','AW','BF','BI','BJ','BS','BW','BZ','CD','CF','CG','CI','CK','CM','DJ','DM','ER','FJ','GA','GD','GM','GN','GQ','GY','HK','KI','KM','KN','LC','LY','ML','MO','MR','NR','NU','PA','QA','RW','SB','SC','SL','SO','SR','SS','ST','SY','TD','TG','TK','TL','TO','TV','UG','VC','VU','YE'])
export const requiresPostalCode = (code: string) => !!code && !postalOptional.has(code)

const taxLabels: Record<string, string> = {
  BR:'CPF', AR:'DNI', CL:'RUT', MX:'RFC', CO:'Cédula / NIT', PE:'DNI / RUC', UY:'CI / RUT',
  EC:'Cédula / RUC', CR:'Cédula', ES:'NIF / NIE', PT:'NIF', KR:'PCCC customs code', IN:'PAN',
}
export const taxIdLabel = (code: string) => Object.hasOwn(taxLabels, code) ? taxLabels[code] : 'Tax ID'
/** Only countries with a known ID for couriers or customs show the field. */
export const hasTaxId = (code: string) => Object.hasOwn(taxLabels, code)
export const requiresNeighborhood = (code: string) => code === 'BR' || code === 'MX'
export const neighborhoodLabel = (code: string) => code === 'BR' ? 'Bairro' : code === 'MX' ? 'Colonia' : 'Neighborhood'
export const postalLabel = (code: string) => code === 'BR' ? 'CEP' : code === 'US' ? 'ZIP code' : 'Postal code'
export const regionLabel = (code: string) => code === 'CA' ? 'Province' : ['US','BR','MX','AU','IN'].includes(code) ? 'State' : code === 'JP' ? 'Prefecture' : 'State / region'
export const requiresTaxId = (code: string) => ['BR','AR','CL'].includes(code)

const countryAliases: Record<string, readonly string[]> = {
  AE: ['UAE', 'Emirates'],
  BR: ['Brasil'],
  CZ: ['Czech Republic'],
  DE: ['Deutschland'],
  ES: ['España'],
  GB: ['UK', 'U.K.', 'Great Britain', 'Britain'],
  GR: ['Hellas', 'Ελλάδα'],
  HK: ['Hong Kong SAR'],
  IT: ['Italia'],
  JP: ['Nippon', '日本'],
  KR: ['Republic of Korea', '대한민국'],
  NL: ['Nederland', 'Holland'],
  PL: ['Polska'],
  TR: ['Turkey', 'Türkiye'],
  US: ['USA', 'U.S.A.', 'U.S.', 'United States of America'],
}

function searchText(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

const searchableCountries = shippingCountries.map(country => ({
  country,
  names: [country.name, ...(countryAliases[country.code] ?? [])].map(searchText),
}))

export function findShippingCountries(value: string) {
  const query = searchText(value)
  if (!query) return shippingCountries
  return searchableCountries.flatMap(({country,names}) => {
    if ([country.code.toLowerCase(), ...names].includes(query)) return [{ country, rank:0 }]
    if (names.some(name => name.startsWith(query))) return [{ country, rank:1 }]
    if (names.some(name => name.includes(query))) return [{ country, rank:2 }]
    return []
  }).sort((a,b) => a.rank-b.rank).map(({country}) => country)
}

/** Countries where couriers expect the house number in its own field, after the street. Everywhere else it goes in Address line 1. */
const separateNumber = new Set(['AR','AT','BE','BO','BR','CH','CL','CO','CR','DE','EC','ES','IT','MX','NL','PE','PL','PT','PY','UY','VE'])
export const usesHouseNumber = (code: string) => separateNumber.has(code)
/** Bairro and colonia only exist in Brazil and Mexico, so other countries never see the field. */
export const showsNeighborhood = (code: string) => requiresNeighborhood(code)

const US_STATES: [string, string][] = [['AL','Alabama'],['AK','Alaska'],['AZ','Arizona'],['AR','Arkansas'],['CA','California'],['CO','Colorado'],['CT','Connecticut'],['DE','Delaware'],['DC','District of Columbia'],['FL','Florida'],['GA','Georgia'],['HI','Hawaii'],['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['IA','Iowa'],['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['ME','Maine'],['MD','Maryland'],['MA','Massachusetts'],['MI','Michigan'],['MN','Minnesota'],['MS','Mississippi'],['MO','Missouri'],['MT','Montana'],['NE','Nebraska'],['NV','Nevada'],['NH','New Hampshire'],['NJ','New Jersey'],['NM','New Mexico'],['NY','New York'],['NC','North Carolina'],['ND','North Dakota'],['OH','Ohio'],['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['PR','Puerto Rico'],['RI','Rhode Island'],['SC','South Carolina'],['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],['UT','Utah'],['VT','Vermont'],['VA','Virginia'],['WA','Washington'],['WV','West Virginia'],['WI','Wisconsin'],['WY','Wyoming'],['AA','Armed Forces Americas'],['AE','Armed Forces Europe'],['AP','Armed Forces Pacific']]
const CA_PROVINCES: [string, string][] = [['AB','Alberta'],['BC','British Columbia'],['MB','Manitoba'],['NB','New Brunswick'],['NL','Newfoundland and Labrador'],['NS','Nova Scotia'],['NT','Northwest Territories'],['NU','Nunavut'],['ON','Ontario'],['PE','Prince Edward Island'],['QC','Quebec'],['SK','Saskatchewan'],['YT','Yukon']]
const AU_STATES: [string, string][] = [['ACT','Australian Capital Territory'],['NSW','New South Wales'],['NT','Northern Territory'],['QLD','Queensland'],['SA','South Australia'],['TAS','Tasmania'],['VIC','Victoria'],['WA','Western Australia']]
const regionLists: Record<string, [string, string][]> = { US: US_STATES, CA: CA_PROVINCES, AU: AU_STATES }
/** Countries with a fixed list of states or provinces get a dropdown instead of free text. Values are the postal codes couriers use. */
export const regionOptions = (code: string) => regionLists[code]
export const regionName = (code: string, value: string) => regionLists[code]?.find(([short]) => short === value)?.[1] ?? value
