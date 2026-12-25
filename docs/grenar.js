'use strict';

// Samma kartbild som översikten, beskuren runt Västsverige. Linjerna skiljer närliggande orter åt.
function regionkarta(selected, mini) {
  const etiketter = {
    Karlanda:[33,7], Torrskog:[33,18], Ärtemark:[33,29], Steneby:[33,40], Skallsjö:[33,59],
    Morup:[33,72], Vinberg:[33,83], Sillerud:[67,9], Vårvik:[67,20], Laxarby:[67,31],
    Bäcke:[67,42], Hemsjö:[67,57], Ljungby:[67,71], Alfshög:[67,82]
  };
  const bredd = 465 * 845.05 / 1080;
  const x = lon => 50 + (lon - 12.31) * bredd / 30;
  const y = lat => 50 + (58.22 - lat) * 465 / 18;
  const orter = platser.filter(p => Object.hasOwn(etiketter,p.id));
  const linjer = orter.map(p=>{
    const [ex,ey] = etiketter[p.id];
    return '<line x1="'+ex+'" y1="'+ey+'" x2="'+x(p.lon)+'" y2="'+y(p.lat)+'"/>';
  }).join('');
  const val = orter.map(p=>{
    const [ex,ey] = etiketter[p.id];
    return '<a href="'+url('karta',p.id)+'" class="ortnamn '+(ex<50?'vanster':'hoger')+
      '" style="left:'+ex+'%;top:'+ey+'%"'+(p.id===selected?' aria-current="location"':'')+'>'+
      h(p.namn)+'</a><span class="ortpunkt" style="left:'+x(p.lon)+'%;top:'+y(p.lat)+'%"></span>';
  }).join('');
  return '<div class="atlas"><div class="region" style="background-size:'+bredd+'% 465%;background-position:'+
    (x(3)/(100-bredd)*100)+'% '+(y(72)/(100-465)*100)+'%"><svg viewBox="0 0 100 100" aria-hidden="true">'+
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
    '<aside class="spar"><div class="over">Hemsjö · Ett gårdsnamn år 1650</div>'+
    '<h2>Vem var Anders i Järnholmen?</h2>'+
    '<p>I mantalslängden för 1650 står ”Anders i Jernholmen” på raden ovanför Carl i Nolingared. '+
    'Efternamn saknas. Året före finns en Anders på samma gård med ett namn som ser ut att börja med Lars[?]. '+
    'Det går ännu inte att avgöra om någon av raderna avser den '+link('E118','Anders Andersson')+
    ' som en senare sammanställning nämner på gården.</p>'+
    '<p>En annan möjlig ana i Hemsjö är '+link('E111','Anders Jonsson i Hökhult')+
    '. Födelseåret 1668 kommer från en sammanställning. En Anders Jonson finns på gården 1722. '+
    'Båda spåren har en lucka i Borragården 1785. I födelseregistret heter sonen Thore och i hushållsregistret Torsten.</p>'+
    not('E23','E27','E24','E15','E18','E12','E13')+
    '<a href="https://sok.riksarkivet.se/bildvisning/A0003361_00023" target="_blank" rel="noreferrer">Läs mantalslängden på blad 743, vänstra spalten ↗</a></aside>'+
    '<div class="resultatlista">'+
    gren('M2',['M2'],
      'Från '+link('M2')+' går en säker väg via Fritzner och Göran till '+link('B4')+' och '+link('B5')+
      ', född 1791. I folkräkningen 1870 står Göran som gift son. Tio år senare kallas Maria ”mannens moder”. På en annan linje namnger vigselboken '+link('B6')+' som brudens far.',
      'Jämför Vårvik C:4, s. 120 och 164, med husförhören fram till vigseln 1824. På Mossvikensidan behöver två noteringar om Anders Segolsson skiljas åt.',
      ['M1','M2','R1','R2','D2','R11','R5','R6'])+
    gren('M3',['M6','M7'],
      'Karl och Matilda Elise är troliga föräldrar till '+link('M3')+'. Deras egna föräldrar är belagda. '+link('M15')+
      ' går att följa från födelsen i Grellsbyn 1850 till vigseln och flytten till Hökenäs 1874. På en äldre sidolinje pekar dödsåldern för '+link('N102')+' i Skröfva mot omkring 1753.',
      'Kontrollera Maj Ingeborgs födelsenotis i Vårvik C:9, s. 93. Jämför sedan Skröfva i Laxarbys längder före och efter vigseln 1815.',
      ['F4','T1','T2','N2','N3','N4','N5','N17','N19'])+
    gren('A2',['A4','A5'],
      'För '+link('A2')+' saknas ännu kyrkboksbelägg för föräldrarna. I Laxarby och Steneby finns samstämmiga uppgifter om '+link('A5')+
      ' och hennes föräldrar. På Vinbergssidan finns klockaren Peter M. Sibbelius 1798. Kopplingen till Olof Fredrik är öppen.',
      'Sök födelsenotisen för Kurt 1924. Följ Anders från Smolmark, där födelseboken anger 19 maj 1855. I Skåpenäs står 9 maj.',
      ['F1','F3','W1','W2','W3','W5','W13','W17','W9'])+
    gren('A3',['A6','A7'],
      'För '+link('A3')+' bygger det första ledet på familjeuppgifter. Från '+link('A7')+' går det att följa Anna Maria Uddén till hennes föräldrar i Höjerud. '+
      'På Hildings sida namnger vigselboken '+link('A54')+' i Runshult som far till Josefina Svensdotter.',
      'Sök födelsenotisen för Solvig 1928. Följ pojken i Borragården från födelsen 1785 fram till den föreslagna vigseln 1812 för att pröva namnen Thore och Torsten.',
      ['F1','F3','E1','E2','E3','E5','E12','E13'])+
    '</div></section>';
}
