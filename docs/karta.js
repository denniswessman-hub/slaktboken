'use strict';

// Etiketterna ligger på två sidor om det täta klustret i Dalsland.
// Punkterna placeras däremot alltid vid kartans faktiska koordinater.
const kartnamn = [
  ['Karlanda','Torrskog','Ärtemark','Billingsfors','Steneby','Skallsjö','Morup','Vinberg'],
  ['Malung','Sillerud','Vårvik','AmalStad','Laxarby','Bäcke','Hemsjö','Ljungby','Alfshög']
];
const kortnamn = p => ({AmalStad:'Åmål',Billingsfors:'Billingsfors'})[p.id] || p.namn;
const kartorter = () => platser.filter(p=>kartnamn.some(rad=>rad.includes(p.id)));
const arhundrade = f => f.datum?.match(/^\d{2}(?=\d{2})/)?.[0];

function map() {
  const sekel = [...new Set(fakta.filter(f=>f.plats).map(arhundrade).filter(Boolean))].sort();
  return '<section class="atlas" aria-label="Interaktiv karta över släktens platser">'+
    '<div class="kartverktyg"><div class="sekel">'+ikon('filter')+
    '<select aria-label="Visa uppgifter från århundrade"><option value="">Alla år</option>'+
    sekel.map(ar=>'<option value="'+ar+'">'+ar+'00-talet</option>').join('')+
    '</select>'+ikon('ner')+'</div><button class="spela" aria-pressed="false">'+ikon('spela')+'Spela tur</button></div>'+
    '<div class="region"><div class="kuliss" aria-hidden="true"></div>'+
    '<div class="kompass" aria-hidden="true">N<span></span></div>'+
    '<svg class="linjer" aria-hidden="true"></svg><div class="etiketter"></div></div>'+
    '<div class="kartfot"><div class="ortinfo" aria-live="polite"></div>'+
    '<div class="turknappar" hidden><button data-steg="-1" aria-label="Föregående ort">'+ikon('bak')+'</button>'+
    '<button data-steg="1" aria-label="Nästa ort">'+ikon('merPil')+'</button>'+
    '<button class="rensa" aria-label="Avsluta tur och avmarkera">'+ikon('stang')+'</button></div></div></section>';
}

