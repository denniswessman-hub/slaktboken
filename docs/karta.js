'use strict';

// Etiketterna ligger på två sidor om det täta klustret i Dalsland.
// Punkterna placeras däremot alltid vid kartans faktiska koordinater.
const kartnamn = [
  ['Karlanda','Torrskog','Ärtemark','Billingsfors','Steneby','Skallsjö','Morup','Vinberg'],
  ['Malung','Sillerud','Vårvik','AmalStad','Laxarby','Bäcke','Hemsjö','Ljungby','Alfshög']
];
const kortnamn = p => ({
  AmalStad:'Åmål', Billingsfors:'Billingsfors', GNDALS:'Dals-Ed',
  IREK:'Ekby', IRKY:'Kyrkefalla', IANAV:'Naverstad'
})[p.id] || p.namn;
const kartorter = () => platser.filter(p=>kartnamn.some(rad=>rad.includes(p.id)));
const arhundrade = f => f.datum?.match(/^\d{2}(?=\d{2})/)?.[0];

function map() {
  const sekel = [...new Set(fakta.filter(f=>f.plats).map(arhundrade).filter(Boolean))].sort();
  const zoom = [
    ['ut','Zooma ut','M5 12h14'],
    ['in','Zooma in','M5 12h14M12 5v14'],
    ['hem','Återställ kartan','M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M8 12h8m-4-4v8']
  ].map(([val,titel,linje])=>'<button type="button" data-zoom="'+val+'" aria-label="'+titel+'" title="'+titel+'">'+
    '<svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+linje+'"/></svg></button>').join('');
  return '<section class="atlas" aria-label="Interaktiv karta över släktens platser">'+
    '<div class="karttopp">'+kartval()+
    '<div class="kartverktyg"><div class="sekel">'+ikon('filter')+
    '<select aria-label="Visa uppgifter från århundrade"><option value="">Alla år</option>'+
    sekel.map(ar=>'<option value="'+ar+'">'+ar+'00-talet</option>').join('')+
    '</select>'+ikon('ner')+'</div><div class="zoomgrupp" role="group" aria-label="Kartzoom">'+zoom+'</div>'+
    '<button class="spela" aria-pressed="false">'+ikon('spela')+'<span>Spela tur</span></button></div></div>'+
    '<div class="region" tabindex="0" role="group" aria-label="Karta" aria-describedby="karttips">'+
    '<div class="kuliss" aria-hidden="true"></div>'+
    '<div class="kompass" aria-hidden="true">N<span></span></div>'+
    '<svg class="linjer" aria-hidden="true"></svg><div class="etiketter"></div>'+
    '<div class="pricklager" hidden></div>'+
    '<button class="hitta" hidden>Visa orterna igen</button>'+
    '<span id="karttips">Zooma med två fingrar eller med plus och minus. Dra för att flytta den förstorade kartan. Använd piltangenterna för att flytta och 0 för att återställa.</span>'+
    '<span class="zoomstatus" role="status"></span></div>'+
    '<div class="kartbotten"><div class="grenlista" hidden></div>'+
    '<div class="kartfot"><div class="ortinfo" aria-live="polite"></div>'+
    '<div class="turknappar" hidden><button data-steg="-1" aria-label="Föregående ort">'+ikon('bak')+'</button>'+
    '<button data-steg="1" aria-label="Nästa ort">'+ikon('merPil')+'</button>'+
    '<button class="rensa" aria-label="Avsluta tur och avmarkera">'+ikon('stang')+'</button></div></div></div></section>';
}

let stangKarta;
function bindKarta(selected,mini,sekel) {
  const karta = $('.atlas');
  if(!karta) return;
  const bild = $('.region'), etiketter = $('.etiketter'), linjer = $('.linjer');
  const filter = $('.sekel select'), spela = $('.spela');
  const alla = kartorter().sort((a,b)=>b.lat-a.lat);
  let orter, ortlista, vald = find(platser,selected), timer;
  if(sekel && [...filter.options].some(o=>o.value===sekel)) filter.value=sekel;
  const grenar = typeof grenkarta==='function' ? grenkarta(karta) : null;
  const tidsposter = p => fakta.filter(f=>f.plats===p.id && (!filter.value || arhundrade(f)===filter.value));
  const poster = p => grenar ? grenar.filtrera(tidsposter(p)) : tidsposter(p);
  const lankTill = p => grenar ? grenar.adress(p,filter.value) :
    (p?url('karta',p.id):'#karta'+(filter.value?'/alla':''))+(filter.value?'/'+filter.value:'');
  function visaHelaKartan(){
    const grans = karta.getBoundingClientRect();
    const botten = matchMedia('(max-width:800px)').matches ? $('nav').getBoundingClientRect().top : innerHeight;
    if(grans.bottom > botten || grans.top < 0){
      karta.scrollIntoView({block:'end',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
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
    if(prickar.aktiv){
      $('.ortinfo').setAttribute('aria-live',timer?'off':'polite');
      $('.turknappar').hidden = !prickar.val;
      prickar.visa();
      return;
    }
    markera(vald);
    if(!mini) {
      $('#ortposter').innerHTML=ortposter(vald,vald?poster(vald):[],filter.value);
      // Länken går att dela och ladda om utan att varje tursteg fyller historiken.
      grenar?.visaLista(ortlista,vald,poster,lankTill);
      const adress=lankTill(vald);
      if(adress!==location.hash) history.replaceState(null,'',adress);
    }
    $('.turknappar').hidden = !vald;
    $('.ortinfo').setAttribute('aria-live',timer?'off':'polite');
    if(grenar && !ortlista.length){
      $('.ortinfo').innerHTML='<span>Inga orter med dessa filter</span><button data-rensa-filter>Rensa filter</button>';
      return;
    }
    if(!vald){
      $('.ortinfo').innerHTML = '<span>'+ikon('karta')+'<span class="antalorter">'+vy.antal()+'</span></span>'+
        (mini?'<a href="#karta">'+ikon('expandera')+'Öppna karta</a>':'<a href="'+lankTill()+'" data-lista>'+(grenar?'Visa lista':'Alla orter')+' '+ikon('pil')+'</a>');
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
    spela.innerHTML=ikon('spela')+'<span>Spela tur</span>';
    spela.setAttribute('aria-pressed','false');
    $('.ortinfo').setAttribute('aria-live','polite');
  }
  function steg(riktning){
    if(prickar.aktiv){
      const lista=prickar.rader;
      if(!lista.length) return;
      valjPerson(lista[(lista.indexOf(prickar.val)+riktning+lista.length)%lista.length],true);
      return;
    }
    let i=orter.indexOf(vald);
    if(grenar && i<0 && riktning<0) i=0;
    vald = orter[(i+riktning+orter.length)%orter.length];
    vy.folj(vald);
    visa();
  }
  function valjTid(){
    pausa();
    if(prickar.aktiv){
      orter=prickar.urval(filter.value);
      vald=prickar.val?.ort;
    }else{
      // Kartturen följer bara punkterna. Ortslänkar och filter omfattar även orter utan koordinater.
      orter = alla.filter(p=>poster(p).length);
      ortlista = grenar ? grenar.uppdatera(platser,tidsposter) : orter;
      if(vald && (filter.value || grenar) && !poster(vald).length) vald = null;
      if((filter.value || grenar) && ortlista.length===1) vald=ortlista[0];
    }
    spela.hidden = (prickar.aktiv?prickar.rader:orter).length < 2;
    $('[data-steg="-1"]').hidden = $('[data-steg="1"]').hidden = spela.hidden;
    vy.urval(orter,vald,prickar.aktiv?orter.length:ortlista.length);
    visa();
  }
  function valjPerson(rad,tur=false){
    if(!tur) pausa();
    prickar.val=rad;
    vald=rad?.ort;
    if(tur || !prickar.synlig(rad)) vy.folj(vald);
    visa();
    if(!tur) visaHelaKartan();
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
  const prickar=personkarta(karta,alla,mini,valjPerson,pausa);
  const vy=kartvy(bild,alla,()=>vald,()=>{if(timer) pausa()},prickar,grenar?.utsnitt);
  function bytLage(personer){
    prickar.byt(personer);
    if(mini && !personer && location.hash.startsWith('#hem/personer')) history.replaceState(null,'','#hem');
    vald=null;
    valjTid();
  }
  for(const knapp of karta.querySelectorAll('[data-kartlage]')){
    knapp.onclick=()=>{
      if(knapp.getAttribute('aria-pressed')==='true') return;
      bytLage(knapp.dataset.kartlage==='personer');
    };
  }
  $('.grenfilter select').onchange=valjTid;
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
    spela.innerHTML=ikon('paus')+'<span>Pausa tur</span>';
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
      if(prickar.aktiv) prickar.val=null;
      if(!grenar && spela.hidden && !prickar.aktiv){filter.value='';valjTid();filter.focus()}
      else {visa();(spela.hidden?filter:spela).focus({preventScroll:true})}
    }
  };
  $('.ortinfo').onclick=e=>{
    if(grenar && !prickar.aktiv && e.target.closest('[data-rensa-filter]')){
      filter.value='';
      $('.grenfilter select').value='';
      valjTid();
      $('.grenfilter select').focus({preventScroll:true});
      return;
    }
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
  if(selected==='personer') bytLage(true);
  else valjTid();
  const vilolage = ()=>{if(document.hidden) pausa()};
  document.addEventListener('visibilitychange',vilolage);
  stangKarta=()=>{
    clearInterval(timer);
    vy.stang();
    document.removeEventListener('visibilitychange',vilolage);
  };
}

const inom=(tal,min,max)=>Math.min(max,Math.max(min,tal));

// Vyn håller centrum i originalkartans koordinater. Bakgrunden, punkterna
// och ledlinjerna räknas om med samma skala. Texten behåller sin lässtorlek.
function kartvy(bild,alla,vald,pausa,prickar,utsnitt){
  const bas = {x:((utsnitt?.lon??12.31)-3)*845.05/30,y:(72-(utsnitt?.lat??58.78))*60,zoom:1};
  const maxZoom=12, kant=10;
  const mitt = {...bas};
  const bakgrund=bild.querySelector('.kuliss'), hitta=bild.querySelector('.hitta');
  const grupp=$('.zoomgrupp'), status=bild.querySelector('.zoomstatus');
  const punkter=alla.map(p=>{
    const punkt=document.getElementById('punkt-'+p.id), text=punkt.previousElementSibling;
    return {p,punkt,text,linje:document.getElementById('linje-'+p.id),
      x:(p.lon-3)*845.05/30,y:(72-p.lat)*60,
      vanster:text.classList.contains('vanster'),topp:parseFloat(text.style.top)/100};
  });
  let urval=[], listantal=0, bredd, hojd, grund, ram, antalText='';
  const skala=()=>grund*mitt.zoom;
  const oversikt=()=>mitt.zoom===1 && mitt.x===bas.x && mitt.y===bas.y;
  const grundskala=()=>utsnitt?utsnitt.skala(bredd,hojd,prickar.aktiv):
    prickar.aktiv?Math.min(hojd/205,bredd/155):Math.min(hojd/265,bredd/230);

  function storlek(){
    bredd=bild.clientWidth;
    hojd=bild.clientHeight;
    grund=grundskala();
    rita();
  }

  function rita(){
    if(!grund) return;
    const s=skala(), halvB=bredd/2, halvH=hojd/2;
    mitt.x=inom(mitt.x,halvB/s,845.05-halvB/s);
    mitt.y=inom(mitt.y,(halvH+70)/s,1080-halvH/s);
    const startX=halvB-mitt.x*s, startY=halvH-mitt.y*s;
    const synliga=[];
    for(const rad of punkter){
      const x=startX+rad.x*s, y=startY+rad.y*s;
      const visa=urval.includes(rad.p) && x>=kant && x<=bredd-kant && y>=kant && y<=hojd-kant;
      rad.punkt.hidden=rad.text.hidden=!visa;
      rad.linje.style.display=visa?'':'none';
      if(visa) synliga.push({...rad,px:x,py:y});
    }
    const hemma=oversikt();
    bild.classList.toggle('flyttad',!hemma);
    bild.classList.toggle('forstorad',mitt.zoom>1);
    bakgrund.style.backgroundPosition=startX+'px '+(startY-bakgrund.offsetTop)+'px';
    bakgrund.style.backgroundSize=845.05*s+'px '+1080*s+'px';
    if(prickar.aktiv) prickar.rita(synliga,bredd,hojd,mitt.zoom);
    // När färre orter visas kan namnen flytta närmare sina punkter.
    const fastaNamn=hemma && (!utsnitt || urval.length===alla.length);
    const placeringar=fastaNamn||prickar.aktiv?null:placeraNamn(synliga,bredd,hojd);
    for(const rad of prickar.aktiv?[]:synliga){
      const {px,py,punkt,text,linje,vanster,topp}=rad;
      const {x,y,platsVanster}=fastaNamn?{x:(vanster ? .31 : .69)*bredd,y:topp*hojd,platsVanster:vanster}:placeringar.get(rad);
      punkt.style.left=px+'px';
      punkt.style.top=py+'px';
      text.style.top=y+'px';
      text.style.left=x+'px';
      text.classList.toggle('vanster',platsVanster);
      linje.setAttribute('x1',x);
      linje.setAttribute('y1',y);
      linje.setAttribute('x2',px);
      linje.setAttribute('y2',py);
    }
    hitta.hidden=!!synliga.length || !urval.length;
    grupp.querySelector('[data-zoom="ut"]').disabled=mitt.zoom===1;
    grupp.querySelector('[data-zoom="in"]').disabled=mitt.zoom===maxZoom;
    grupp.querySelector('[data-zoom="hem"]').disabled=hemma;
    const totalt=urval.length+(urval.length===1?' ort':' orter');
    const niva=Number(mitt.zoom.toFixed(1)).toLocaleString('sv');
    const oversiktstext=listantal>urval.length?urval.length+' på kartan · '+listantal+' i listan':totalt+' · Välj en ort';
    antalText=hemma?oversiktstext:niva+'× · '+synliga.length+' av '+totalt;
    const antal=$('.antalorter');
    if(antal && antal.textContent!==antalText) antal.textContent=antalText;
    const info='Zoom '+Math.round(mitt.zoom*100)+' procent. '+synliga.length+' av '+urval.length+' orter i bild.';
    if(status.textContent!==info) status.textContent=info;
  }

  function aterstall(){
    Object.assign(mitt,bas);
    rita();
  }
  function folj(p){
    if(oversikt()) return;
    const mal=punkter.find(rad=>rad.p===p);
    if(mal){mitt.x=mal.x;mitt.y=mal.y;rita()}
  }
  // Håll samma geografiska punkt under muspekaren eller mellan fingrarna.
  function flytta(fran,till,faktor){
    pausa();
    const innan=skala();
    mitt.zoom=inom(mitt.zoom*faktor,1,maxZoom);
    if(mitt.zoom===1 && faktor<1) return aterstall();
    mitt.x+=(fran.x-bredd/2)/innan-(till.x-bredd/2)/skala();
    mitt.y+=(fran.y-hojd/2)/innan-(till.y-hojd/2)/skala();
    if(!ram) ram=requestAnimationFrame(()=>{ram=0;rita()});
  }
  function zooma(val){
    pausa();
    if(val==='hem') return aterstall();
    const mal=punkter.find(rad=>rad.p===vald() && !rad.punkt.hidden);
    if(val==='in' && mal){mitt.x=mal.x;mitt.y=mal.y}
    mitt.zoom=inom(mitt.zoom*(val==='in'?2:.5),1,maxZoom);
    if(mitt.zoom===1) aterstall();
    else rita();
  }
  grupp.onclick=e=>{
    const knapp=e.target.closest('[data-zoom]');
    if(knapp) zooma(knapp.dataset.zoom);
  };
  hitta.onclick=()=>{zooma('hem');bild.focus({preventScroll:true})};
  bild.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey) return;
    const val={'+':'in','=':'in','-':'ut','0':'hem',Home:'hem'}[e.key];
    const steg={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];
    if(val) zooma(val);
    else if(steg) flytta({x:0,y:0},{x:steg[0],y:steg[1]},1);
    else return;
    e.preventDefault();
  };

  const position=e=>{
    const r=bild.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  };
  bild.addEventListener('wheel',e=>{
    if(!e.deltaY || (!e.ctrlKey && !e.metaKey && !bild.matches(':focus-within') && !grupp.matches(':focus-within'))) return;
    if(!e.ctrlKey && !e.metaKey && (e.deltaY>0?mitt.zoom===1:mitt.zoom===maxZoom)) return;
    e.preventDefault();
    const mus=position(e);
    const delta=e.deltaY*(e.deltaMode===0?1:16);
    flytta(mus,mus,Math.exp(inom(-delta*(e.ctrlKey ? .009 : .004),-.65,.65)));
  },{passive:false});
  bild.ondblclick=e=>{
    if(e.target.closest('button,[data-plats]')) return;
    const mus=position(e);
    flytta(mus,mus,2);
  };
  kartgester(bild,position,flytta);
  storlek();
  const bevaka=new ResizeObserver(storlek);
  bevaka.observe(bild);
  return {
    urval(orter,p,antal){
      // Personvyn visar ett tätare utsnitt av västra Sverige.
      const y=(72-(utsnitt?.lat??(prickar.aktiv?58.20:58.78)))*60;
      if(bas.y!==y || grund!==grundskala()){
        bas.y=y;
        Object.assign(mitt,bas);
        grund=grundskala();
      }
      urval=orter;
      listantal=antal;
      if(p && urval.includes(p)) folj(p);
      else if(!oversikt()) aterstall();
      rita();
    },
    folj,
    antal:()=>antalText,
    stang(){bevaka.disconnect();cancelAnimationFrame(ram)}
  };
}
// Anpassa namnen till utsnittet utan att lägga dem ovanpå varandra.
// Två spalter ger plats för alla 17 orter även på en smal skärm.
function placeraNamn(rader,bredd,hojd){
  const platser=new Map(), spalter=[[],[]];
  const marginal=8, halva=bredd/2, maxRader=9;
  for(const rad of rader){
    const langd=rad.text.offsetWidth;
    const min=langd+marginal+22;
    let sida=rad.px<min?1:rad.px>bredd-min?0:rad.vanster?0:1;
    if(spalter[sida].length>=maxRader) sida=1-sida;
    spalter[sida].push({rad,langd});
  }
  for(const [sida,spalt] of spalter.entries()){
    spalt.sort((a,b)=>a.rad.py-b.rad.py);
    let fore=0;
    const avstand=Math.min(43,hojd/maxRader);
    spalt.forEach(({rad,langd},i)=>{
      const kvar=spalt.length-i;
      const y=inom(rad.py,i?fore+avstand:avstand/2,hojd-(kvar-.5)*avstand);
      // Vid en kant kan båda spalterna behöva ligga på samma sida om punkterna.
      const grannar=rader.filter(p=>Math.abs(p.py-y)<25).map(p=>p.px);
      const min=sida?halva+5:marginal;
      const max=(sida?bredd-marginal:halva-5)-langd;
      const ideal=rad.px+(sida?36:-36-langd);
      const lagen=[ideal,min,max,...grannar.flatMap(px=>[px+16,px-16-langd])];
      let start, bast=Infinity;
      for(const lage of lagen){
        const x=inom(lage,min,max);
        const krockar=grannar.filter(px=>px>x-12 && px<x+langd+12).length;
        const kostnad=krockar*bredd+Math.abs(x-ideal);
        if(kostnad<bast){start=x;bast=kostnad}
      }
      const platsVanster=start+langd/2<rad.px;
      platser.set(rad,{x:platsVanster?start+langd:start,y,platsVanster});
      fore=y;
    });
  }
  return platser;
}

// Spåra varje finger separat. En liten förflyttning räknas fortfarande som ett tryck.
function kartgester(bild,position,flytta){
  const pekare=new Map();
  let drag=false;
  function lage(){
    const [a,b]=pekare.values();
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,avstand:Math.hypot(b.x-a.x,b.y-a.y)}:a;
  }
  bild.onpointerdown=e=>{
    if(e.button!==0 || e.target.closest('.hitta') || pekare.size>=2) return;
    if(!pekare.size) drag=false;
    pekare.set(e.pointerId,position(e));
    if(pekare.size===2) drag=true;
    e.target.setPointerCapture(e.pointerId);
  };
  bild.onpointermove=e=>{
    if(!pekare.has(e.pointerId)) return;
    const fran=lage(), till=position(e);
    // Webbläsaren kan hinna skicka några rörelser innan den tar över en sidskroll.
    if(e.pointerType==='touch' && pekare.size===1 && !bild.classList.contains('forstorad')
      && !drag && Math.abs(till.y-fran.y)>=Math.abs(till.x-fran.x)) return;
    if(!drag && Math.hypot(till.x-fran.x,till.y-fran.y)<5) return;
    drag=true;
    bild.classList.add('drar');
    pekare.set(e.pointerId,till);
    const nu=lage();
    const faktor=fran.avstand && nu.avstand?nu.avstand/fran.avstand:1;
    flytta(fran,nu,faktor);
  };
  function slapp(e){
    pekare.delete(e.pointerId);
    if(!pekare.size) bild.classList.remove('drar');
  }
  bild.onpointerup=bild.onpointercancel=bild.onlostpointercapture=slapp;
  bild.addEventListener('click',e=>{
    if(drag && e.detail>0 && !e.target.closest('.hitta')){
      e.preventDefault();
      e.stopPropagation();
    }
  },true);
}
