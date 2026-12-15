import { useState } from 'react'
import type { ItemDefinition, Post } from '../types'
import type { AdminAction } from '../services/socialState'
import { RewardPanel, type ChallengeState } from './ComposerPanels'
import Sheet from './Sheet'
export default function RewardSheet({post,items,opener,onClose,onSave}:{post:Post;items:ItemDefinition[];opener:HTMLElement|null;onClose():void;onSave(action:AdminAction,key:string):string|null}) {
 const [state,setState]=useState<ChallengeState>({template:'',photoRequired:false,minWords:0,maxWords:null,replies:'public',hasEnd:false,endAt:'',rewardOn:true,rewardItem:'xcoin',rewardEach:20,rewardMax:50,frequency:'once',maxAmount:100,maxAmountOn:false,milestoneOn:false,milestoneTarget:5,milestoneAction:'reward',milestoneItem:'arena_token'})
 const [error,setError]=useState(''),[key]=useState(()=>`reward-${Date.now()}-${Math.random()}`)
 const save=()=>{const failure=onSave({kind:'add_reward',postId:post.id,reward:{itemTypeId:state.rewardItem,amountEach:state.rewardEach,maxPeople:state.rewardMax,frequency:state.frequency==='max_amount'?'always':state.frequency,maxAmount:state.maxAmountOn===false?null:Math.max(state.maxAmount,state.rewardEach)},milestone:state.milestoneOn?{target:state.milestoneTarget,action:'reward',itemTypeId:state.rewardItem}:null},key);if(failure)setError(failure);else onClose()}
 return <Sheet className="reward-config-sheet" title="Add a reward" wide returnFocus={opener} onClose={onClose} footer={<div className="reward-sheet-actions"><button type="button" onClick={onClose}>Cancel</button><button type="button" disabled={!state.rewardOn} onClick={save}>Add reward</button></div>}><p className="reward-context">{post.body}</p><RewardPanel standalone state={state} onChange={patch=>{setState(s=>({...s,...patch}));setError('')}} items={items}/><p className="reward-context">Paid by NXTU. The reward applies to new qualifying submissions; a community reward milestone includes earlier qualifying participants when reached.</p>{error&&<p role="alert" className="text-sm text-red">{error}</p>}</Sheet>
}
