'use strict';
// 25 sampled poses and the studio signature.
const moves=[];
let choreography=null;
function prepareMoves(){
 if(moves.length)return Promise.resolve();
 if(!choreography)choreography=fetch('media/dance.bin?v=10').then(r=>{
  if(!r.ok)throw Error('Choreography unavailable');return r.arrayBuffer()
 }).then(data=>{
  const stride=2027*3;if(data.byteLength!==stride*26)throw Error('Unexpected artwork size');
  for(let i=0;i<26;i++)moves.push(new Uint8Array(data,i*stride,stride))
 }).catch(e=>{choreography=null;throw e});
 return choreography
}
