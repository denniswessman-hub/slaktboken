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
const occupations = id => facts(id).filter(f=>f.typ==='Yrke' && f.yrke)
  .sort((a,b)=>(a.datum||'9999').localeCompare(b.datum||'9999','sv'));
const occupationLabel = id => [...new Set(occupations(id).map(f=>
  f.status==='Belagd' ? f.yrke : f.yrke+' ('+f.status.toLocaleLowerCase('sv')+')'
))].join(' · ');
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
function home(){
  if (typeof kustHem === 'function') return kustHem();
  const intro = root ? 'Följ Virén, Vernby, Vessman och Eriksson genom kyrkböckerna, från Halland till Dalarna.' :
    'Ett namn, ett ungefärligt födelseår och en ort kan räcka för att hitta den första notisen i kyrkböckerna.';
  const mal = local?'#grenar/M2':'#grenar';
  const upptack = '<div class="genvagar">'+[
    ['trad',personer.length,'Personer'],
    ['karta',platser.length,'Platser'],
    ['kallor',kallor.length,'Källor']
  ].map(([vy,antal,etikett])=>'<a href="#'+vy+'"><span>'+ikon(vy)+'</span><strong>'+antal+'</strong>'+etikett+ikon('merPil')+'</a>').join('')+'</div>';
  const inledning = '<section class="hero"><div class="copy">'+
    '<div class="over">'+ikon('kvist')+' Svensk släkthistoria</div>'+
    '<h1>'+(root?'Fyra grenar,<br><em>en släkt.</em>':'Var börjar din släkthistoria?')+'</h1><p>'+intro+'</p>'+
    '<div class="handlingar">'+(root?'<a class="primary" href="'+mal+'">Utforska antavlan'+ikon('pil')+'</a>'+
      '<button data-sok>'+ikon('sok')+'Sök person</button>':empty())+'</div>'+
    '<div class="landskap" aria-hidden="true"></div></div>'+map()+'</section>';
  const bokbyte = '<div class="handlingar"><a href="'+(local?'docs/':'')+'magnusson-ljungqvist.html">'+
    ikon('kvist')+' <strong>Magnusson och Ljungqvist</strong> · Öppna den andra släktboken '+ikon('pil')+'</a></div>';
  if(local || !root) return inledning+(root?upptack+bokbyte:'');
  const berattelser = [
    ['Billingsfors · 1870','Ett ord i längden',
      'I <a href="#kallor/US2">längden för Billingsfors 1870</a> står det ”son” efter namnet '+link('A30','Karl Johan Uddén')+
      '. Åtta år senare är både Anders och Marit dopvittnen hos honom i Höljerud. <a href="#grenar/A7">Följ familjen i Ruts antavla →</a>'],
    ['Vårvik · 1912','Från rad 5 till rad 15',
      link('M2','Åke Bertil Virén')+' föddes i Vårvik 1912. På '+
      '<a href="#kallor/M2">sidan 185 i församlingsboken</a> går det att följa hans far Fritzner från föräldrarnas hushåll på rad 5 till den egna familjen på rad 15.'],
    ['Nääs · 1896','Datumet som gällde en flytt',
      'Den 2 november 1896 <a href="#kallor/K9">flyttade änkan och barnen</a> till Nääs fabrik. '+
      '<a href="#kallor/K10">Dödboken</a> visar att '+link('A24','Johan August Eriksson')+' dog redan 1892.']
  ];
  const bygd = window.slakt.holjerud ? '<a class="bygd-ingang" href="#holjerud">'+ikon('holjerud')+
    '<span><b>Familjer i Höljerud</b> · Följ fem familjer i Stenebys kyrkböcker</span>'+ikon('pil')+'</a>' : '';
  return inledning+upptack+bygd+bokbyte+jamforelselankar()+'<section class="lasning"><div class="row"><h2>Tre ledtrådar i kyrkböckerna</h2>'+
    '<a href="#forskning">Hur nära 1650 kommer vi? '+ikon('pil')+'</a></div>'+
    berattelser.map(([ort,titel,text])=>'<details><summary><span class="over">'+ort+'</span>'+
      '<span>'+titel+'</span>'+ikon('ner')+'</summary><p>'+text+'</p></details>').join('')+'</section>';
}
function tree(id){
  const me = person(id)||root;
  if (!me) return lead('Släktträd','Den första grenen',local
    ? 'När du har gett Codex en startperson kan du följa föräldrar och barn här. Varje släktband får en egen källhänvisning och bedömning.'
    : 'De första släktleden publiceras när vi har granskat källorna. För varje föräldrapar ska det gå att se hur vi vet att barnet tillhör just den familjen.')+empty();
  const parents=band.filter(b=>b.barn===me.id), children=band.filter(b=>b.foralder===me.id);
  const jobs = occupations(me.id);
  const jobSummary = occupationLabel(me.id);
  const title = lead('Släktträd',me.namn,local?me.relation:'Grenen '+me.gren);
  const lista = local ? personer : [...personer].sort((a,b)=>a.namn.localeCompare(b.namn,'sv'));
  const picker = '<select id="person" aria-label="Välj släkting">'+lista.map(p=>{
    const datum = facts(p.id).find(x=>x.typ==='Född')?.datum || '';
    const ar = datum.replace(/^(\d{4})-\d\d-\d\d$/, '$1');
    const label = local ? p.relation||p.id : [ar,p.gren,p.id].filter(Boolean).join(' · ');
    return '<option value="'+h(p.id)+'" '+(p===me?'selected':'')+'>'+h(p.namn)+' · '+h(label)+'</option>';
  }).join('')+'</select>';
  const branch = '<div class="tree">'+(parents.length?
    '<div class="parents">'+parents.map(b=>'<a href="'+url('trad',b.foralder)+'"><small>'+h(b.roll||'Förälder')+'</small><h3>'+
      h(person(b.foralder)?.namn)+'</h3>'+flag(b)+'</a>').join('')+'</div><div class="stem"></div>':
    '<p class="small">Inga föräldrar registrerade</p><div class="stem"></div>')+
    '<div class="focus" style="border-radius:12px;padding:14px"><h3>'+h(me.namn)+'</h3>'+
    (jobSummary?'<p class="small">'+h(jobSummary)+'</p>':'')+'</div>'+
    (children.length?'<div class="stem"></div><div class="children">'+children.map(b=>
      '<a href="'+url('trad',b.barn)+'"><small>Barn</small><h3>'+h(person(b.barn)?.namn)+'</h3>'+flag(b)+'</a>').join('')+'</div>':'')+'</div>';
  const entry=f=>'<div class="item"><strong>'+h(f.yrke||f.typ)+' '+h(f.datum)+'</strong> '+
    (f.plats?'<a href="'+url('karta',f.plats)+'">'+h(find(platser,f.plats)?.namn)+'</a>':'')+
    '<p>'+h(f.text)+'</p>'+flag(f)+refs(f)+'</div>';
  const work=jobs.length?'<section class="yrken"><h2>Yrken och uppdrag</h2>'+jobs.map(entry).join('')+'</section>':'';
  const notes=facts(me.id).filter(f=>!jobs.includes(f)).map(entry).join('');
  const ties=[...parents,...children].map(b=>'<div class="item">'+h(b.roll||'Förälder')+' '+
    link(b.foralder)+' till '+link(b.barn)+'<p>'+h(b.text)+'</p>'+flag(b)+refs(b)+'</div>').join('');
  const vidare = !local && parents.length ? '<a class="nygren" href="'+url('grenar',me.id)+'">Visa antavlan härifrån →</a>' : '';
  const varning = !local && typeof forskningsnotis === 'function' ? forskningsnotis(me.id) : '';
  const bygd = me.id==='A7' && window.slakt.holjerud ? '<a class="bygd-ingang" href="#holjerud/g-albertina">'+
    ikon('kallor')+'<span>Följ dopvittnet Albertina mellan Höljerud och Högen</span>'+ikon('pil')+'</a>' : '';
  const life=notes?'<h2>Levnadsuppgifter</h2>'+bygd+notes:work?'':'<p>Inga daterade händelser har kunnat knytas till personen.</p>';
  const syskon = typeof kustSyskon==='function' ? kustSyskon(me,parents) : '';
  return title+varning+picker+vidare+'<div class="split">'+(syskon?'<div>'+branch+syskon+'</div>':branch)+'<div>'+work+life+
    (ties?'<h2>Släktband</h2>'+ties:'')+'</div></div>';
}
function ortposter(ort,rader,sekel){
  if(!ort) return '';
  const events = rader.map(f=>'<div class="item">'+link(f.person)+
    '<p>'+h(f.typ)+' '+h(f.datum)+' '+h(f.text)+'</p>'+flag(f)+refs(f)+'</div>').join('');
  return '<h2 tabindex="-1" id="ortdetalj">'+h(ort.namn)+'</h2><p>'+h(ort.notis)+
    (/^https:\/\//.test(ort.kartkalla)?' <a href="'+h(ort.kartkalla)+'" target="_blank" rel="noreferrer">Kartreferens ↗</a>':'')+'</p>'+
    '<div class="radantal small">'+rader.length+(rader.length===1?' uppgift':' uppgifter')+
    (sekel?' från '+h(sekel)+'00-talet · <a href="'+url('karta',ort.id)+'">Visa alla år</a>':'')+'</div>'+events;
}
function places(){
  return lead('Karta','Släktens platser','Välj en ort för att se personer, händelser och källor. Kartan visar dagens gränser.')+
    '<div class="split kartvy"><div>'+map()+'<p class="small">Kartdata från <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></p></div><div>'+
    '<div id="ortposter"></div><div id="ortkatalog">'+
    (platser.length?'<h2 tabindex="-1" id="ortlista">Alla orter</h2>'+[...platser].sort((a,b)=>a.namn.localeCompare(b.namn,'sv')).map(p=>
      '<div class="item"><a href="'+url('karta',p.id)+'">'+h(p.namn)+'</a></div>').join(''):
      '<h2>Inga orter ännu</h2><p>Här visas vilka personer som bodde på en plats och när. Du kan öppna källan för varje uppgift.</p>'+empty())+'</div></div></div>';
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
    (list.length?(id?'<br>':'<div class="kallfilter"><input type="search" id="filtrera" aria-label="Filtrera källor" placeholder="Sök i källorna efter namn, ort eller år"><span class="small" role="status">'+list.length+' källor</span></div>')+list.map(k=>{
      const ids = new Set([...fakta.filter(x=>x.kallor?.includes(k.id)).map(f=>f.person),
        ...band.filter(x=>x.kallor?.includes(k.id)).flatMap(b=>[b.barn,b.foralder])]);
      return '<article class="item"><div class="over">'+h(k.id)+'</div><h3>'+h(k.titel)+'</h3><p>'+h(k.sida)+
        (k.last?' · Läst '+h(k.last):'')+'</p><p>'+h(k.utdrag)+'</p><p>'+[...ids].map(i=>link(i)).join(' · ')+'</p>'+
        (/^https:\/\//.test(k.url)?'<a class="ref" target="_blank" rel="noreferrer" href="'+h(k.url)+'">'+
          (k.url.includes('slaktdata.org/getExcel-')?'Hämta register (Excel) ↓':'Öppna källan ↗')+'</a>':'')+'</article>';
    }).join(''):id ? '<h2>Källan finns inte i denna utgåva</h2>' : local ? '<h2>Inga källor registrerade</h2>'+empty() : method);
}
function draw(){
  const [route,raw,sekel] = location.hash.slice(1).split('/');
  const views = {hem:home,trad:tree,karta:places,kallor:sources};
  if(window.slakt.holjerud && typeof holjerud === 'function') views.holjerud=holjerud;
  if (!local && typeof antavla === 'function' && root) views.grenar=antavla;
  if (!local && typeof forskning === 'function' && root) views.forskning=forskning;
  if (typeof kustForskning === 'function') views.forskning=kustForskning;
  else if (!local && typeof jamforelse === 'function' && root) views.jamfor=jamforelse;
  const page = Object.hasOwn(views,route)?route:'hem';
  let id=''; try {id=decodeURIComponent(raw||'')} catch {}
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+page)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  stangKarta?.();
  stangKarta=undefined;
  const lokalGren=local && route==='grenar';
  $('#bok').innerHTML = lokalGren ? '' : views[page](id);
  if(!lokalGren) bindKarta(id,page==='hem',sekel);
  if(page==='jamfor') bindJamforelse();
  $('#bygd-person')?.addEventListener('change',e=>location.hash=url('holjerud',e.target.value));
  $('#filtrera')?.addEventListener('input',e=>{
    const term = soktext(e.target.value);
    let antal=0;
    for(const rad of document.querySelectorAll('article.item')){
      rad.hidden=!soktext(rad.textContent).includes(term);
      if(!rad.hidden) antal++;
    }
    $('.kallfilter span').textContent=antal+(antal===1?' källa':' källor');
  });
  $('#person')?.addEventListener('change',e=>location.hash=url('trad',e.target.value));
  $('[data-start]')?.addEventListener('click',()=>$('#mall').showModal());
  window.scrollTo(0,0);
  if($('#ortdetalj') && matchMedia('(max-width: 800px)').matches) {
    $('#ortdetalj').focus({preventScroll:true});
    $('#ortdetalj').scrollIntoView();
  }
}
window.addEventListener('hashchange',draw);
draw();
