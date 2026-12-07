/** UI adapters preserve the instant when changing display zones. Storage stays UTC. */
export function dateTimeParts(iso:string,utc:boolean):string {
 const date=new Date(iso)
 if(!iso||!Number.isFinite(date.getTime()))return ''
 if(utc)return date.toISOString().slice(0,16)
 return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
export function dateTimeIso(parts:string,utc:boolean):string|null {
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(parts))return null
 const date=new Date(parts+(utc?':00Z':':00'))
 if(!Number.isFinite(date.getTime()))return null
 // Reject overflow and nonexistent local times during a daylight-saving transition.
 const iso=date.toISOString()
 return dateTimeParts(iso,utc)===parts?iso:null
}
