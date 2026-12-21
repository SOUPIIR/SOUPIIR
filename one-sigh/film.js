'use strict';
// A review link supplies the key for the unlisted Vimeo player. Keep preview
// links out of the public tree. For release replace this file with FILM only.
const FILM={title:'One More',duration:'02:36',src:''};
async function review(){
 const fragment=location.hash.slice(1);
 if(!/^[a-f0-9]{32}$/.test(fragment))return;
 const k=Uint8Array.from(fragment.match(/../g),c=>parseInt(c,16));
 const payload=Uint8Array.from(atob('yj2xln5hJxgAXSsveEoC/z2pdiJYMRZn1XuO1w9+saiSVzFtyKSlwt8+Vpt4y09b33QcPm5muiOvnoCCTeO13QTdpQ=='),c=>c.charCodeAt(0));
 const handle=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']);
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12)},handle,payload.slice(12));
 FILM.src=new TextDecoder().decode(raw);
}
const reviewReady=review().catch(()=>{});
