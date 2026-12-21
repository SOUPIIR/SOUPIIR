'use strict';
// A single HTTP event carries only an allow-listed slug and a counter name.
window.soupiirCounts=(()=>{
 const endpoint='https://soupiir-audience.soupiir.chatgpt.site/count';
 const allowed=new Set(["qoqa","idle-kings","air-france-wemby","dj-snake-don-toliver-something-wrong","lile-bleue-ete","say-it-with-your-chest-not-like-this","bleu-mort","pippin-made-for-what-lasts","leos-gift","balencaiga","toxic","lile-bleue-le-jardin","drake-lost-tapes","cambrure-le-cran","fizz-dreamberry-cult","la-ruse-skinny-bitch","everything-liquid-no-signal","bekar-alba","her","grey","lile-bleue-automne","him","waiting-for-the-rat","alain-feat-gengar-pixel","we-fuck-then-fade","kilem-baskets-de-coureur","a-ghost-tribute","cambrure-eaux-pales","spine-sigh-side","metamose-untitled-flower","wings-of-collapse","untitled","matt-huncke-flies","summer-winter-collection","crimson","eau-de-toilette","dance-of-the-faded","enfants-des-lendemains","club-soupiir","again","d4nc","leguman","the-echo-of-the-sigh","lost-taipe-004693","ethereal-puls","supermarket","sighs-of-the-abyss","clinique-soupiir","beauty-interrupted","cinch-the-big-guy","mugler","last-summer-in-soupiir-city","endless-maze","sushi-iro","soupiir-ski-resort","contours-of-silence","home","studio","ads","short","music","index"]);
 const disabled= !['soupiir.com','www.soupiir.com'].includes(location.hostname) ||
   navigator.globalPrivacyControl || navigator.doNotTrack==='1'||navigator.webdriver||
   new URLSearchParams(location.search).has('qa');
 let off=!!disabled, page='home',first=true,observer,seen,exposed;
 try{off=off||localStorage.getItem('soupiir-audience')==='off'}catch{}
 // The privacy notice lives on this origin so a visitor can opt out on this device.
 const notice=document.getElementById('privacy-link');
 if(notice&&typeof HTMLDialogElement!=='undefined'){
  notice.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
   e.preventDefault();
   const fr=document.documentElement.lang==='fr';
   const dialog=document.createElement('dialog');
   dialog.id='privacy';
   dialog.setAttribute('aria-labelledby','privacy-heading');
   const title=fr?'Confidentialité':'Privacy';
   const copy=fr?'Nous regroupons les visites, les clics et les lectures par mois et par projet. Le compteur ne conserve aucun identifiant de visiteur. Les films sont hébergés sur Vimeo.':'We count visits, clicks and plays by month and project. The counter stores no visitor ID. Films are hosted on Vimeo.';
   const label=fr?'Inclure mes visites dans les statistiques':'Include my visits in anonymous counts';
   const info=fr?'En savoir plus':'How it works (FR)';
   const close=fr?'Fermer':'Close';
   dialog.innerHTML='<form method="dialog"><h2 id="privacy-heading">'+title+'</h2><button aria-label="'+close+'" autofocus>×</button></form>'+
    '<p>'+copy+'</p><label><input type="checkbox">'+label+'</label>'+
    '<a target="_blank" rel="noopener noreferrer">'+info+'</a>';
   dialog.querySelector('a').href=notice.href;
   const box=dialog.querySelector('input');
   box.checked=!off;
   box.disabled=!!disabled;
   box.onchange=()=>{
    off=!!disabled||!box.checked;
    if(off){observer?.disconnect();observer=null}
    try{localStorage.setItem('soupiir-audience',off?'off':'on')}catch{}
   };
   dialog.addEventListener('click',event=>{if(event.target===dialog){
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()
   }});
   dialog.onclose=()=>dialog.remove();
   document.body.append(dialog);
   dialog.showModal()
  })
 }
 function hit(action,p=page){
   if(off||document.visibilityState==='prerender')return;
   const body=(allowed.has(p)?p:'other')+'|'+action;
   fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',
     body,keepalive:true,redirect:'error'}).catch(()=>{});
 }
 function observe(){
  if(!observer)return;
  for(const a of document.querySelectorAll('.tile>a:first-child,.row>a:first-child,.projector,.frame')){
    if(!seen.has(a))observer.observe(a)
  }
 }
 function view(slug){
   observer?.disconnect();observer=null;page=slug;seen=new WeakSet();exposed=new Set();
   if(first){first=false;hit('entries')}
   hit('views');if(matchMedia('(max-width: 700px)').matches)hit('narrow');
   if(off||!window.IntersectionObserver)return;
   const active=observer=new IntersectionObserver(rows=>{
     if(active!==observer||off)return;
     for(const row of rows){
      const a=row.target;
      if(row.intersectionRatio>=.5&&!document.hidden&&a.isConnected&&!seen.has(a)){
        seen.add(a);observer.unobserve(a);
        if(!a.href)continue;
        const project=new URL(a.href).pathname.split('/')[2];
        if(!exposed.has(project)){exposed.add(project);hit('impressions',project)}
      }
     }
   },{threshold:.5});
   observe()
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a,button');
   if(!a)return;
   if(a.href&&a.matches('.tile>a:first-child,.row>a:first-child,.projector,.frame'))hit('clicks',new URL(a.href).pathname.split('/')[2]);
   if(a.matches('a[href^="mailto:"]'))hit('mail');
   if(a.matches('a[href^="https://www.instagram.com/"]'))hit('instagram');
   if(a.id==='share')hit('shares');
   if(a.id==='expand')hit('more');
   if(a.matches('.sound:not([data-mode="active"])'))hit('sound')
 },true);
 function film(sdk,secondary,live,slug=page){
  let started=false,half=false,ended=false;
  sdk.on('playing',()=>{if(!live()||started||document.hidden)return;started=true;hit(secondary?'otherplays':'plays',slug)});
  if(secondary)return;
  sdk.on('timeupdate',({percent})=>{if(live()&&started&&!half&&percent>=.5){half=true;hit('halfway',slug)}});
  sdk.on('ended',()=>{if(live()&&started&&!ended){ended=true;hit('finished',slug)}})
 }
 return {hit,view,observe,film}
})();
