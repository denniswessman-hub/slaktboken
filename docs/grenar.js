'use strict';

// Samma kartbild som översikten, beskuren från Halland till Dalarna.
function regionkarta(selected, mini) {
  const etiketter = {
    Karlanda:[33,7], Torrskog:[33,18], Ärtemark:[33,29], Billingsfors:[33,40,'Billingsfors'],
    Steneby:[33,51], Skallsjö:[33,62], Morup:[33,73], Vinberg:[33,84],
    Malung:[67,6], Sillerud:[67,16], Vårvik:[67,26], AmalStad:[67,36,'Åmål'],
    Laxarby:[67,46], Bäcke:[67,56], Hemsjö:[67,66], Ljungby:[67,76], Alfshög:[67,86]
  };
  const hojd = 380;
  const bredd = hojd * 845.05 / 1080;
  const x = lon => 50 + (lon - 12.31) * bredd / 30;
  const y = lat => 50 + (58.78 - lat) * hojd / 18;
  const orter = platser.filter(p => Object.hasOwn(etiketter,p.id));
  const linjer = orter.map(p=>{
    const [ex,ey] = etiketter[p.id];
    return '<line x1="'+ex+'" y1="'+ey+'" x2="'+x(p.lon)+'" y2="'+y(p.lat)+'"/>';
  }).join('');
  const val = orter.map(p=>{
    const [ex,ey,namn] = etiketter[p.id];
    return '<a href="'+url('karta',p.id)+'" class="ortnamn '+(ex<50?'vanster':'hoger')+
      '" style="left:'+ex+'%;top:'+ey+'%"'+(p.id===selected?' aria-current="location"':'')+'>'+
      h(namn || p.namn)+'</a><span class="ortpunkt" style="left:'+x(p.lon)+'%;top:'+y(p.lat)+'%"></span>';
  }).join('');
  return '<div class="atlas"><div class="region" style="background-size:'+bredd+'% '+hojd+'%;background-position:'+
    (x(3)/(100-bredd)*100)+'% '+(y(72)/(100-hojd)*100)+'%"><svg viewBox="0 0 100 100" aria-hidden="true">'+
    linjer+'</svg>'+val+'</div><div class="compass" aria-hidden="true">N</div>'+
    (mini?'<a class="jump" href="#karta">Visa kartan ↗</a>':'')+'</div>';
}

// Visa fyra led i taget. Den som vill följa en äldre ana kan börja om från personens sida.
function antavla(vald) {
  const valdPerson = person(vald) || root;
  const gren = (id, led, bandTillBarn) => {
    const p = person(id);
    const ar = typ => {
      const f = facts(id).find(x => x.typ === typ);
      const v = f?.datum?.match(/^\d{4}/)?.[0];
      return v ? v + (f.status === 'Belagd' ? '' : '?') : '';
    };
    const f = ar('Född'), d = ar('Död');
    const tid = f && d ? f + '–' + d : f ? 'f. ' + f : d ? 'd. ' + d : '';
    const rubrik = bandTillBarn ? bandTillBarn.roll : 'Utgångspunkt';
    const kort = '<a class="ankort" href="' + url('trad', id) + '">' +
      '<span><b>' + h(rubrik) + '</b>' + (bandTillBarn ? flag(bandTillBarn) : '') + '</span>' +
      '<strong>' + h(p.namn) + '</strong>' + (tid ? '<small>' + tid + '</small>' : '') + '</a>';
    const foraldrar = led > 1 ? band.filter(b => b.barn === id)
      .sort((a,b) => a.roll.localeCompare(b.roll, 'sv'))
      .map(b => gren(b.foralder, led - 1, b)).join('') : '';
    return '<li class="anled-' + led + '">' + kort +
      (foraldrar ? '<ul>' + foraldrar + '</ul>' : '') + '</li>';
  };
  const val = start.map(id =>
    '<a href="' + url('grenar', id) + '"' + (id === valdPerson.id ? ' aria-current="true"' : '') +
    '>' + h(person(id).gren) + '</a>').join('');
  return '<section class="antavla">' +
    '<div class="over">Antavla · Upp till fyra generationer</div>' +
    '<div class="anval"><h1>Släktens grenar</h1>' +
    '<div role="group" aria-label="Välj släktgren">' + val + '</div></div>' +
    '<p class="small">Öppna ett namn för att följa äldre led. Markeringen gäller ett föräldraband i taget. Ett frågetecken efter ett årtal betyder att uppgiften är osäker. <a href="#forskning">Se var de säkra leden slutar.</a></p>' +
    forskningsnotis(valdPerson.id) +
    '<ul class="antrad">' + gren(valdPerson.id, 4) + '</ul></section>';
}

// Ett belagt föräldraband längre bak säger inget om luckan vid den yngre generationen.
function forskningsnotis(id) {
  const konflikt = band.filter(b => b.barn === id && b.status === 'Motstridig');
  if (konflikt.length) return '<p class="forbehall">Källorna motsäger varandra. '+
    h(konflikt[0].text)+' '+refs(konflikt[0])+'</p>';
  if (/^E1(0[5-9]|[1-9]\d)$/.test(id)) return '<p class="forbehall">Separat spår i Hemsjö. '+
    'Sambandet med '+link('E101','Torsten Svensson')+' är olöst. '+refs({kallor:['E12','E13']})+'</p>';
  return '';
}

