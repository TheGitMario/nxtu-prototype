import { useState } from 'react'
import type { PreviewViewport } from './usePreviewViewport'
import ViewportSwitch from './ViewportSwitch'
import type { PreviewRole, Theme } from '../types'
const previewRoles: PreviewRole[] = ['Public Visitor', 'Member', 'Newcomer', 'Wizard', 'Recruiter', 'Vault team', 'Candidate', 'Space Maker', 'Admin']
export default function DevBar({source,role,items,onRole,onBalance,onReset,view,onView,theme,onTheme}:{source: 'memory' | 'emulators';theme:Theme;onTheme(theme:Theme):void;view: PreviewViewport;onView(view: PreviewViewport):void;role:PreviewRole;items:{id:string;name:string;held:number}[];onRole(r:PreviewRole):void;onBalance(id:string,value:number):void;onReset():void}) {
 const [selected,setSelected]=useState('xcoin')
 const item=items.find(i=>i.id===selected)??items[0]
 return <aside className="devbar" data-theme={theme} aria-label="Demo controls"><ViewportSwitch view={view} onView={onView} /><div className="preview-switch" role="group" aria-label="Preview appearance">{(['light','dark'] as const).map(value=><button key={value} type="button" aria-pressed={theme===value} onClick={()=>onTheme(value)}>{value==='light'?'Light':'Dark'}</button>)}</div><label>Preview role<select value={role} onChange={e=>onRole(e.target.value as PreviewRole)}>{previewRoles.map(r=><option key={r}>{r}</option>)}</select></label>{item && <><label>Test item<select value={item?.id} onChange={e=>setSelected(e.target.value)}>{items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label><label>Test balance<input aria-label="Test balance" type="number" min={0} max={1000000} step={1} value={item?.held??0} onChange={e=>{if(Number.isSafeInteger(e.target.valueAsNumber))onBalance(item.id,e.target.valueAsNumber)}}/></label></>}<button type="button" onClick={onReset}>Reset demo</button><span className="preview-indicator">Prototype · fictional data · {source === 'memory' ? 'in-memory demo' : 'local emulators'}</span></aside>
}
