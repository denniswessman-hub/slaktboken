'use strict';

// Utgångspersonerna är desamma som i antavlan. Inga privata familjeuppgifter
// ska behövas för att beskriva ett släktled på kartan.
const kartgrenar = new Map([
  ['Virén','M2'], ['Vernby','M3'], ['Vessman','A2'], ['Eriksson','A3']
]);

function kartval(){
  return '<div class="kartval"><div class="kartlagen" role="group" aria-label="Visa på kartan">'+
    '<button data-kartlage="orter" aria-pressed="true">'+ikon('karta')+'Orter</button>'+
    '<button data-kartlage="personer" aria-pressed="false">'+ikon('trad')+'Personer</button></div>'+
    '<div class="grenfilter" hidden><select aria-label="Välj släktgren"><option value="">Alla grenar</option>'+
    [...kartgrenar.keys()].map(g=>'<option>'+g+'</option>').join('')+'</select>'+ikon('ner')+'</div>'+
    '<button type="button" class="kartfraga" aria-label="Så fungerar kartan" title="Så fungerar kartan">i</button>'+
    '<dialog class="kartdialog" aria-labelledby="karttitel"><button class="close" aria-label="Stäng">×</button>'+
    '<h2 id="karttitel"></h2><div class="kartinnehall"></div></dialog></div>';
}

function kartrelationer(){
  const vagar=new Map();
  function gren(id,namn,led,besokta){
    if(besokta.includes(id)) return;
    if(!vagar.has(id)) vagar.set(id,[]);
    vagar.get(id).push({namn,led});
    for(const b of band.filter(b=>b.barn===id)){
      gren(b.foralder,namn,[...led,b],[...besokta,id]);
    }
  }
  for(const [namn,id] of kartgrenar) gren(id,namn,[],[]);
  const relationer=new Map();
  for(const p of personer){
    const vag=vagar.get(p.id)?.find(v=>!p.gren || v.namn===p.gren);
    if(vag){
      const gren=vag.namn, rot=person(kartgrenar.get(gren));
      const led=vag.led.map(b=>b.roll.toLowerCase()), delar=[];
      while(led.length) delar.push(led.splice(0,2).join(''));
      const roll=delar.join('s ');
      const relation=roll?roll[0].toUpperCase()+roll.slice(1)+' till '+rot.namn:'Utgångsperson i grenen '+gren;
      relationer.set(p.id,{gren,relation,preliminar:vag.led.some(b=>b.status!=='Belagd')});
    }
  }
  // Ett syskon kan dela föräldrar med en ana utan att självt vara en ana.
  for(const p of personer){
    if(relationer.has(p.id)) continue;
    const egna=band.filter(b=>b.barn===p.id);
    const syskon=band.find(b=>vagar.has(b.barn) && egna.some(e=>e.foralder===b.foralder));
    if(!syskon) continue;
    const gren=p.gren||relationer.get(syskon.barn)?.gren;
    const delade=egna.filter(e=>band.some(b=>b.barn===syskon.barn && b.foralder===e.foralder));
    const halva=delade.length===1 && egna.length===2 && band.filter(b=>b.barn===syskon.barn).length===2;
    relationer.set(p.id,{gren,relation:(halva?'Halvsyskon till ':'Syskon till ')+person(syskon.barn).namn,
      preliminar:delade.length<2 || delade.some(e=>e.status!=='Belagd' ||
        band.some(b=>b.barn===syskon.barn && b.foralder===e.foralder && b.status!=='Belagd'))});
  }
  // En förälder till ett halvsyskon behöver inte tillhöra antavlan.
  for(const b of band){
    if(relationer.has(b.foralder) || !relationer.has(b.barn)) continue;
    relationer.set(b.foralder,{gren:person(b.foralder).gren||relationer.get(b.barn).gren,
      relation:(b.roll||'Förälder')+' till '+person(b.barn).namn,preliminar:b.status!=='Belagd'});
  }
  return relationer;
}