// Följ varje styrkt led, även när bara en av föräldrarna är identifierad.
function kedjor(id) {
  const stig = (barn, rad) => {
    const sakra = band.filter(b=>b.barn===barn && b.status==='Belagd' && b.kallor.some(k=>find(kallor,k)));
    if (!sakra.length) return '<li>'+rad+'</li>';
    return sakra.map(b=>stig(b.foralder,rad+' <span aria-hidden="true">→</span> '+link(b.foralder))).join('');
  };
  return '<ol>'+stig(id,link(id))+'</ol>';
}

function forskning() {
  const not = (...kallor) => '<div class="belagg">Källor &nbsp; '+refs({kallor})+'</div>';
  const gren = (id,borjan,fynd,fraga,kallor) => {
    const p = person(id);
    return '<article class="resultat"><div class="row"><h2>'+h(p.gren)+'</h2>'+
      '<a href="'+url('grenar',id)+'">Antavla ↗</a></div>'+
      '<p>'+fynd+'</p>'+not(...kallor)+
      '<details><summary>Följ belagda led från '+(borjan[0]===id?h(p.namn):'nästa generation')+'</summary>'+
      borjan.map(kedjor).join('')+'</details><p class="nasta"><strong>Nästa kontroll</strong> '+fraga+'</p></article>';
  };
  return '<section class="rapport">'+lead('Forskningsläge · 25 december 2026','På väg mot 1650',
    'Hur långt går det att följa en gren utan luckor? Öppna kedjorna nedan för att se var varje följd av belagda föräldraband slutar. Ingen av de fyra grenarna har ännu en obruten kedja till 1650.')+
    '<aside class="spar"><div class="over">Billingsfors · Familjen Uddén</div>'+
    '<h2>Vilka var Karl Johans föräldrar?</h2>'+
    '<p>I Billingsfors 1870 står '+link('A30','Karl Johan Uddén')+' som son i hushållet med '+link('A60')+' och '+link('A61')+
    '. År 1878 är Anders och Marit dopvittnen när Karl Johan och '+link('A31')+' låter döpa sin dotter i Höjerud. Två år senare finns båda hushållen på samma sida i Steneby.</p>'+
    '<p>Varför byter kyrkböckerna församling? År 1872 delades Billingsfors mellan Steneby och Laxarby. Familjen kan alltså dyka upp i en annan församlings bok utan att ha flyttat. Marits födelseort leder vidare till <a href="#karta/Malung">Malung i Dalarna</a>.</p>'+
    '<p>Flera längder anger 1853 som Karl Johans födelseår. I vigselboken ser årtalet ut som 1852. För att avgöra frågan behöver vi läsa hans födelsenotis.</p>'+
    not('US1','UF1','US2','UF2','E4','UV1','US3','UV8','E25')+
    '<a href="#grenar/A7">Visa Ruts antavla →</a> · <a href="https://sok.riksarkivet.se/bildvisning/A0056629_00214" target="_blank" rel="noreferrer">Läs högersidan i längden från 1870 ↗</a></aside>'+
    '<aside class="spar"><div class="over">Vårvik · Två familjer på samma sida</div>'+
    '<h2>Två barn födda 1849</h2>'+
    '<p>Längst ned på högersidan i 1860 års längd står två hushåll efter varandra. I det första finns en son skriven ”Joh. A.”. I det andra står dottern ”U. E.”. Båda är födda 1849. Födelseregistret för Stommen ger oss namn att pröva, och syskonens årtal hjälper oss att känna igen familjerna.</p>'+
    '<p>Dottern är '+link('M13','Ulrika Eleonora Jansdotter')+' på Vernbysidan. Sonen är troligen '+link('M10','Johan August Nilsson')+' på Virénsidan. I hans fall återstår en skillnad på tre dagar mellan födelseregistret och två senare kyrkböcker. Placeringen på samma sida säger inget om hur familjerna kände varandra.</p>'+
    not('VR12','VR13','VY4','VY1','VR14','VR11')+
    '<a href="https://sok.riksarkivet.se/bildvisning/A0056079_00289" target="_blank" rel="noreferrer">Öppna uppslaget från 1860 hos Riksarkivet ↗</a></aside>'+
    '<aside class="spar"><div class="over">Hemsjö · Järnholmen 1649–1681</div>'+
    '<h2>Vem var Anders i Järnholmen?</h2>'+
    '<p>År 1668 går det att läsa både förnamn och efternamn vid Järnholmen. Där står '+link('E118','Anders Andersson')+
    '. I längderna 1675 och 1681 står en Anders utan efternamn. På raden efter följer varje gång Nils i Öna. Det hjälper oss att känna igen gården.</p>'+
    '<p>År 1650 står bara ”Anders i Jernholmen”. Året före ser efternamnet ut att börja med Lars[?]. Vi vet ännu inte om det var samma Anders som 1668, eller om mannen i 1668 års längd var far till '+link('E116','Sven Andersson')+'. Ett arvsmål eller en nämndemanslista i Kullings häradsrätt kan hjälpa oss att skilja männen åt.</p>'+
    '<p>En annan möjlig ana i Hemsjö är '+link('E111','Anders Jonsson i Hökhult')+
    '. Födelseåret 1668 kommer från en sammanställning. En Anders Jonson finns på gården 1722. '+
    'Båda spåren har en lucka i Borragården 1785. I födelseregistret heter sonen Thore och i hushållsregistret Torsten.</p>'+
    not('H1','H3','H4','H2','E23','E27','E24','E15','E18','E12','E13')+
    '<a href="https://sok.riksarkivet.se/bildvisning/A0003379_00060" target="_blank" rel="noreferrer">Läs raden för Järnholmen 1668 ↗</a> · '+
    '<a href="https://sok.riksarkivet.se/bildvisning/A0003361_00023" target="_blank" rel="noreferrer">Jämför med 1650 ↗</a></aside>'+
    '<div class="resultatlista">'+
    gren('M2',['M2'],
      'Från '+link('M2')+' går en säker väg via Fritzner och Göran till '+link('B4')+' och '+link('B5')+
      ', född 1791. Två änkor i Kjällsviken hette Elin. Gårdsandelen 13/60 visar att det var '+link('B9')+' som blev änka efter Olof Olofsson och gifte om sig med Nils Andersson. Sonen Nils Olssons plats i familjen är ännu trolig.'+
      '</p><p>Via Hilda Eugenia kan vi nu följa '+link('M11','Sofia Andreasdotter')+' till föräldrarna '+link('M22')+' och '+link('M23')+'. Åldern i dödboken pekar på samma födelsedag som registret i Vårvik, den 16 september 1847.',
      'Följ Nils i Kjällsviken genom Vårvik AI:5 och AI:6 till vigseln 1824. För Johan August behöver födelse och dop jämföras i Vårvik C:5, s. 105.',
      ['R1','R2','VR1','VR2','VR3','VR4','VR5','VR6','VR7','VR9','VR10','VR11'])+
    gren('M3',['M6','M7'],
      'I Hökenäs kan vi nu belägga båda föräldrarna till '+link('M12')+' och båda till '+link('M14')+'. I Krokane knyter fem barns namn och födelseår '+link('M13')+' till modern '+link('M27')+'.'+
      '</p><p>Från '+link('M6')+' och '+link('M7')+' går det därmed att följa samtliga åtta av deras mor- och farföräldrar. Karl och Matilda Elise är fortfarande troliga föräldrar till '+link('M3')+'.',
      'Sök Maj Ingeborg den 19 mars 1916 i Vårvik C:9, s. 93 enligt tidigare forskning. Jämför med arvingarna i Karls bouppteckning i Vedbo häradsrätt 1940.',
      ['VY6','VY7','VY8','VY1','VY2','VY3','VY4','M8','M9','N2','T2'])+
    gren('A2',['A4','A5'],
      'För '+link('A2')+' saknas ännu kyrkboksbelägg för föräldrarna. I Laxarby och Steneby finns samstämmiga uppgifter om '+link('A5')+
      ' och hennes föräldrar. På Vinbergssidan finns klockaren Peter M. Sibbelius 1798. Kopplingen till Olof Fredrik är öppen.',
      'Sök födelsenotisen för Kurt 1924. Följ Anders från Smolmark, där födelseboken anger 19 maj 1855. I Skåpenäs står 9 maj.',
      ['F1','F3','W1','W2','W3','W5','W13','W17','W9'])+
    gren('A3',['A6','A7'],
      'För '+link('A3')+' bygger det första ledet på familjeuppgifter. Från '+link('A7')+' kan vi följa '+link('A15')+' och '+link('A30','Karl Johan Uddén')+' till '+link('A60')+' och '+link('A61')+'. '+
      'Ruts mormor '+link('A31')+' var troligen dotter till '+link('A62')+' och '+link('A63','Maria Eriksdotter')+', som i antavlan kallas Maja. En änkling med namnet Anders Persson dog i Kroken 1887. Dödboken nämner inga barn.</p><p>'+
      'På Hildings sida namnger vigselboken '+link('A54')+' i Runshult som far till Josefina Svensdotter.',
      'Sök Karl Johans födelsenotis i Billingsfors C:3 och jämför med husförhörslängden AI:12, s. 52. Sök Brita Kajsa i en eventuell bouppteckning efter Anders Persson. För Solvig återstår födelsenotisen 1928. I Hemsjö behöver pojken i Borragården 1785 följas fram till vigseln 1812 för att pröva namnen Thore och Torsten.',
      ['F1','F3','E1','E2','E3','US2','UV1','US3','E19','UB7','UB11','UB12','E5','E12','E13'])+
    '</div></section>';
}
