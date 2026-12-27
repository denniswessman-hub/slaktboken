'use strict';

// Den andra boken laddar ett eget urval och använder samma kort, karta och antavla.
kartgrenar.clear();
for (const id of window.slakt.start) {
  const p = window.slakt.personer.find(rad=>rad.id===id);
  kartgrenar.set(p.gren,id);
}
kartnamn.splice(0, kartnamn.length,
  ['GNN','IRHOG','Ärtemark','ILST','ILSK','IANAV','NTTA'],
  ['Sillerud','NRMO','GNDALS','NRAN','IREK','ILRA','IRKY']);

function kustAnor(vald) {
  if(vald.gren!=='Mattsson') return '';
  const val = [['IE1','Edits antavla'],['IE4','Emanuels anor'],['IE5','Carolinas anor'],
    ['IE13','Olianas anor'],['IE7','Maja Stinas anor']];
  return '<div class="anval"><div role="group" aria-label="Antavlor för Mattsson">'+
    val.map(([id,text])=>'<a href="'+url('grenar',id)+'"'+(id===vald.id?' aria-current="true"':'')+'>'+h(text)+'</a>').join('')+
    '</div></div>';
}

// Räkna ett syskon en gång även när båda föräldrarna är gemensamma.
// En uttrycklig syskonuppgift kan också finnas utan kända föräldrar.
function kustSyskon(me,parents) {
  const rader = new Map();
  const laggTill = (id,status,halv=false)=>{
    if(id===me.id || rader.has(id) || !person(id)) return;
    const fodd = facts(id).find(f=>f.typ==='Född')?.datum || '';
    rader.set(id,{id,fodd,status,halv});
  };
  for(const b of band){
    if(b.barn===me.id || rader.has(b.barn) || !parents.some(p=>p.foralder===b.foralder)) continue;
    const andra = band.filter(p=>p.barn===b.barn);
    const delade = andra.filter(a=>parents.some(p=>p.foralder===a.foralder));
    const halv = delade.length===1 && andra.length===2 && parents.length===2;
    const styrka = [...parents,...andra].map(p=>p.status);
    const status = ['Motstridig','Osäker','Trolig'].find(s=>styrka.includes(s)) || 'Belagd';
    laggTill(b.barn,status,halv);
  }
  for(const f of fakta){
    if(!f.syskon) continue;
    if(f.person===me.id) f.syskon.forEach(id=>laggTill(id,f.status));
    else if(f.syskon.includes(me.id)) laggTill(f.person,f.status);
  }
  if(!rader.size) return '';
  const lista = [...rader.values()].sort((a,b)=>(a.fodd||'9999').localeCompare(b.fodd||'9999'));
  const etikett = {Belagd:'Belagt',Trolig:'Troligt',Osäker:'Osäkert',Motstridig:'Motstridigt'};
  return '<section class="syskon" data-gren="'+h(me.gren)+'"><h2>Syskon <small>('+lista.length+')</small></h2>'+
    '<p class="small">Bedömningen gäller syskonskapet. Öppna ett namn för att se källorna.</p>'+
    lista.map(r=>'<a href="'+url('trad',r.id)+'"><span class="syskonar">'+h(r.fodd.match(/^\d{4}(?!-talet)/)?.[0]||'–')+'</span>'+
      '<span>'+h(person(r.id).namn)+(r.halv?'<small>Halvsyskon</small>':'')+'</span>'+
      '<span class="syskonstatus">'+h(etikett[r.status])+'</span>'+ikon('merPil')+'</a>').join('')+'</section>';
}

