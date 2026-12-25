'use strict';
const {personer, fakta, band, platser, kallor, start} = window.slakt;
const $ = s => document.querySelector(s);
const local = Boolean($('#mall'));
const h = (s = '') => String(s ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const find = (list,id) => list.find(x => x.id === id);
const url = (view,id) => '#' + view + '/' + encodeURIComponent(id);
const person = id => find(personer,id);
const root = person(start[0]) || personer[0];
const facts = id => fakta.filter(x=>x.person===id);
const flag = x => {
  const valid = x.kallor?.some(id=>find(kallor,id));
  const status = (x.status === 'Belagd' && !valid) ? 'Källa saknas' : (x.status || 'Osäker');
  return '<span class="tag '+(status==='Belagd'?'ok':'')+'">'+h(status)+'</span>';
};
const refs = x => (x.kallor || []).map(id => {
  const k = find(kallor,id);
  return k ? '<a href="'+url('kallor',id)+'" class="ref">'+h(id)+'</a>' : 'Källa saknas';
}).join('');
const link = (id, label) => '<a href="'+url('trad',id)+'">'+h(label||person(id)?.namn||'Okänd')+'</a>';
const lead = (label,title,body='') => '<div class="over">'+h(label)+'</div><h1>'+h(title)+'</h1><p>'+h(body)+'</p>';
const empty = () => local
  ? '<button class="primary" data-start>Fyll i startuppgifter &nbsp; →</button>'
  : '<a class="primary" href="#kallor">Så granskas källorna &nbsp; →</a>';
function map(selected,mini=false) {
  if (!local && platser.length && typeof regionkarta === 'function') return regionkarta(selected,mini);
  const pos = (lat,lon) => 'left:'+((lon-3)/30*100)+'%;top:'+((72-lat)/18*100)+'%';
  const pins = platser.filter(p=>p.lat>=54&&p.lat<=72&&p.lon>=3&&p.lon<=33)
    .map(p=>'<a href="'+url('karta',p.id)+'" class="pin '+(p.id===selected?'on':'')+
      '" aria-label="'+h(p.namn)+'" style="'+pos(p.lat,p.lon)+'"></a>').join('');
  return '<div class="atlas"><div class="map">'+
    [[62,15.2,'Sverige'],[62.1,8.7,'Norge'],[64,26.2,'Finland']].map(([lat,lon,text])=>
      '<span class="country" style="'+pos(lat,lon)+'">'+text+'</span>').join('')+pins+
    '</div><div class="compass" aria-hidden="true">N</div>'+
    (mini?'<a class="jump" href="#karta">Visa kartan &nbsp; ↗</a>':'')+'</div>';
}
function home(){
  const title = root ? (local ? 'Släktens spår' : 'Fyra grenar i västra Sverige') : local ? 'Var börjar din släkthistoria?' : 'Släktens spår i kyrkböckerna';
  const intro = root ? (local ? 'Följ ett släktled i taget och se vilka källor som styrker sambanden.' :
    'Följ Virén, Vernby, Vessman och Eriksson från Malung till Vinberg. Kyrkböcker och gravregister visar vilka släktband som går att styrka och vilka frågor som återstår.') :
    !local ? 'Hur långt tillbaka går det att följa en familj? Målet är att nå 1650. Här kan du snart följa de första släktleden från gård till gård och läsa källorna själv.' :
    'Börja med en avliden släkting. Ett namn, ett ungefärligt födelseår och en ort kan räcka för att hitta den första notisen i kyrkböckerna.';
  const steps = root ? [
    ['Släktträd',personer.length+' personer',local?'Följ anorna':'Öppna personregistret','trad'],
    ['Karta',platser.length+' platser','Utforska orterna','karta'],
    ['Källor',kallor.length+' källor','Granska beläggen','kallor']
  ] : [
    ['01','Hitta rätt person','Vi jämför namn, årtal och ort med uppgifterna i en kyrkbok.'],
    ['02','Följ familjen','Vi kontrollerar varje föräldrapar och visar vad som fortfarande är osäkert.'],
    ['03','Se släktens platser','Kartan samlar födelseorter, gårdar och flyttar som går att belägga.']
  ];
  return '<section class="hero"><div class="copy">'+lead('Släktforskning · Sverige',title,intro)+
    (root?(local?'<a href="#trad" class="primary">Öppna släktträdet &nbsp; →</a>':'<a href="#grenar" class="primary">Öppna antavlan &nbsp; →</a><p class="vidare"><a href="#forskning">Hur nära 1650 kommer vi?</a></p>'):empty())+
    '</div>'+map(null,true)+'</section><div class="steps">'+steps.map(([n,t,p,view])=>
      '<article><div class="num">'+n+'</div><h3>'+t+'</h3><p>'+
      (view?'<a href="#'+view+'">'+p+' →</a>':p)+'</p></article>').join('')+'</div>'+
    (!local && root ? '<section class="lasning"><h2>Tre ledtrådar i kyrkböckerna</h2>'+
      '<p>I <a href="#kallor/US2">längden för Billingsfors 1870</a> står det ”son” efter namnet '+link('A30','Karl Johan Uddén')+
      '. Åtta år senare är både Anders och Marit dopvittnen hos honom i Höjerud. <a href="#grenar/A7">Följ familjen i Ruts antavla →</a></p>'+
      '<p>'+link('M2','Åke Bertil Virén')+' föddes i Vårvik 1912. På '+
      '<a href="#kallor/M2">sidan 185 i församlingsboken</a> går det att följa hans far Fritzner från föräldrarnas hushåll på rad 5 till den egna familjen på rad 15.</p>'+
      '<p>För '+link('A24','Johan August Eriksson')+' fick ett datum en ny betydelse. Den 2 november 1896 '+
      '<a href="#kallor/K9">flyttade änkan och barnen</a> till Nääs fabrik. '+
      '<a href="#kallor/K10">Dödboken</a> visar att Johan August dog redan 1892.</p></section>' : '');
}
function tree(id){
  const me = person(id)||root;
  if (!me) return lead('Släktträd','Den första grenen',local
    ? 'När du har gett Codex en startperson kan du följa föräldrar och barn här. Varje släktband får en egen källhänvisning och bedömning.'
    : 'De första släktleden publiceras när vi har granskat källorna. För varje föräldrapar ska det gå att se hur vi vet att barnet tillhör just den familjen.')+empty();
  const parents=band.filter(b=>b.barn===me.id), children=band.filter(b=>b.foralder===me.id);
  const title = lead('Släktträd',me.namn,local?me.relation:'Grenen '+me.gren);
  const lista = local ? personer : [...personer].sort((a,b)=>a.namn.localeCompare(b.namn,'sv'));
  const picker = '<select id="person" aria-label="Välj släkting">'+lista.map(p=>{
    const ar = facts(p.id).find(x=>x.typ==='Född')?.datum.slice(0,4);
    const label = local ? p.relation||p.id : [ar,p.gren,p.id].filter(Boolean).join(' · ');
    return '<option value="'+h(p.id)+'" '+(p===me?'selected':'')+'>'+h(p.namn)+' · '+h(label)+'</option>';
  }).join('')+'</select>';
  const branch = '<div class="tree">'+(parents.length?
    '<div class="parents">'+parents.map(b=>'<a href="'+url('trad',b.foralder)+'"><small>'+h(b.roll||'Förälder')+'</small><h3>'+
      h(person(b.foralder)?.namn)+'</h3>'+flag(b)+'</a>').join('')+'</div><div class="stem"></div>':
    '<p class="small">Inga föräldrar registrerade</p><div class="stem"></div>')+
    '<div class="focus" style="border-radius:12px;padding:14px"><h3>'+h(me.namn)+'</h3></div>'+
    (children.length?'<div class="stem"></div><div class="children">'+children.map(b=>
      '<a href="'+url('trad',b.barn)+'"><small>Barn</small><h3>'+h(person(b.barn)?.namn)+'</h3>'+flag(b)+'</a>').join('')+'</div>':'')+'</div>';
  const notes=facts(me.id).map(f=>'<div class="item"><strong>'+h(f.typ)+' '+h(f.datum)+'</strong> '+
    (f.plats?'<a href="'+url('karta',f.plats)+'">'+h(find(platser,f.plats)?.namn)+'</a>':'')+
    '<p>'+h(f.text)+'</p>'+flag(f)+refs(f)+'</div>').join('');
  const ties=[...parents,...children].map(b=>'<div class="item">'+h(b.roll||'Förälder')+' '+
    link(b.foralder)+' till '+link(b.barn)+'<p>'+h(b.text)+'</p>'+flag(b)+refs(b)+'</div>').join('');
  const vidare = !local && parents.length ? '<a class="nygren" href="'+url('grenar',me.id)+'">Visa antavlan härifrån →</a>' : '';
  const varning = !local && typeof forskningsnotis === 'function' ? forskningsnotis(me.id) : '';
  return title+varning+picker+vidare+'<div class="split">'+branch+'<div><h2>Levnadsuppgifter</h2>'+
    (notes||'<p>Inga daterade händelser har kunnat knytas till personen.</p>')+(ties?'<h2>Släktband</h2>'+ties:'')+'</div></div>';
}
function places(id){
  const sel=find(platser,id);
  const events = sel ? fakta.filter(f=>f.plats===id).map(f=>'<div class="item">'+link(f.person)+
    '<p>'+h(f.typ)+' '+h(f.datum)+' '+h(f.text)+'</p>'+flag(f)+refs(f)+'</div>').join('') : '';
  return lead('Karta','Släktens platser','Kartan visar dagens gränser. Orter utanför kartan och orter utan säker position finns i listan.')+
    '<div class="split"><div>'+map(id)+'<p class="small">Kartdata från <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></p></div><div>'+
    (sel?'<h2>'+h(sel.namn)+'</h2><p>'+h(sel.notis)+
      (/^https:\/\//.test(sel.kartkalla)?' <a href="'+h(sel.kartkalla)+'" target="_blank" rel="noreferrer">Kartreferens ↗</a>':'')+'</p>'+events:'')+
    (platser.length?'<h2>Alla orter</h2>'+[...platser].sort((a,b)=>a.namn.localeCompare(b.namn,'sv')).map(p=>
      '<div class="item"><a href="'+url('karta',p.id)+'">'+h(p.namn)+'</a></div>').join(''):
      '<h2>Inga orter ännu</h2><p>Här visas vilka personer som bodde på en plats och när. Du kan öppna källan för varje uppgift.</p>'+empty())+'</div></div>';
}
function sources(id){
  const list=kallor.filter(k=>!id||id===k.id);
  const method = '<section class="steps">'+[
    ['01','Födelsenotisen','Vi läser uppgifterna om barnet och föräldrarna i födelse- och dopboken. Födelsedatum och dopdatum hålls isär.'],
    ['02','Hushållet','I husförhörslängden går det att jämföra gård, familjemedlemmar och födelseår. Flyttnotiser kan knyta ihop två församlingar.'],
    ['03','Bedömningen','Stämmer uppgifterna i originalen? Om två personer har samma namn eller ett årtal skiljer sig åt redovisar vi vad som återstår att kontrollera.']
  ].map(([n,t,p])=>'<article><div class="num">'+n+'</div><h3>'+t+'</h3><p>'+p+'</p></article>').join('')+
    '</section><p style="margin-top:32px">Här kommer hänvisningar till arkiv, volym och sida när de första uppgifterna är granskade.</p>'+
    '<a class="primary" href="https://sok.riksarkivet.se/" target="_blank" rel="noreferrer">Sök hos Riksarkivet &nbsp; ↗</a>';
  return lead('Källor','Från uppgift till original','Belagd betyder att en källa har granskats och att personen har identifierats. Trolig anger en välgrundad hypotes. Osäker betyder att beläggen är otillräckliga. Motstridig markerar uppgifter som inte går ihop.')+
    (id?'<p><a href="#kallor">← Visa alla källor</a></p>':'')+
    (list.length?'<br>'+list.map(k=>{
      const ids = new Set([...fakta.filter(x=>x.kallor?.includes(k.id)).map(f=>f.person),
        ...band.filter(x=>x.kallor?.includes(k.id)).flatMap(b=>[b.barn,b.foralder])]);
      return '<article class="item"><div class="over">'+h(k.id)+'</div><h3>'+h(k.titel)+'</h3><p>'+h(k.sida)+
        (k.last?' · Läst '+h(k.last):'')+'</p><p>'+h(k.utdrag)+'</p><p>'+[...ids].map(i=>link(i)).join(' · ')+'</p>'+
        (/^https:\/\//.test(k.url)?'<a class="ref" target="_blank" rel="noreferrer" href="'+h(k.url)+'">'+
          (k.url.includes('slaktdata.org/getExcel-')?'Hämta register (Excel) ↓':'Öppna källan ↗')+'</a>':'')+'</article>';
    }).join(''):id ? '<h2>Källan finns inte i denna utgåva</h2>' : local ? '<h2>Inga källor registrerade</h2>'+empty() : method);
}
function draw(){
  const [route,raw] = location.hash.slice(1).split('/');
  const views = {hem:home,trad:tree,karta:places,kallor:sources};
  if (!local && typeof antavla === 'function' && root) views.grenar=antavla;
  if (!local && typeof forskning === 'function' && root) views.forskning=forskning;
  const page = Object.hasOwn(views,route)?route:'hem';
  let id=''; try {id=decodeURIComponent(raw||'')} catch {}
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+page)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  $('#bok').innerHTML = views[page](id);
  $('#person')?.addEventListener('change',e=>location.hash=url('trad',e.target.value));
  $('[data-start]')?.addEventListener('click',()=>$('#mall').showModal());
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',draw);
draw();