function kartpersoner(orter){
  const relationer=kartrelationer();
  const status=['Belagd','Trolig','Osäker','Motstridig'];
  const typer=['Född','Bosatt','Döpt','Vigsel','Inflyttad','Utflyttad','Död','Begravd','Gravsatt'];
  const vikt=(lista,ord)=>lista.includes(ord)?lista.indexOf(ord):lista.length;
  const styrka=f=>vikt(status,f.status==='Belagd' && !f.kallor?.some(id=>find(kallor,id))?'Osäker':f.status);
  const rattOrt=f=>orter.some(o=>o.id===f.plats) && f.typ!=='Möjliga halvsyskon';
  const register=[];
  for(const p of personer){
    const uppgifter=facts(p.id);
    const platser=uppgifter.filter(rattOrt).sort((a,b)=>
      styrka(a)-styrka(b) || vikt(typer,a.typ)-vikt(typer,b.typ) ||
      (a.datum||'9999').localeCompare(b.datum||'9999') || a.plats.localeCompare(b.plats,'sv'));
    if(!platser.length) continue;
    function ar(typ){
      const f=uppgifter.find(f=>f.typ===typ && /^\d{4}/.test(f.datum));
      return f?f.datum.slice(0,4)+(styrka(f)===0?'':'?'):'';
    }
    const f=ar('Född'),d=ar('Död');
    const tid=f&&d?f+'–'+d:f?'f. '+f:d?'d. '+d:'År saknas';
    const led=relationer.get(p.id);
    register.push({id:p.id,namn:p.namn,tid,platser,gren:p.gren||led?.gren||'Övriga',
      relation:led?.relation||'Släktled saknas',preliminar:led?.preliminar});
  }
  // Filtrera först. Varje person representeras av en enda händelse i det aktuella urvalet.
  return (gren,sekel)=>register.flatMap(rad=>{
    if(gren && rad.gren!==gren) return [];
    const post=rad.platser.find(f=>!sekel || arhundrade(f)===sekel);
    if(!post) return [];
    return [{...rad,post,ort:find(orter,post.plats),belagd:styrka(post)===0}];
  }).sort((a,b)=>b.ort.lat-a.ort.lat || a.gren.localeCompare(b.gren,'sv') ||
    a.namn.localeCompare(b.namn,'sv') || a.id.localeCompare(b.id));
}


// Regelbundet sexkantigt mönster. Bara symbolerna sprids ut, aldrig platsens koordinater.
const prickmonster=new Map();
function monster(antal){
  if(prickmonster.has(antal)) return prickmonster.get(antal);
  const n=Math.ceil(Math.sqrt(antal)), falt=[];
  for(let i=-n;i<=n;i++) for(let j=-n;j<=n;j++){
    const x=i+j/2,y=j*Math.sqrt(3)/2;
    falt.push({x,y,d:i*i+i*j+j*j});
  }
  const prickar=falt.sort((a,b)=>a.d-b.d).slice(0,antal);
  const mitt=led=>{
    const v=prickar.map(p=>p[led]);
    return (Math.min(...v)+Math.max(...v))/2;
  };
  const mx=mitt('x'),my=mitt('y');
  for(const p of prickar){p.x-=mx;p.y-=my}
  prickar.sort((a,b)=>a.x-b.x || a.y-b.y);
  const radie=.5+Math.max(...prickar.map(p=>Math.hypot(p.x,p.y)));
  prickmonster.set(antal,{prickar,radie});
  return {prickar,radie};
}