function kustHem() {
  const kort = (id,tid,ort) =>
    '<a class="utgang" href="'+url('trad',id)+'"><span class="over">'+h(ort)+'</span>'+
    '<strong>'+h(person(id).namn)+'</strong><span>'+h(tid)+'</span>'+ikon('merPil')+'</a>';
  const antal = [['trad',personer.length,'Personer'],['karta',platser.length,'Platser'],['kallor',kallor.length,'Källor']];
  return '<section class="hero"><div class="copy">'+
    '<div class="over">'+ikon('kvist')+' Dalsland, Bohuslän och Värmland</div>'+
    '<h1>Magnusson<br><em>och Ljungqvist</em></h1>'+
    '<p>Från skomakarens hem i Nössemark till gårdarna i Tanum och varvet vid Myren. Följ fyra släktgrenar genom kyrkböcker och folkräkningar.</p>'+
    '<div class="handlingar"><a class="primary" href="#grenar/IL1">Utforska antavlan'+ikon('pil')+'</a>'+
    '<button data-sok>'+ikon('sok')+'Sök person</button></div><div class="landskap" aria-hidden="true"></div></div>'+
    '<div class="utgangar">'+kort('GN1','1922–2001','Nössemark')+
    kort('GM1','1925–2017','Gravsatt i Dals-Ed')+kort('IL1','Född 1915','Strömstad')+
    kort('IE1','Född 1914','Tanum')+'</div></section>'+
    '<div class="genvagar">'+antal.map(([vy,n,t])=>'<a href="#'+vy+'"><span>'+ikon(vy)+'</span><strong>'+n+'</strong>'+t+ikon('merPil')+'</a>').join('')+'</div>'+
    '<section class="rapport"><aside class="spar"><div class="over">Övre Knäm och Michigan · 1893–1900</div>'+
    '<h2>Två bröder med samma resmål</h2>'+
    '<p>Den 23 juni 1893 lämnade '+link('IEP1','Hans Malkom Emanuelson')+' Göteborg med <em>Romeo</em> till Hull. Från Liverpool fortsatte han med <em>Majestic</em>. När fartyget kom till New York den 5 juli stod han som nummer 463. Fyra andra resenärer står i samma ordning som på listan från Göteborg.</p>'+
    '<p>Resmålet var Norway i Michigan. Samma ort står vid Oskar Emanuelson, 17 år från Tanum, på <em>Ariostos</em> lista till Hull den 30 april 1897. Det var troligen Hans yngre bror '+link('IE2','Karl Oskar Mattsson')+'. Vilket fartyg Karl Oskar tog över Atlanten är ännu okänt.</p>'+
    '<p>Tre år senare står Hans och Oscar Matson på två rader efter varandra i folkräkningen i Norway. Båda arbetade vid järnvägen. Invandringsåren stämmer, men folkräkningen anger inget släktskap och Oscars födelsemånad är november i stället för oktober. Vid vigseln med '+link('IE3','Matilda Elisabet')+' 1911 var Karl Oskar tillbaka i Knäm.</p>'+
    '<div class="belagg">Källor '+refs({kallor:['TKM27','TKM77','TKM78','TKM79','TKM81','TKM1','TKM25','TKM26','TKM32','NTK2']})+'</div>'+
    '<a href="#trad/IE2">Se Karl Oskar och hans fyra syskon →</a></aside>'+
    '<aside class="spar"><div class="over">Rävö, Håkebytorp och Tofva · 1794–1837</div>'+
    '<h2>Fadern som kom till lysningen</h2>'+
    '<p>När det lystes för '+link('IE13')+' och '+link('IE12')+' år 1837 skrev prästen upp en av de närvarande. Det var Olianas far '+link('IE26')+'. Hans namn är vår säkraste väg bakåt från Tofva.</p>'+
    '<p>Våren 1794 flyttade en pojke med samma namn från Bö i Skee till Håkebytorp med föräldrarna '+link('IE52')+' och '+link('IE53')+' och brodern '+link('IEO1','Olaus')+'. En senare attest anger Rävö i Tjärnö som pojkens födelseort. Vid Olianas dop var en Olaus Mattiesson fadder. Födelseåren för Truls går isär, så sambandet är fortfarande troligt.</p>'+
    '<div class="belagg">Källor '+refs({kallor:['TKM45','TKM50','TKM52','TKM55','TKM56','TKM60']})+'</div>'+
    '<a href="#grenar/IE13">Följ Olianas antavla till Rävö →</a></aside>'+
    '<aside class="spar"><div class="over">Tanum · 1914</div>'+
    '<h2>Edits syskon i Knäm</h2><p>Den 29 december 1914 fick '+link('IE2')+' och '+link('IE3')+
    ' dottern '+link('IE1','Edit Viola')+'. Då fanns redan '+link('IES1','Hans Marenius')+' och '+link('IES2','Ruth Ingegärd')+' i familjen. Alla tre födelseutdragen anger samma gård, Knäm Övre Östergård, samma födelsedagar för föräldrarna och samma vigseldag.</p>'+
    '<p>I Tanums födelseregister finns också '+link('IES3','Elsa Linnea')+' född 1917 och '+link('IES4','Axel Herbert')+' född 1920. För de yngre barnen återstår det att läsa födelsenotiserna.</p>'+
    '<div class="belagg">Källor '+refs({kallor:['SYST1','SYST2','NTK1','NTK2','SYST3']})+'</div>'+
    '<a href="#grenar/IE1">Följ Edit Violas antavla →</a></aside>'+
    '<aside class="spar"><div class="over">Strömstad · 1915</div>'+
    '<h2>Vilka tog över varvet?</h2><p>När '+link('IL1','Nils-Erik')+' föddes i april 1915 var hans far '+
    link('IL2','Nils Gustaf Ljungqvist')+' järnsvarvare. Samma år startade Myrens mekaniska verkstad. År 1971 står Allan Ljungqvist som vd i handelskalendern.</p>'+
    '<p>Bohusläns museum skriver att tre bröder tog över. Födelseregistret pekar på bröderna '+link('ILS1','Allan')+', Nils-Erik och '+link('ILS2','Arne')+' samt systern '+link('ILS3','Maja-Brita')+'. Vilka som ägde varvet är fortfarande oklart.</p>'+
    '<div class="belagg">Källor '+refs({kallor:['ILB1','IL24','IL71','ILM','ILR','SYSF3']})+'</div>'+
    '<a href="#forskning">Se var de säkra leden slutar →</a></aside></section>';
}

