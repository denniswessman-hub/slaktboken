'use strict';

// Den andra boken laddar ett eget urval och använder samma kort, karta och antavla.
kartgrenar.clear();
for (const id of window.slakt.start) {
  const p = window.slakt.personer.find(rad=>rad.id===id);
  kartgrenar.set(p.gren,id);
}
kartnamn.splice(0, kartnamn.length,
  ['GNN','IRHOG','ILST','ILSK','IANAV'], ['Ärtemark','GNDALS','IREK','ILRA','IRKY']);

function kustHem() {
  const kort = (id,tid,ort) =>
    '<a class="utgang" href="'+url('trad',id)+'"><span class="over">'+h(ort)+'</span>'+
    '<strong>'+h(person(id).namn)+'</strong><span>'+h(tid)+'</span>'+ikon('merPil')+'</a>';
  const antal = [['trad',personer.length,'Personer'],['karta',platser.length,'Platser'],['kallor',kallor.length,'Källor']];
  return '<section class="hero"><div class="copy">'+
    '<div class="over">'+ikon('kvist')+' Dalsland och Bohuslän</div>'+
    '<h1>Magnusson<br><em>och Ljungqvist</em></h1>'+
    '<p>Från skomakarens hem i Nössemark till varvet vid Myren. Följ fyra grenar genom kyrkböcker, gravregister och gamla industrikalendrar.</p>'+
    '<div class="handlingar"><a class="primary" href="#grenar/IL1">Utforska antavlan'+ikon('pil')+'</a>'+
    '<button data-sok>'+ikon('sok')+'Sök person</button></div><div class="landskap" aria-hidden="true"></div></div>'+
    '<div class="utgangar">'+kort('GN1','1922–2001','Nössemark')+
    kort('GM1','1925–2017','Gravsatt i Dals-Ed')+kort('IL1','Född 1915','Strömstad')+
    kort('IE1','Född 1914 enligt familjen','Födelseort okänd')+'</div></section>'+
    '<div class="genvagar">'+antal.map(([vy,n,t])=>'<a href="#'+vy+'"><span>'+ikon(vy)+'</span><strong>'+n+'</strong>'+t+ikon('merPil')+'</a>').join('')+'</div>'+
    '<section class="rapport"><aside class="spar"><div class="over">Strömstad · 1915</div>'+
    '<h2>Vilka tog över varvet?</h2><p>När '+link('IL1','Nils-Erik')+' föddes i april 1915 var hans far '+
    link('IL2','Nils Gustaf Ljungqvist')+' järnsvarvare. Samma år startade den verkstad som senare blev Myrens mekaniska verkstad. År 1971 bar direktören fortfarande namnet Ljungqvist.</p>'+
    '<p>Nils-Erik är troligen den Erik som enligt familjen drev varvet med tre bröder. Bohusläns museum skriver att tre bröder tog över efter fadern. Vilka som ägde varvet tillsammans återstår att visa.</p>'+
    '<div class="belagg">Källor '+refs({kallor:['ILB1','IL24','IL71','ILM','ILF']})+'</div>'+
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
    gren('GN1','Nils föddes i Nössemark. En avskrift pekar ut skomakaren '+link('GN2')+' och '+link('GN3')+' som hans föräldrar. Båda har kunnat följas till sina egna föräldrar.',
      'Läs Nössemark C:9, sidan 51 nr 22, och jämför med hushållet i Stora Solhem i AIIa:3.',['GNK1','GNK2','GNK3','GNK7','GNK8','GNK9'],['GN2','GN3'])+
    gren('GM1','Märta Gunvor och Nils Yngve delar grav på Dals-Eds kyrkogård. Födelsenamnet Reuter kommer från familjen. Gravregistret anger ingen födelseförsamling.',
      'Sök Märta Gunvor, född 16 september 1925, i 1930 års folkräkning och följ henne till födelseboken.',['GMG1','GMF1'])+
    gren('IL1','Nils-Erik är troligen familjens Erik. Födelseutdraget namnger båda föräldrarna. På faderns sida går spåret till ett husarboställe i Ransberg. Via modern och mormodern når vi båtsmansfamiljen i Skee. I moderns födelsenotis är raden med '+link('IL6','Johan Carl')+' överstruken. Han är därför bara en trolig morfar.',
      'Följ Nils-Erik till ett eget hushåll i Strömstad och pröva kopplingen till Edith. Kontrollera också Gertruds föräldrar i Strömstad AI:20, sidan 379.',['ILF','ILB1','IL24','ILV','IRK4','ILB3','ILH2','IA6'])+
    gren('IE1','Födelsenamnet Matsson och året 1914 kommer från familjen. Flera personer med närliggande namn finns i Bohuslän. Ingen av dem har kunnat knytas säkert till Erik.',
      'Följ Ljungqvist från Tjädern 9 i Strömstad AIIa:7 och AIIa:10. Sök vigsel under både Matsson och Mattsson.',['IEF1','ILG'])+
    '</div></section>';
}