let stangKarta;
function bindKarta(selected,mini,sekel) {
  const karta = $('.atlas');
  if(!karta) return;
  const bild = $('.region'), etiketter = $('.etiketter'), linjer = $('.linjer');
  const filter = $('.sekel select'), spela = $('.spela');
  const alla = kartorter().sort((a,b)=>b.lat-a.lat);
  let orter, vald = find(platser,selected), timer;
  if(sekel && [...filter.options].some(o=>o.value===sekel)) filter.value=sekel;
  const poster = p => fakta.filter(f=>f.plats===p.id && (!filter.value || arhundrade(f)===filter.value));
  const lankTill = p => url('karta',p.id)+(filter.value?'/'+filter.value:'');
  function visaHelaKartan(){
    const grans = karta.getBoundingClientRect();
    const botten = matchMedia('(max-width:800px)').matches ? $('nav').getBoundingClientRect().top : innerHeight;
    if(grans.bottom > botten || grans.top < 0){
      karta.scrollIntoView({block:'end',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  }
  function rita(){
    const w=bild.clientWidth, v=bild.clientHeight;
    if(!w || !v) return;
    // norden.svg går från 3 till 33° öst, 72 till 54° nord. Samma skala i båda riktningarna.
    const skala = Math.min(v/265,w/230);
    const x = lon => w/2+(lon-12.31)*845.05/30*skala;
    const y = lat => v/2+(58.78-lat)*60*skala;
    const bakgrund = $('.kuliss');
    bakgrund.style.backgroundSize=845.05*skala+'px '+1080*skala+'px';
    bakgrund.style.backgroundPosition=x(3)+'px '+(y(72)-bakgrund.offsetTop)+'px';
    for (const p of alla) {
      const punkt = document.getElementById('punkt-'+p.id);
      punkt.style.left = x(p.lon)+'px';
      punkt.style.top = y(p.lat)+'px';
      const text = punkt.previousElementSibling;
      const linje = document.getElementById('linje-'+p.id);
      linje.setAttribute('x1',text.offsetLeft);
      linje.setAttribute('y1',text.offsetTop);
      linje.setAttribute('x2',x(p.lon));
      linje.setAttribute('y2',y(p.lat));
    }
  }
  function markera(ort){
    for(const p of alla){
      const punkt = document.getElementById('punkt-'+p.id);
      punkt.previousElementSibling.setAttribute('aria-pressed',String(vald===p));
      for(const del of [punkt, punkt.previousElementSibling, document.getElementById('linje-'+p.id)]) {
        del.classList.toggle('aktiv',ort===p);
      }
    }
  }
  function visa(){
    markera(vald);
    if(!mini) {
      $('#ortposter').innerHTML=ortposter(vald,vald?poster(vald):[],filter.value);
      // Länken går att dela och ladda om utan att varje tursteg fyller historiken.
      const vy=vald?lankTill(vald):'#karta'+(filter.value?'/alla/'+filter.value:'');
      if(vy!==location.hash) history.replaceState(null,'',vy);
    }
    $('.turknappar').hidden = !vald;
    $('.ortinfo').setAttribute('aria-live',timer?'off':'polite');
    if(!vald){
      $('.ortinfo').innerHTML = '<span>'+ikon('karta')+orter.length+' '+(orter.length===1?'ort':'orter')+' · Välj en ort</span>'+
        (mini?'<a href="#karta">'+ikon('expandera')+'Öppna karta</a>':'<a href="#karta" data-lista>Alla orter '+ikon('pil')+'</a>');
      return;
    }
    const ids = [...new Set(poster(vald).map(f=>f.person))];
    const namn = ids.map(id=>person(id)?.namn).filter(Boolean);
    const antal = ids.length+' '+(ids.length===1?'person':'personer');
    $('.ortinfo').innerHTML='<a data-ort href="'+lankTill(vald)+'"><strong>'+h(kortnamn(vald))+' · '+antal+' '+ikon('pil')+
      '</strong><span>'+h(namn.slice(0,2).join(', '))+(namn.length>2?' m.fl.':'')+'</span></a>';
    $('.ortinfo a').setAttribute('aria-label',kortnamn(vald)+' · '+antal+'. Visa uppgifter om orten');
  }
  function pausa(){
    clearInterval(timer);
    timer = null;
    spela.innerHTML=ikon('spela')+'Spela tur';
    spela.setAttribute('aria-pressed','false');
    $('.ortinfo').setAttribute('aria-live','polite');
  }
  function steg(riktning){
    const i=orter.indexOf(vald);
    vald = orter[(i+riktning+orter.length)%orter.length];
    visa();
  }
  function valjTid(){
    pausa();
    orter = alla.filter(p=>poster(p).length);
    if(vald && filter.value && !poster(vald).length) vald = null;
    if(filter.value && orter.length===1) vald=orter[0];
    for(const p of alla){
      const punkt = document.getElementById('punkt-'+p.id);
      punkt.hidden = punkt.previousElementSibling.hidden = !orter.includes(p);
      document.getElementById('linje-'+p.id).style.display=punkt.hidden?'none':'';
    }
    spela.hidden = orter.length < 2;
    $('[data-steg="-1"]').hidden = $('[data-steg="1"]').hidden = spela.hidden;
    rita();
    visa();
  }

  for(const [sida,rad] of kartnamn.entries()){
    rad.forEach((id,i)=>{
      const p=find(alla,id);
      if(!p) return;
      const topp=100*(i+.5)/rad.length;
      const position='top:'+topp+'%;'+(sida?'left:69%':'left:31%');
      linjer.insertAdjacentHTML('beforeend','<line id="linje-'+h(id)+'"/>');
      etiketter.insertAdjacentHTML('beforeend','<button class="ortnamn '+(sida?'hoger':'vanster')+
        '" style="'+position+'" data-plats="'+h(id)+'">'+h(kortnamn(p))+'</button>'+
        '<span class="ortpunkt" aria-hidden="true" data-plats="'+h(id)+'" id="punkt-'+h(id)+'"></span>');
    });
  }
  const vidPunkt = e=>find(orter,e.target.dataset.plats);
  etiketter.onclick=e=>{
    const p=vidPunkt(e);
    if(!p) return;
    pausa();
    vald=p;
    visa();
    visaHelaKartan();
  };
  etiketter.onpointerover=e=>{if(e.pointerType==='mouse' && !timer) markera(vidPunkt(e)||vald)};
  etiketter.onpointerleave=()=>markera(vald);
  filter.onchange=()=>{valjTid();visaHelaKartan()};
  spela.onclick=()=>{
    if(timer){pausa();return}
    timer=setInterval(()=>steg(1),5500);
    spela.innerHTML=ikon('paus')+'Pausa tur';
    spela.setAttribute('aria-pressed','true');
    steg(1);
    visaHelaKartan();
  };
  // En paus skyddar den som läser eller följer en källhänvisning under turen.
  if(!mini) {
    $('#ortposter').onfocusin=pausa;
    $('#ortposter').onpointerdown=pausa;
  }
  $('.ortinfo').onfocusin=pausa;
  $('.turknappar').onclick=e=>{
    const knapp=e.target.closest('button');
    if(!knapp) return;
    pausa();
    if(knapp.dataset.steg) steg(Number(knapp.dataset.steg));
    else {
      vald=null;
      if(spela.hidden){filter.value='';valjTid();filter.focus()}
      else {visa();spela.focus()}
    }
  };
  $('.ortinfo').onclick=e=>{
    const lank=e.target.closest('a');
    if(!lank || mini || e.ctrlKey || e.metaKey || e.shiftKey) return;
    pausa();
    if(lank.hasAttribute('data-lista') || lank.hash===location.hash){
      e.preventDefault();
      const rubrik = $(lank.hasAttribute('data-lista')?'#ortlista':'#ortdetalj');
      rubrik?.focus({preventScroll:true});
      rubrik?.scrollIntoView();
    }
  };
  valjTid();
  const bevaka = new ResizeObserver(rita);
  bevaka.observe(bild);
  const vilolage = ()=>{if(document.hidden) pausa()};
  document.addEventListener('visibilitychange',vilolage);
  stangKarta=()=>{
    clearInterval(timer);
    bevaka.disconnect();
    document.removeEventListener('visibilitychange',vilolage);
  };
}
