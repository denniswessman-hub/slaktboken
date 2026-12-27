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
    '<section class="rapport"><aside class="spar"><div class="over">Tanum · 1914</div>'+
    '<h2>Vem var Edit Viola?</h2><p>Den 29 december 1914 fick '+link('IE2')+' och '+link('IE3')+
    ' dottern '+link('IE1','Edit Viola')+'. Familjen bodde på Knäm Övre Östergård. I födelseutdraget står också föräldrarnas födelsedagar och dagen då de gifte sig. Alla tre datum stämmer med familjens antavla.</p>'+
    '<p>Vigselutdraget visar vägen vidare till Matilda Elisabets hem i Tofva. Där finns hon i födelseboken 1884 som dotter till '+link('IE6')+' och '+link('IE7')+'.</p>'+
    '<div class="belagg">Källor '+refs({kallor:['NTK1','NTK2','NTK4','NF2']})+'</div>'+
    '<a href="#grenar/IE1">Följ Edit Violas antavla →</a></aside>'+
    '<aside class="spar"><div class="over">Strömstad · 1915</div>'+
    '<h2>Vilka tog över varvet?</h2><p>När '+link('IL1','Nils-Erik')+' föddes i april 1915 var hans far '+
    link('IL2','Nils Gustaf Ljungqvist')+' järnsvarvare. Samma år startade den verkstad som senare blev Myrens mekaniska verkstad. År 1971 bar direktören fortfarande namnet Ljungqvist.</p>'+
    '<p>På antavlan anges Nils-Erik som båtbyggmästare. Enligt familjen drev Erik varvet med tre bröder. Bohusläns museum skriver att tre bröder tog över efter fadern. Vilka som ägde varvet tillsammans återstår att visa.</p>'+
    '<div class="belagg">Källor '+refs({kallor:['ILB1','IL24','IL71','ILM','ILF','NF2']})+'</div>'+
    '<a href="#forskning">Se var de säkra leden slutar →</a></aside></section>';
}

function kustForskning() {
  const gren = (id,beskrivning,nasta,k,egna=[]) =>
    '<article class="resultat"><div class="row"><h2>'+link(id)+'</h2><a href="'+url('grenar',id)+'">Antavla ↗</a></div>'+
    '<p>'+beskrivning+'</p><div class="belagg">Källor '+refs({kallor:k})+'</div>'+
    '<details open><summary>Belagda föräldraband</summary>'+(band.some(b=>b.barn===id && b.status==='Belagd')?kedjor(id):'<p>Inga föräldraband är ännu belagda för '+link(id)+'.</p>')+
    (egna.length?'<p>Separata kedjor efter ett osäkert led</p>'+egna.map(kedjor).join(''):'')+
    '</details><p class="nasta"><strong>Nästa kontroll</strong>'+nasta+'</p></article>';
  return '<section class="rapport">'+lead('Forskningsläge · 27 december 2026','Hur långt når vi?',
    'Varje kedja följer belagda föräldraband och slutar vid den sista säkert identifierade personen. Ingen av grenarna når ännu 1650 utan luckor.')+
    '<div class="resultatlista">'+
    gren('GN1','Antavlan och avskriften av födelseboken i Nössemark anger skomakaren '+link('GN2')+' och '+link('GN3')+' som Nils föräldrar. I folkräkningen 1870 står Karl Ludvigs far '+link('GN4')+' som gift son i hushållet hos '+link('GN8')+'. För '+link('GN9','Sara Andersdotters')+' far ger källorna olika efternamn.',
      'Läs Nössemark C:9, sidan 51 nr 22, och jämför med hushållet i Stora Solhem i AIIa:3. Kontrollera Saras födelsenotis i C:2 på sidan 5.',['GNK3','GNK8','GNK10','NF1','NNK1','NF3','NNK6'],['GN2','GN3'])+
    gren('GM1','Märta Gunvor och Nils Yngve delar grav i Dals-Ed. Enligt antavlan föddes Märta i Ånimskog och hade föräldrarna '+link('GM2')+' och '+link('GM3')+'. Sambandet med Märta är ännu osäkert. I Silleruds födelsebok står Georg Emanuel, där antavlans andra förnamn kan läsas som Samuel. Hanna Maria finns i Djupslund hos '+link('GM6')+' och '+link('GM7')+'.',
      'Kontrollera Märtas födelse den 16 september 1925 i Ånimskog C:9 och sök efter Hannas bouppteckning i Tössbo häradsrätt 1943.',['GMG1','NF1','NRK1','NRK5','NRK7','NHK1','NHK2'],['GM2','GM3'])+
    gren('IL1','Antavlan och födelseutdraget i Strömstad anger samma födelsedag och föräldrar för Nils-Erik. På faderns sida går spåret till ett husarboställe i Ransberg. Via modern och mormodern når vi båtsmansfamiljen i Skee. I moderns födelsenotis är raden med '+link('IL6','Johan Carl')+' överstruken. Han är därför bara en trolig morfar.',
      'Följ Nils-Erik från Tjädern i Strömstad AIIa:7 och AIIa:10. Sök en vigselnotis som kan bekräfta sambandet med Edit Viola.',['NF2','ILB1','ILG','ILV','IRK4','ILB3','ILH2','IA6'])+
    gren('IE1','Edit Viola föddes den 29 december 1914 i Tanum. Föräldrarna '+link('IE2')+' och '+link('IE3')+' gifte sig den 28 april 1911. Deras egna födelsenotiser leder vidare till fyra föräldrar i Övre Knäm Nordgård och Tofva.',
      'Följ hushållen i Tanums husförhörslängder på sidan 482 omkring 1879 och sidan 860 omkring 1884. Sök Edit Violas flytt från Knäm i församlingsböckerna.',['NTK1','NTK2','NTK3','NTK4','NF2'])+
    '</div></section>';
}