function kustForskning() {
  const gren = (id,beskrivning,nasta,k,egna=[]) =>
    '<article class="resultat"><div class="row"><h2>'+link(id)+'</h2><a href="'+url('grenar',id)+'">Antavla ↗</a></div>'+
    '<a class="ortgren" data-gren="'+h(person(id).gren)+'" href="#karta/alla/alla/'+encodeURIComponent(person(id).gren)+'">'+
    '<i class="grenfarg" aria-hidden="true"></i>Visa '+h(person(id).gren)+' på kartan</a>'+
    '<p>'+beskrivning+'</p><div class="belagg">Källor '+refs({kallor:k})+'</div>'+
    '<details open><summary>Belagda föräldraband</summary>'+(band.some(b=>b.barn===id && b.status==='Belagd')?kedjor(id):'<p>Inga föräldraband är ännu belagda för '+link(id)+'.</p>')+
    (egna.length?'<p>Belagda led från de troliga föräldrarna</p>'+egna.map(kedjor).join(''):'')+
    '</details><p class="nasta"><strong>Nästa kontroll</strong>'+nasta+'</p></article>';
  return '<section class="rapport">'+lead('Forskningsläge · 27 december 2026','Hur långt når vi?',
    'Varje kedja följer belagda föräldraband och slutar vid den sista säkert identifierade personen. Ingen av grenarna når ännu 1650 utan luckor.')+
    '<div class="resultatlista">'+
    gren('GN1','Nils troliga föräldrar är skomakaren '+link('GN2')+' och '+link('GN3')+'. Alla fem syskonnamn som familjen uppgett återkommer hos paret. Två söner står som tvillingar i födelseregistret 1913. St. Solum i avskriften för 1922 är troligen samma ort som Stora Solhem i församlingsboken. Läget nära norska gränsen stämmer med familjens minne. För '+link('GN9','Sara Andersdotters')+' far ger källorna olika efternamn.',
      'Läs Nössemark C:9, sidan 51 nr 22, och följ hushållet i AIIa:3 från sidan 319. Kontrollera Saras födelsenotis i C:2 på sidan 5.',['GNK3','GNK9','NF1','SYSF1','SYSN1','SYSN2','SYSN3','NF3','NNK6'],['GN2','GN3'])+
    gren('GM1','Märtas troliga föräldrar är '+link('GM2')+' och '+link('GM3')+'. Gårdshistoriken för Nedre Kilane i Ånimskog nämner Märta, född 1925, tillsammans med '+link('GMS1','Greta')+', '+link('GMS2','Bertil')+' och '+link('GMS3','Irma')+'. Familjen bekräftar att även '+link('GMS4','Lars Reuter')+' var Märtas bror. Det återstår att visa om han var eleven från Låbytorp på skolfotot från Låbyn. Hanna Maria kallas Ottosson i historiken för Nedre Kilane och Johansson i den för Låbytorp.',
      'Sök Märtas födelse den 16 september 1925 i Ånimskog C:9 och Åmåls stad C:15. Följ hushållet på Låbytorp i Mo AIIa:3 och jämför med Hannas bouppteckning 1943.',['GMG1','NF1','SYSF2','SYSR1','SYSR2','NRK7','NHK1','SYSF5','SYSR4'],['GM2','GM3'])+
    gren('IL1','Antavlan och födelseutdraget i Strömstad anger samma födelsedag och föräldrar för Nils-Erik. På faderns sida går spåret till ett husarboställe i Ransberg. Via modern och mormodern når vi båtsmansfamiljen i Skee. I moderns födelsenotis är raden med '+link('IL6','Johan Carl')+' överstruken. Han är därför bara en trolig morfar.',
      'Följ Nils-Erik från Tjädern i Strömstad AIIa:7 och AIIa:10. Sök en vigselnotis som kan bekräfta sambandet med Edit Viola och en aktiebok för Myrens mekaniska verkstad.',['NF2','ILB1','ILG','ILV','IRK4','ILB3','ILH2','IA6','ILM','IL71'])+
    gren('IE1','På Edits fars sida är de sista belagda anorna '+link('IE4')+' och '+link('IE5')+'. För Emanuels trolige far '+link('IE8')+' anger husförhöret i Östad 9 februari 1815. En pojke i Boltorp i Töftedal har födelsedagen 19 februari. Carolinas trolige far '+link('IE10')+' står som rotebåtsman vid vigseln i Lur 1824.</p>'+
      '<p>På moderns sida kan vi följa '+link('IE6')+' till båda föräldrarna och vidare genom '+link('IE13')+' till hennes far '+link('IE26')+'. Längre bak är kopplingen till <a href="#grenar/IE13">familjen från Rävö</a> trolig. Uppgifterna om Truls födelse pekar på tre olika år under 1780-talet.</p>'+
      '<p>För '+link('IE7')+' är modern '+link('IE15')+' belagd. År 1864 kallas Maja Stina styvdotter till '+link('IEH2')+' i Fröstorp. I de äldre notiserna växlar den trolige faderns namn mellan Anders och Andreas.',
      'Jämför Tanum C:5 för 1841, 1842, 1844 och 1848 med husförhören. Sök arvingarna efter Truls och Ingrid i Tofva 1850 och Andreas i Långemyr 1854. Följ Karl Oskars återresa före vigseln 1911.',['TKM16','TKM36','TKM38','TKM39','TKM71','TKM72','TKM47','TKM11','TKM48','TKM45','TKM55','TKM56','TKM68','TKM70','TKM63','TKM65','NTK2'])+
    '</div></section>';
}
