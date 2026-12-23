import type { FaceKeysReading, ScopeBlip, Track, WheelItem } from 'totemui-react'

export const keys: FaceKeysReading['keys'] = [
  { key:'J', action:'CONFIRM', face:'blue' }, { key:'I', action:'LIVE', face:'green' },
  { key:'L', action:'EJECT', face:'red' }, { key:'K', action:'PIN', face:'pink' }
]
export const parameters = [
  { label:'GAIN', value:'0.72' }, { label:'BIAS', value:'-0.1' }, { label:'GATE', value:'ON' }
]
export const directions: readonly WheelItem[] =
  ['fork','hold','expand','cut','reframe','cite','branch','synth'].map(id => ({
    id, label:id.toUpperCase(), pinned:id === 'synth'
  }))
export const targets: readonly (ScopeBlip & { value: number })[] = [
  { id:'01', point:{x:-30,y:28}, kind:'plus', value:68 },
  { id:'02', point:{x:19,y:15}, kind:'tick', value:85 },
  { id:'03', point:{x:-24,y:-7}, kind:'diamond', value:52 },
  { id:'04', point:{x:37,y:-25}, kind:'cross', value:49 },
  { id:'05', point:{x:0,y:-42}, kind:'dot', value:77 }
]
// The 30-second view includes events from the lead-in before time zero.
const shapes = ['square','tick','dot','square','tick'] as const
export const scanner: Track[] = ['EVT','SIG','ERR','IO'].map(label => ({
  label, id:label, events:[-4.7,-.2,4.9,9.9,14.4].map((time,i) => ({time, shape:shapes[i]}))
}))