// Låt täta grupper gå ihop i översikten. När kartan förstoras kan mindre
// förskjutningar av prickmönstren ge varje ort en egen grupp igen.
function prickgrupper(orter,bredd,hojd,steg,zoom){
  function grupp(platser){
    const antal=platser.reduce((n,o)=>n+o.lista.length,0);
    const medel=led=>platser.reduce((n,o)=>n+o[led]*o.lista.length,0)/antal;
    const r=monster(antal).radie*steg+3;
    return {platser,antal,r,mx:medel('px'),my:medel('py')};
  }
  const grupper=orter.map(o=>grupp([o]));
  // Slå ihop de närmaste orterna först. Avståndet mäts mellan de ursprungliga
  // punkterna, så en förskjutning aldrig får avlägsna orter att bilda kedjor.
  const avstand=(a,b)=>Math.hypot(a.px-b.px,a.py-b.py);
  while(grupper.length>1){
    let par, grans=zoom<1.5?19:16;
    for(let i=0;i<grupper.length;i++) for(let j=i+1;j<grupper.length;j++){
      const d=Math.max(...grupper[i].platser.flatMap(a=>grupper[j].platser.map(b=>avstand(a,b))));
      if(d<grans){grans=d;par=[i,j]}
    }
    if(!par) break;
    const [i,j]=par;
    grupper[i]=grupp([...grupper[i].platser,...grupper[j].platser]);
    grupper.splice(j,1);
  }
  // Förankra den största gruppen först. Placera mindre grupper så nära
  // sina orter som möjligt och bevara i första hand läget i nord–syd.
  const placerade=[];
  for(const g of grupper.sort((a,b)=>b.antal-a.antal)){
    let bast=Infinity;
    function prova(x,y){
      x=inom(x,g.r+2,bredd-g.r-2);
      y=inom(y,g.r+2,hojd-g.r-2);
      const vikt=(x-g.mx)**2+1.6*(y-g.my)**2;
      if(vikt>=bast || placerade.some(p=>Math.hypot(x-p.x,y-p.y)<p.r+g.r+3)) return;
      bast=vikt;
      g.x=x;
      g.y=y;
    }
    prova(g.mx,g.my);
    if(bast===Infinity){
      for(const p of placerade){
        const d=g.r+p.r+4;
        for(let i=0;i<48;i++){
          const v=i*Math.PI/24;
          prova(p.x+d*Math.cos(v),p.y+d*Math.sin(v));
        }
      }
    }
    placerade.push(g);
  }
  return placerade;
}

function namnlage(grupp,bredd,hojd,grupper,texter,langd){
  const halv=langd/2,h=15;
  let bast=null;
  for(const riktning of [0,Math.PI,-Math.PI/2,Math.PI/2,-.65,.65,Math.PI-.65,Math.PI+.65]){
    for(const tillagg of [0,22,44,72]){
      const x=inom(grupp.x+Math.cos(riktning)*(grupp.r+halv+8+tillagg),halv+5,bredd-halv-5);
      const y=inom(grupp.y+Math.sin(riktning)*(grupp.r+h+8+tillagg),h+4,hojd-h-4);
      const krock=g=>Math.hypot(Math.max(0,Math.abs(g.x-x)-halv),Math.max(0,Math.abs(g.y-y)-h))<g.r+2;
      if(grupper.some(krock)||texter.some(t=>Math.abs(t.x-x)<halv+t.halv+4 && Math.abs(t.y-y)<h*2+4)) continue;
      const vikt=tillagg+Math.abs(y-grupp.y)*.45+Math.abs(x-grupp.x)*.1;
      if(!bast || vikt<bast.vikt) bast={x,y,halv,vikt};
    }
  }
  return bast;
}

function visaKartgrenar(gren,antal,enhet){
  const legend=$('.grenlista');
  legend.setAttribute('role','group');
  legend.setAttribute('aria-label','Filtrera efter släktgren');
  legend.innerHTML=[...kartgrenar.keys()].map(g=>{
    const n=antal(g), text=g+' · '+n+' '+(n===1?enhet:enhet+'er');
    return '<button type="button" data-gren="'+h(g)+'" aria-pressed="'+(gren===g)+
      '" aria-label="'+h(text)+'" title="'+h(text)+'"><i class="grenfarg" aria-hidden="true"></i>'+
      h(g)+' <b>'+n+'</b></button>';
  }).join('');
}

