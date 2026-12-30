'use strict';

// Egna linjeikoner, också på de sidor som kan öppnas utan nät.
function ikon(namn) {
  const figurer = {
    hem:'<path d="M3 10 12 3l9 7v10H15v-6H9v6H3Z"/>',
    grenar:'<rect x="9" y="3" width="6" height="5" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/>',
    holjerud:'<path d="M2 11 8 6l6 5v9H3v-9M7 20v-6h3v6M12 6l4-3 6 5v12h-5M17 11h2"/>',
    trad:'<circle cx="9" cy="8" r="3.7"/><path d="M2 20c0-7.8 14-7.8 14 0M16 5a3.3 3.3 0 0 1 0 6.4M17.5 14.8Q22 16 22 20"/>',
    karta:'<path d="M12 22S4.3 14.5 4.3 9.8a7.7 7.7 0 1 1 15.4 0C19.7 14.5 12 22 12 22Z"/><circle cx="12" cy="10" r="2.8"/>',
    kallor:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    forskning:'<circle cx="12" cy="12" r="9"/><path d="m8 16 2-6 6-2-2 6Z"/>',
    sok:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    mer:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
    sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    mane:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
    merPil:'<path d="M9 5l7 7-7 7"/>',
    bak:'<path d="m15 5-7 7 7 7"/>',
    pil:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    expandera:'<path d="M9 3H3v6M3 15v6h6M15 21h6v-6M21 9V3h-6"/>',
    installera:'<path d="M12 14V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>',
    uppdatera:'<path d="M20 5v6h-6m6 0a8.4 8.4 0 1 0-1.6 6"/>',
    auto:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4-3v3"/>',
    spela:'<path d="M6 4v16l14-8Z" fill="currentColor"/>',
    paus:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
    stang:'<path d="M6 6l12 12m0-12L6 18"/>',
    filter:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
    ner:'<path d="m6 9 6 6 6-6"/>',
    kvist:'<path d="M3 21 17 7M7 17Q1 13 5 8q5 3 2 9Zm4-4q5-3 9 1-3 5-9-1Zm3-3q-1-8 8-8 0 7-8 8Z"/>'
  };
  return '<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+figurer[namn]+'</svg>';
}

function soktext(text) {
  return text.trim().toLocaleLowerCase('sv').replaceAll('é','e');
}

