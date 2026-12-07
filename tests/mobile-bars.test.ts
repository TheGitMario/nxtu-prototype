import test from 'node:test'
import assert from 'node:assert/strict'
import {initialBarScroll,nextBarScroll} from '../src/services/mobileBarScroll.ts'
const heights = {top:58,bottom:62}

test('mobile bars fully reveal at the top, including elastic overscroll',()=>{
 const hidden={y:400,top:58,bottom:62}
 for(const y of [0,-15]) assert.deepEqual(nextBarScroll(hidden,y,heights),initialBarScroll())
 const partial=nextBarScroll(initialBarScroll(),12,heights)
 assert.deepEqual(partial,{y:12,top:12,bottom:12})
 assert.deepEqual(nextBarScroll(partial,5,heights),{y:5,top:5,bottom:5})
})
test('mobile bars follow every pixel and reverse gradually without direction thresholds',()=>{
 let state=initialBarScroll(200)
 for(const y of [202,205,203,207,204,208]) {
  state=nextBarScroll(state,y,heights)
  assert.equal(state.top,y-200);assert.equal(state.bottom,y-200)
 }
 state=nextBarScroll(state,500,heights)
 assert.deepEqual(state,{y:500,top:58,bottom:62})
 state=nextBarScroll(state,493,heights)
 assert.deepEqual(state,{y:493,top:51,bottom:55})
 state=nextBarScroll(state,496,heights)
 assert.deepEqual(state,{y:496,top:54,bottom:58})
 state=nextBarScroll(state,430,heights)
 assert.deepEqual(state,{y:430,top:0,bottom:0})
})
test('mobile offsets clamp to individual heights and stay stationary without scroll',()=>{
 let state=nextBarScroll(initialBarScroll(),60,heights)
 assert.deepEqual(state,{y:60,top:58,bottom:60})
 assert.deepEqual(nextBarScroll(state,60,heights),state)
 state=nextBarScroll(state,600,heights)
 assert.deepEqual(nextBarScroll(state,599,heights),{y:599,top:57,bottom:61})
 assert.deepEqual(nextBarScroll(state,600,{top:32,bottom:40}),{y:600,top:32,bottom:40})
 assert.deepEqual(nextBarScroll(state,600,{top:0,bottom:0}),{y:600,top:0,bottom:0})
})