function personkarta(karta,orter,mini,valj,pausa){
  const lager=karta.querySelector('.pricklager'), gren=$('.grenfilter select'), legend=$('.grenlista');
  const dialog=$('.kartdialog'), innehall=$('.kartinnehall');
  const vy={aktiv:false,val:null,rader:[],byt,urval,visa,rita,synlig};
  const knappar=new Map(), etiketter=new Map();
  let skapaUrval,grupper,perOrt,alla,forsta=true;
  const summera=rader=>rader.length+(rader.length===1?' person':' personer');
  const grenmarke=g=>'<i class="grenfarg" data-gren="'+h(g)+'" aria-hidden="true"></i>';
  const forklaring=rad=>rad.post.typ+' '+(rad.post.datum||'')+' · '+kortnamn(rad.ort);
  const krav=rad=>rad.preliminar?'Enligt trädet, ej helt belagt':'Enligt trädet';
  function lank(sida){
    const delar=[sida,'personer',$('.sekel select').value||'alla',gren.value||'alla',vy.val?.id||''];
    while(['alla',''].includes(delar.at(-1))) delar.pop();
    return '#'+delar.map(encodeURIComponent).join('/');
  }
  function byt(personlage){
    vy.aktiv=personlage;
    karta.classList.toggle('personlage',personlage);
    for(const knapp of karta.querySelectorAll('[data-kartlage]')){
      knapp.setAttribute('aria-pressed',String((knapp.dataset.kartlage==='personer')===personlage));
    }
    for(const knapp of karta.querySelectorAll('[data-steg]')){
      knapp.setAttribute('aria-label',(knapp.dataset.steg==='1'?'Nästa ':'Föregående ')+(personlage?'person':'ort'));
    }
    for(const del of [lager,legend,$('.grenfilter')]) del.hidden=!personlage;
    for(const del of [$('.etiketter'),$('.linjer'),$('#ortkatalog')]) if(del) del.hidden=personlage;
    vy.val=null;
    if(!personlage) return;
    if(!skapaUrval){
      skapaUrval=kartpersoner(orter);
      alla=skapaUrval('','');
      lager.innerHTML='<svg class="samlingslinjer" aria-hidden="true"></svg>';
      for(const rad of alla){
        const knapp=document.createElement('button');
        knapp.className='personprick';
        knapp.type='button';
        knapp.dataset.id=rad.id;
        knapp.dataset.gren=rad.gren;
        knapp.hidden=true;
        knapp.onclick=()=>valj(vy.rader.find(r=>r.id===rad.id));
        lager.append(knapp);
        knappar.set(rad.id,knapp);
      }
    }
  }
  function urval(sekel){
    if(forsta && location.hash.split('/')[1]==='personer'){
      const kod=location.hash.split('/')[3];
      gren.value=[...kartgrenar.keys()].find(g=>encodeURIComponent(g)===kod)||'';
    }
    vy.rader=skapaUrval(gren.value,sekel);
    const startId=forsta && location.hash.split('/')[4];
    forsta=false;
    vy.val=vy.rader.find(r=>encodeURIComponent(r.id)===startId)||null;
    perOrt=new Map();
    for(const rad of vy.rader){
      if(!perOrt.has(rad.ort)) perOrt.set(rad.ort,[]);
      perOrt.get(rad.ort).push(rad);
      const knapp=knappar.get(rad.id);
      knapp.dataset.ort=rad.ort.id;
      knapp.classList.toggle('preliminar',!rad.belagd);
      knapp.title=[rad.namn,rad.tid,rad.gren,forklaring(rad),rad.post.status].join(' · ');
      knapp.setAttribute('aria-label',knapp.title);
    }
    const antal=skapaUrval('',sekel);
    visaKartgrenar(gren.value,g=>antal.filter(r=>r.gren===g).length,'person');
    return [...perOrt.keys()];
  }
  function synlig(rad){return !!rad && !knappar.get(rad.id)?.hidden}
  function personlista(rader){
    const sorterade=[...rader].sort((a,b)=>a.ort.namn.localeCompare(b.ort.namn,'sv')||a.namn.localeCompare(b.namn,'sv'));
    let sist;
    return sorterade.map(r=>{
      const rubrik=sist===r.ort?'':'<h3>'+h(kortnamn(r.ort))+'</h3>';
      sist=r.ort;
      return rubrik+'<button class="kartperson" data-val="'+h(r.id)+'">'+grenmarke(r.gren)+
        '<span><strong>'+h(r.namn)+'</strong> · '+h(r.tid)+'<small>'+h(r.gren)+' · '+h(r.post.typ)+' · '+h(r.post.status)+
        '</small></span>'+ikon('merPil')+'</button>';
    }).join('');
  }
  function oppna(titel,html){
    pausa();
    $('#karttitel').textContent=titel;
    innehall.innerHTML=html;
    dialog.showModal();
    dialog.scrollTop=0;
  }
  function lista(rader){
    oppna(summera(rader),'<p>Välj ett namn för att visa personen på kartan.</p>'+personlista(rader));
  }
  $('.kartdialog .close').onclick=()=>dialog.close();
  $('.kartfraga').onclick=()=>{
    const antal=(skapaUrval||kartpersoner(orter))('','').length;
    oppna('Så läser du kartan',
      (typeof grenkarta==='function'?'<p>Välj en färgad gren för att följa den på kartan. Tryck igen för att visa alla. Siffran anger hur många orter eller personer grenen har under den valda tiden. Flera färger på en ort betyder att grenarna möts där.</p>':'')+
      '<p><b>Orter</b> visar alla ortskopplingar. Samma person kan finnas på flera orter.</p>'+
      '<p><b>Personer</b> visar en prick per person med ortsuppgift. '+antal+' av '+personer.length+
      ' har en sådan uppgift. De övriga finns i personregistret.</p>'+
      '<p>Först väljs uppgifter från den valda tiden. Starkast källstöd går före. Vid lika stöd prioriteras födelseort, sedan bostadsort. En plats kan också gälla exempelvis ett dop eller en gravsättning.</p>'+
      '<p>Färgen visar grenen. En fylld prick betyder att ortsuppgiften är belagd. En ring betyder att den är trolig, osäker eller motstridig. Släktbanden bedöms separat.</p>'+
      '<p>Prickarna samlas kring närliggande orter och visar inga exakta bostäder. Tryck på ett ortsnamn i personvyn för en lista. Zooma med två fingrar eller + och −. Dra i den förstorade kartan för att flytta den.</p>');
  };
  legend.onclick=e=>{
    const knapp=e.target.closest('button');
    if(!knapp) return;
    gren.value=gren.value===knapp.dataset.gren?'':knapp.dataset.gren;
    gren.dispatchEvent(new Event('change'));
    legend.querySelector('[data-gren="'+knapp.dataset.gren+'"]').focus({preventScroll:true});
  };
  function valFranLista(e){
    if(!vy.aktiv) return;
    if(e.target.closest('[data-visa-lista]')) lista(vy.rader);
    if(e.target.closest('[data-rensa-filter]')){
      gren.value='';
      $('.sekel select').value='';
      gren.dispatchEvent(new Event('change'));
      gren.focus({preventScroll:true});
    }
    const knapp=e.target.closest('[data-val]');
    if(!knapp) return;
    const rad=vy.rader.find(r=>r.id===knapp.dataset.val);
    if(!rad) return;
    if(dialog.open) dialog.close();
    valj(rad);
  }
  karta.addEventListener('click',valFranLista);
  if(!mini) $('#ortposter').addEventListener('click',valFranLista);
  function visa(){
    const rad=vy.val, info=$('.ortinfo');
    const adress=lank(mini?'hem':'karta');
    const val='<div class="personval"><button data-visa-lista>Visa lista '+ikon('merPil')+'</button>'+
      (mini?'<a href="'+lank('karta')+'" aria-label="Öppna personkartan" title="Öppna personkartan">'+ikon('expandera')+'</a>':'')+'</div>';
    if(location.hash!==adress) history.replaceState(null,'',adress);
    for(const [id,knapp] of knappar) knapp.setAttribute('aria-pressed',String(id===rad?.id));
    if(!vy.rader.length){
      info.innerHTML='<span>Inga träffar med dessa filter</span><button data-rensa-filter>Rensa filter</button>';
    }else if(rad){
      info.innerHTML='<div class="personkort" data-gren="'+h(rad.gren)+'">'+
        '<a href="'+url('trad',rad.id)+'">'+grenmarke(rad.gren)+'<strong>'+h(rad.namn)+'</strong>'+ikon('pil')+'</a>'+
        '<div class="livsar">'+h(rad.tid)+' · '+h(rad.gren)+'</div>'+
        '<p>'+h(forklaring(rad))+' '+flag(rad.post)+'</p>'+
        '<p>'+h(rad.relation)+(rad.preliminar?' <em>(ej helt belagt)</em>':'')+'</p>'+
        val+'</div>';
    }else{
      info.innerHTML='<div><strong>'+summera(vy.rader)+' · '+perOrt.size+(perOrt.size===1?' ort':' orter')+
        '</strong><div class="pricknyckel">● Belagd ortsuppgift &nbsp; ○ Övriga</div></div>'+
        val;
    }
    if(!mini){
      const hall=$('#ortposter');
      if(rad){
        hall.innerHTML='<div class="over">'+h(rad.gren)+'</div><h2>'+link(rad.id)+'</h2><p>'+h(rad.tid)+
          ' · '+h(rad.relation)+' ('+krav(rad).toLowerCase()+')</p>'+
          '<div class="item"><strong>'+h(forklaring(rad))+'</strong><p>'+h(rad.post.text)+'</p>'+
          flag(rad.post)+refs(rad.post)+'</div><button data-visa-lista>Visa alla i urvalet '+ikon('pil')+'</button>';
      }else{
        hall.innerHTML='<h2>'+summera(vy.rader)+'</h2>'+(vy.rader.length?
          '<p>Varje person visas vid en ort i det valda tidsintervallet. Välj ett namn för att visa ortsuppgiften och källorna.</p>'+personlista(vy.rader):
          '<p>Välj en annan gren eller tidsperiod.</p>');
      }
    }
  }

  function rita(synliga,bredd,hojd,zoom){
    const steg=Math.min(15,Math.max(11.5,bredd/30))+Math.log2(zoom)*1.9;
    const rader=synliga.map(({p,px,py})=>({ort:p,px,py,lista:perOrt.get(p)}));
    grupper=prickgrupper(rader,bredd,hojd,steg,zoom);
    const syns=new Set(),namn=new Set(),texter=[],linjer=[];
    lager.style.setProperty('--pricksteg',steg+'px');
    for(const g of grupper){
      const prickar=monster(g.antal).prickar;
      const orter=g.platser.sort((a,b)=>b.lista.length-a.lista.length);
      const personer=orter.flatMap(o=>o.lista);
      personer.sort((a,b)=>a.gren.localeCompare(b.gren,'sv'));
      personer.forEach((rad,i)=>{
        const knapp=knappar.get(rad.id);
        knapp.style.left=g.x+prickar[i].x*steg+'px';
        knapp.style.top=g.y+prickar[i].y*steg+'px';
        syns.add(rad.id);
      });
      const ort=orter[0].ort;
      const text=kortnamn(ort)+(orter.length>1?' +'+(orter.length-1):'');
      const langd=18+text.length*7.1;
      const lage=namnlage(g,bredd,hojd,grupper,texter,langd);
      if(!lage) continue;
      texter.push(lage);
      let knapp=etiketter.get(ort.id);
      if(!knapp){
        knapp=document.createElement('button');
        knapp.className='gruppnamn';
        lager.append(knapp);
        etiketter.set(ort.id,knapp);
      }
      namn.add(ort.id);
      knapp.textContent=text;
      knapp.title=orter.map(o=>kortnamn(o.ort)).join(', ')+' · '+summera(personer);
      knapp.setAttribute('aria-label','Visa '+summera(personer)+' · '+orter.map(o=>kortnamn(o.ort)).join(', '));
      knapp.onclick=()=>lista(personer);
      knapp.style.left=lage.x+'px';
      knapp.style.top=lage.y+'px';
      linjer.push('<line x1="'+g.x+'" y1="'+g.y+'" x2="'+lage.x+'" y2="'+lage.y+'"/>');
    }
    for(const [id,knapp] of knappar) knapp.hidden=!syns.has(id);
    for(const [id,knapp] of etiketter) knapp.hidden=!namn.has(id);
    lager.querySelector('.samlingslinjer').innerHTML=linjer.join('');
    lager.classList.toggle('tomt',!vy.rader.length);
  }
  return vy;
}
