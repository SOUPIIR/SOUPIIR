'use strict';
// A review link supplies the key for the unlisted Vimeo player. Keep preview
// links out of the public tree. For release replace this file with FILM only.
const FILM={title:'One More',duration:'02:34',src:''};
async function review(){
 const fragment=location.hash.slice(1);
 if(!/^[a-f0-9]{32}$/.test(fragment))return;
 const k=Uint8Array.from(fragment.match(/../g),c=>parseInt(c,16));
 const payload=Uint8Array.from(atob('4lLhQJnuTL0HPSVZndU9eMT8y/qcgLu61Y1EWXOguv+rcDW9S/gLsr1/Gf+h0lAWUgm4Nx+ITZwJ3g2Iq8MFs96Giw=='),c=>c.charCodeAt(0));
 const handle=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']);
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12)},handle,payload.slice(12));
 FILM.src=new TextDecoder().decode(raw);
}
const reviewReady=review().catch(()=>{});