// Läs temaval före första målningen. Övriga funktioner väntar på HTML och data.
(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const nyckel = 'slaktboken.tema';
  let tema;
  try { tema = localStorage.getItem(nyckel); } catch {}
  function visaTema(){
    const morkt = tema ? tema === 'morkt' : system.matches;
    document.documentElement.dataset.tema = morkt ? 'morkt' : 'ljust';
    document.querySelector('meta[name=theme-color]').content = morkt ? '#101e1c' : '#f7f7f1';
    const knapp = document.querySelector('#tema');
    if(!knapp) return;
    knapp.innerHTML = ikon(morkt?'sol':'mane');
    knapp.setAttribute('aria-pressed',String(morkt));
    knapp.title = morkt ? 'Växla till ljust läge' : 'Växla till mörkt läge';
    document.querySelector('#auto').setAttribute('aria-pressed',String(!tema));
  }
  function bytTema(val){
    tema = val;
    try {
      if(val) localStorage.setItem(nyckel,val);
      else localStorage.removeItem(nyckel);
    } catch {}
    visaTema();
  }
  visaTema();
  system.addEventListener('change',visaTema);

  document.addEventListener('DOMContentLoaded',()=>{
    visaTema();
    $('#tema').onclick = ()=>bytTema(document.documentElement.dataset.tema==='morkt'?'ljust':'morkt');
    $('#auto').onclick = ()=>bytTema(null);
    for(const a of document.querySelectorAll('nav a,#meny a')) {
      a.insertAdjacentHTML('afterbegin',ikon(a.hash.slice(1).split('/')[0]));
    }
    for(const [selector,namn] of [['header [data-sok]','sok'],['#mer','mer'],['[data-installera]','installera'],['#uppdatera','uppdatera'],['#auto','auto']]){
      $(selector).insertAdjacentHTML('afterbegin',ikon(namn));
    }
    const meny = $('#meny'), mer = $('#mer'), dialog = $('#sokdialog');
    function visaMeny(oppen) {
      mer.setAttribute('aria-expanded',String(oppen));
      meny.hidden = !oppen;
    }
    mer.onclick = ()=>visaMeny(meny.hidden);
    document.addEventListener('click',e=>{
      if(!mer.contains(e.target)){
        if(meny.contains(e.target)) mer.focus();
        visaMeny(false);
      }
      if(e.target.closest('[data-sok]')) oppnaSok();
      if(e.target.closest('#traffar a')) dialog.close();
    },true);
    document.addEventListener('focusin',e=>{
      if(!meny.contains(e.target) && e.target!==mer) visaMeny(false);
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !meny.hidden){visaMeny(false);mer.focus()}
      if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k' && !$('dialog[open]')){
        e.preventDefault();
        oppnaSok();
      }
    });
    $('#uppdatera').onclick = ()=>{
      if(!window.dispatchEvent(new Event('foreomladdning',{cancelable:true}))) return;
      location.reload();
    };

    const falt = $('#sok'), lista = $('#traffar');
    function oppnaSok(){
      visaMeny(false);
      falt.value = '';
      sok();
      dialog.showModal();
      falt.focus();
    }
    function sok() {
      const term = soktext(falt.value);
      const vagar = [];
      const traff = (vy,[id,text]) =>
        '<a href="'+url(vy,id)+'">'+ikon(vy)+'<span>'+h(text)+'</span>'+ikon('merPil')+'</a>';
      function grupp(rubrik,vy,rader) {
        const match = rader.filter(([,text,namn=[]])=>soktext(text).includes(term) ||
          namn.some(variant=>soktext(variant).includes(term)));
        if(!match.length) return;
        vagar.push('<div class="over">'+rubrik+' · '+match.length+'</div>'+match.map(rad=>traff(vy,rad)).join(''));
      }
      if(!term){
        const yrken = personer.map(p=>[p,occupationLabel(p.id)]).filter(([,titel])=>titel)
          .map(([p,titel])=>[p.id,titel+' · '+p.namn]).sort((a,b)=>a[1].localeCompare(b[1],'sv'));
        if(yrken.length) vagar.push('<details><summary>Yrken och uppdrag · '+yrken.length+' personer</summary>'+
          yrken.map(rad=>traff('trad',rad)).join('')+'</details>');
        grupp('Börja i en gren','grenar',start.slice(0,4).map(id=>[id,person(id).namn]));
      } else {
        grupp('Personer','trad',personer.map(p=>[p.id,[p.namn,facts(p.id).find(f=>f.typ==='Född')?.datum,p.gren,p.id,occupationLabel(p.id)].filter(Boolean).join(' · '),p.soknamn]));
        if(window.slakt.holjerud) grupp('Familjer i Höljerud','holjerud',window.slakt.holjerud.flatMap(g=>
          g.personer.map(p=>[p.id,[p.namn,p.fodd,g.namn].filter(Boolean).join(' · '),[p.ort,'Höljerud']])
        ));
        grupp('Platser','karta',platser.map(p=>[p.id,p.namn]));
        grupp('Källor','kallor',kallor.map(k=>[k.id,k.id+' · '+k.titel]));
      }
      lista.innerHTML=vagar.join('')||'<p>Ingen träff. Prova en annan stavning eller ett kortare sökord.</p>';
      lista.scrollTop=0;
    }
    falt.oninput=sok;
    falt.onkeydown=e=>{if(e.key==='Enter')lista.querySelector('details[open] a, :scope > a')?.click()};
    $('#sokdialog .close').onclick=()=>dialog.close();
    dialog.onclose=()=>{falt.value='';lista.replaceChildren()};
    window.addEventListener('hashchange',()=>{visaMeny(false);dialog.close()});
  });
})();
