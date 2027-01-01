'use strict';

// Visa fyra led i taget. Den som vill följa en äldre ana kan börja om från personens sida.
function antavla(vald) {
  const valdPerson = person(vald) || root;
  const gren = (id, led, bandTillBarn) => {
    const p = person(id);
    const ar = typ => {
      const f = facts(id).find(x => x.typ === typ);
      const d = f?.datum || '';
      if (/^omkring \d{4}$/.test(d)) return d.replace('omkring ', 'ca ');
      if (/^\d{4}-talet$/.test(d)) return d+'?';
      if (d.includes(' eller ')) return '';
      const v = d.match(/^\d{4}/)?.[0];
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
    (typeof kustAnor==='function' ? kustAnor(valdPerson) : '') +
    forskningsnotis(valdPerson.id) +
    '<ul class="antrad">' + gren(valdPerson.id, 4) + '</ul></section>';
}

// Ett belagt föräldraband längre bak säger inget om luckan vid den yngre generationen.
function forskningsnotis(id) {
  const konflikt = band.filter(b => b.barn === id && b.status === 'Motstridig');
  if (konflikt.length) return '<p class="forbehall">Källorna motsäger varandra. '+
    h(konflikt[0].text)+' '+refs(konflikt[0])+'</p>';
  if (id==='A16') return '<p class="forbehall">Familjens antavla anger 3 juni 1813 som Nils födelsedag. Den 16 januari samma år fick '+
    link('A32')+' och '+link('A33')+' i Blekemåsa en son som hette Nils. Vi vet ännu inte om han var den Nils som senare bodde i Backagård i Halland. '+
    refs({kallor:['F5','WM15','JH8','WM5']})+'</p>';
  if (['A32','A33'].includes(id)) return '<p class="forbehall">Föräldrarna till pojken i Perstorp är kända. Det är ännu osäkert om han var '+
    link('A16','Nils Wessman i Halland')+'. '+refs({kallor:['WM15','JH8','WM4']})+'</p>';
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
  return '<section class="rapport">'+lead('Forskningsläge · 1 januari 2027','På väg mot 1650',
    'Hur långt går det att följa en gren utan luckor? Öppna kedjorna nedan för att se var varje följd av belagda föräldraband slutar. Ingen av de fyra grenarna har ännu en obruten kedja till 1650.')+
    jamforelselankar()+
    '<aside class="spar"><div class="over">Steneby · Höljerud</div>'+
    '<h2>”Morfader” på Ruts rad</h2>'+
    '<p>När '+link('A7','Rut Linnéa Uddén')+' konfirmerades den 11 oktober 1919 skrev prästen in torparen '+link('A30','Karl Johan Uddén')+' i föräldrakolumnen. Precis ovanför hans namn står det ”Morfader”.</p>'+
    '<p>Rut var två år när hennes mamma '+link('A15')+' dog. I folkräkningen 1910 står hon som ”d.d. Rut Linnea” hos Karl Johan och '+link('A31')+' på Maderna i Höljerud. Förkortningen betyder dotterdotter.</p>'+
    '<p>Fem rader ovanför Rut i konfirmationsboken står '+link('A6')+'. De konfirmerades på olika dagar. Åtta år senare, den 20 november 1927, gifte de sig. Samma dag döptes deras son '+link('A3H','Tage John Hubert Eriksson')+', som då var 17 dagar gammal.</p>'+
    '<p>I Skåpenäs står Hubert på raden ovanför sin lillasyster '+link('A3','Solveig')+'. På familjens handskrivna antavla finns en kort anteckning i hennes ruta, ”sys Hubert”.</p>'+
    '<p>Som vuxen skrev Rut under morfaderns bouppteckning 1933 med namnet Ruth Eriksson. Två år senare var det hon som lämnade uppgifterna om mormoderns dödsbo.</p>'+
    '<p>Om Karl Johan också var Ruts förmyndare är fortfarande oklart. I födelseboken står ”Fader: Okänd”. På faderns sida slutar den belagda kedjan vid Rut.</p>'+
    not('RU35','RU34','RU6','RU36','RU38','RU46','RU41','F1','RU42','RU43','RU44','E1','RU4')+'<a href="#grenar/A7">Visa Ruts antavla →</a></aside>'+
    '<aside class="spar"><div class="over">Malung · Grimsåker</div>'+
    '<h2>Raden som knöt Marit till Steneby</h2>'+
    '<p>I oktober 1849 skrev prästen i Malung ”Attest till Stenby S:n i Dahlsland” på raden för '+link('A61')+'. I Steneby hittar vi henne med samma födelsedatum, den 8 maj 1825, och Malung som födelseort.</p>'+
    '<p>I Grimsåker bodde Marit med föräldrarna '+link('A122')+' och '+link('A123')+'. I Eriks dödsnotis från 1862 står också hans föräldrars namn, '+link('A244')+' och '+link('A245','Anna Ersdotter')+'. Där slutar den belagda kedjan på Eriks sida.</p>'+
    '<p>Marits bror '+link('MTAnders')+' fick den 13 juni 1888 en flyttattest till Amerika med barnen Erik, Karin, Anders Johan och Lars Fredrik. I de svenska handlingarna står ingen ankomstort.</p>'+
    not('ML1','ML2','ML3','E25','ML4','ML5','ML7','ML10','ML15','ML16')+
    '<a href="#grenar/A61">Visa Marits antavla →</a></aside>'+
    '<aside class="spar"><div class="over">Steneby · Höljerud och Högen</div>'+
    '<h2>Två dop och ett namn</h2>'+
    '<p>När '+link('A7','Rut')+' döptes 1904 skrev prästen in hustrun Albertina Jansson i Höljerud som fadder. Vid Eriks dop 1909 står samma namn, nu i Högen.</p>'+
    '<p>Albertina Johannesdotter gifte sig med Gustaf Adolf Jansson 1900. År 1906 flyttade de från Höljerud till Högen. Flytten talar för att det kan vara samma kvinna vid båda dopen. Ingen av dopnotiserna anger hennes födelsedatum eller vem hon var gift med.</p>'+
    not('E1','RU7','RU11','RU8','RU32','RU33')+'<a href="#holjerud/g-albertina">Se Albertinas familj och jämför dopnotiserna →</a></aside>'+
    '<aside class="spar"><div class="over">Perstorp · Blekemåsa</div>'+
    '<h2>Petter och Andreas i gästgivarfamiljen</h2>'+
    '<p>I kyrkboken står att '+link('A32')+' och '+link('A33')+' fick sonen Petter den 10 mars 1815. Dopet var den 12 mars. Registret anger 9 februari som födelsedag. Här följer vi kyrkboken.</p>'+
    '<p>Parets son Andreas föddes den 28 december 1818 och döptes den 1 januari 1819. I kyrkboken står Andreas. Registret använder också sökformen Anders. Det är fortfarande oklart vem anteckningen ”Anders” på familjens antavla syftar på.</p>'+
    '<p>Paret hade en äldre son Nils. Om en bouppteckning efter Hanna finns bevarad kan den visa var han bodde 1864 och hjälpa oss avgöra om han var '+link('A16','Nils Wessman i Halland')+'.</p>'+
    not('JH15','JH16','JH18','JH19','JH17','F5','WM15','JH3','WM4')+'</aside>'+
    '<aside class="spar"><div class="over">Halland · Springfield, Massachusetts</div>'+
    '<h2>Adressen som ledde till Vilma</h2>'+
    '<p>När '+link('A4','Gustaf Harry Wessman')+' kom till New York den 7 december 1911 var han 17 år. Han hade rest med Bayardo från Göteborg till Hull och sedan med Olympic från Southampton. I passagerarlistan uppgav han att han skulle till sin syster på 383 Union Street i Springfield.</p>'+
    '<p>På den adressen bodde Velma M. Wessman enligt folkräkningen 1910. Namnet, åldern och invandringsåret pekar på Gustafs storasyster '+link('S1','Vilma Malvina')+'. Hon hade lämnat Vinberg 1895, också hon som 17-åring.</p>'+
    '<p>Den 12 augusti 1914 skrevs Gustaf in i Köinge i Halland från Amerika. Vi vet ännu inte vad han gjorde i USA, varför han reste eller när han reste hem.</p>'+
    not('GH3','GH4','GH5','GH12','GH9','GH10','GH11','GH6')+'</aside>'+
    '<aside class="spar"><div class="over">Alfshög · Kärreberg</div>'+
    '<h2>Från Amerika till Kärreberg</h2>'+
    '<p>Den 27 december 1902 skrev församlingen in '+link('S2','Jenny Olivia Vessman')+' från ”Amerika”. Samma dag dog hon, 19 år gammal. Inskrivningsdagen säger inte när hon reste. Födelseboken och längderna visar att hon var syster till '+link('A4')+'.</p>'+
    '<p>På gravstenen finns hon tillsammans med '+link('A8')+' och '+link('A9')+'. För att följa resan behöver vi hitta hennes utflyttning före 1902.</p>'+
    not('GS2','GS4','GS5','GS6','W8','V1')+'</aside>'+
    '<aside class="spar"><div class="over">Vårvik · Lofterud och Kråkviken</div>'+
    '<h2>En flytt och två sidnummer</h2>'+
    '<p>På sidan 209 står '+link('M22')+' och '+link('M23','Lisa Persdotter')+'. Hon dog den 5 september 1902. Året därpå flyttade Andreas till Kråkviken. Där, på sidan 162, finns både hänvisningen tillbaka till Lofterud och dagen då han blev änkling. Han dog den 19 september 1905.</p>'+
    not('NO22','NO23')+'</aside>'+
    '<aside class="spar"><div class="over">Billingsfors · Familjen Uddén</div>'+
    '<h2>Vilka var Karl Johans föräldrar?</h2>'+
    '<p>I Billingsfors 1870 står '+link('A30','Karl Johan Uddén')+' som son i hushållet med '+link('A60')+' och '+link('A61')+
    '. År 1878 är Anders och Marit dopvittnen när Karl Johan och '+link('A31')+' låter döpa sin dotter i Höljerud. Två år senare finns båda hushållen på samma sida i Steneby.</p>'+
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
      '</p><p>Via Hilda Eugenia kan vi nu följa '+link('M11','Sofia Andreasdotter')+' till föräldrarna '+link('M22')+' och '+link('M23')+'. Åldern i dödboken pekar på samma födelsedag som registret i Vårvik, den 16 september 1847.'+
      '</p><p>I Mossviken har '+link('B15','Kjerstin 1784')+' och '+link('M44','Anders 1792')+' samma föräldranamn i födelseregistret. Om båda vägarna håller hade Fritzner och Hilda gemensamma anor. I Stommen dog '+link('M21')+' 1884 och '+link('M20')+' 1891. De är troligen föräldrar till Johan August. Spåret till '+link('M306')+' omkring 1670 går genom ett ifrågasatt faderskap för Jonas Johansson.',
      'Följ Nils i Kjällsviken genom Vårvik AI:5 och AI:6 till vigseln 1824. För Johan August behöver födelse och dop jämföras i Vårvik C:5, s. 105.',
      ['R1','R2','VR1','VR2','VR3','VR4','VR5','VR6','VR7','VR9','VR10','VR11','NR44','NR22','NO20','NO21','AN306','AN38'])+
    gren('M3',['M6','M7'],
      'I Hökenäs kan vi nu belägga båda föräldrarna till '+link('M12')+' och båda till '+link('M14')+'. I Krokane knyter fem barns namn och födelseår '+link('M13')+' till modern '+link('M27')+'.'+
      '</p><p>Från '+link('M6')+' och '+link('M7')+' går det därmed att följa samtliga åtta av deras mor- och farföräldrar. Karl och Matilda Elise är fortfarande troliga föräldrar till '+link('M3')+'.'+
      '</p><p>Ulrika är Karls mor och '+link('M15')+' är Matilda Elises mor. Efter en omläsning av dödboken är dödsdagen för '+link('M26')+' rättad till den 29 januari 1894. Åldern passar Jan i Norra Grean. Hans flytt till Vårvik återstår att visa. I Hökenäs är vägen till '+link('M200')+' omkring 1670 fortfarande osäker.',
      'Sök Maj Ingeborg den 19 mars 1916 i Vårvik C:9, s. 93 enligt tidigare forskning. Jämför med arvingarna i Karls bouppteckning i Vedbo häradsrätt 1940.',
      ['VY6','VY7','VY8','VY1','VY2','VY3','VY4','M8','M9','N2','T2','N10','VY5','AN200'])+
    gren('A2',['A2'],
      'Bröderna '+link('CS1','Anders Gösta Harry')+' och '+link('A2','Kurt Allan Rune')+' föddes båda den 26 augusti, med fyra års mellanrum. I Laxarbys födelseutdrag 1920 och 1924 står '+link('A4','Gustaf Harry Vessman')+' och '+link('A5')+' som föräldrar. Familjen bodde i Skåpenäs.'+
      '</p><p>I Stenebys födelsebok hittar vi Ebbas syster '+link('CS8')+'. I Bäcke står deras mor '+link('A11')+' och hennes bror '+link('BAM54')+' i föräldrahemmet 1870. På Vinbergssidan finns klockaren Peter M. Sibbelius 1798. Kopplingen till Olof Fredrik är öppen.'+
      '</p><p>I folkräkningen 1860 står '+link('A8')+' och hans bror Johan Adolf hos '+link('A16')+' och '+link('A17')+'. Här slutar de belagda leden på den här sidan. '+
      'Maria var troligen dotter till smeden '+link('A34')+' och '+link('A35')+'. Födelseboken i Ljungby anger den 17 december 1811, medan dödboksutdraget anger den 17 november.'+
      '</p><p>'+link('A32')+' och '+link('A33')+' i Blekemåsa i Perstorp fick en son Nils den 16 januari 1813. Familjens antavla anger 3 juni för '+link('A16','Nils i Halland')+'. Tre syskonnamn stämmer, men vi saknar en källa som knyter pojken till Halland.'+
      '</p><p>Vid Glasbruket i Perstorp 1744 anger födelseregistret '+link('A128')+' och '+link('A129')+' som föräldrar till '+link('A64')+'. Det återstår att visa att sonen senare blev gästgivarens far. Spåret till '+link('A256')+' i Ivetofta 1660 bygger på familjens träd.',
      'Sök efter Hanna Andersdotters bouppteckning i Norra Åsbo häradsrätt 1864–1865. Anges en son Nils med hemvist i Halland? Följ Nils och Maria från Hellerups säteri i Ljungbys husförhörslängder AI:6 och AI:7 till inflyttningslängden B:1. Följ Anders från Smolmark, där födelseboken anger 19 maj 1855. I Skåpenäs står 9 maj.',
      ['LSC20','LSC24','ST89E','BSC70','W4','L1','WM2','WM10','WM8','WM15','WM16','WM17','WM18','JH2','JH3','JH8','WM4','F1','F3','W1','W2','W3','W5','W13','W17','W9','CA2','ACA32','ACA256'])+
    gren('A3',['A3'],
      'I Laxarbys födelseutdrag för '+link('A3')+' från 1928 står '+link('A6')+' och '+link('A7')+' som föräldrar. I församlingsboken för Skåpenäs står hon som deras dotter, med stavningen Solvig. Från Rut kan vi följa '+link('A15')+' och '+link('A30','Karl Johan Uddén')+' till '+link('A60')+' och '+link('A61')+'. '+
      'Ruts mormor '+link('A31')+' var troligen dotter till '+link('A62')+' och '+link('A63','Maria Eriksdotter')+', som i antavlan kallas Maja. En änkling med namnet Anders Persson dog i Kroken 1887. Dödboken nämner inga barn.</p><p>'+
      'På Hildings sida namnger vigselboken '+link('A54')+' i Runshult som far till Josefina Svensdotter.'+
      '</p><p>I Laxarby går ett annat spår ända till '+link('A8096')+' omkring 1575. Flera släktled bygger där enbart på familjens träd.',
      'Sök Karl Johans födelsenotis i Billingsfors C:3 och jämför med husförhörslängden AI:12, s. 52. Sök Brita Kajsa i en eventuell bouppteckning efter Anders Persson. I Malung behöver vi följa Karin Andersdotter från Östra Utsjö till Grimsåker. Husförhören skiljer sig åt om hennes födelsedag. I Hemsjö behöver pojken i Borragården 1785 följas fram till vigseln 1812 för att pröva namnen Thore och Torsten.',
      ['LSC28','RU41','ML5','ML2','ML13','F1','F3','E1','E2','E3','US2','UV1','US3','E19','UB7','UB11','UB12','E5','E12','E13','CA4','ACA8096'])+
    '</div></section>';
}

// Jämförelsen använder enbart personkort och källor i den offentliga utgåvan.
const sidor = [
  {id:'A2', namn:'Vessman och Eriksson', grenar:['Vessman','Eriksson'], antal:135,
    ingress:'Kurt och Solveig delar grav i Billingsfors. I gravregistret står att Rut dog den 22 maj 1990 och gravsattes den 6 juni.',
    tips:['A2','A3','A7','S2','A16','A10','A64','A8096'],
    fraga:'I familjens träd finns två snarlika familjer Uddén. Åldrarna hos det ena föräldraparet går dåligt ihop med sonens födelseår 1805. Den familjen och dess äldre led ligger utanför antavlan.',
    kallor:['KG2','KG3','KG7','CA4']},
  {id:'M2', namn:'Virén och Vernby', grenar:['Virén','Vernby'], antal:157,
    ingress:'Hade Fritzner och Hilda gemensamma anor? I Mossviken står samma föräldranamn vid Kjerstin 1784 och Anders 1792. Flera led behöver kontrolleras.',
    tips:['B15','M44','M22','M23','M26','M12','M13','M25','M200'],
    fraga:'Enligt årtalen i trädet skulle Börta Halvardsdotter ha varit omkring 13 år när Ingeborg föddes. Släktskapet är därför fortfarande en öppen fråga.',
    kallor:['NR44','NR22','NO22','AN159']}
];

function jamforelselankar(){
  return '<section class="jamval"><h2>Från familjeträd till kyrkbok</h2><p>Jämför uppgifterna i Ancestry med arkivens notiser och se vilka frågor som återstår.</p><div>'+
    sidor.map(s=>'<a href="'+url('jamfor',s.id)+'"><span class="over">'+s.antal+' anpositioner</span><strong>'+s.namn+'</strong>'+ikon('pil')+'</a>').join('')+
    '</div></section>';
}

function jamforelse(id){
  const sida=sidor.find(s=>s.id===id)||sidor[0];
  const urval=new Map();
  for(const k of kallor){
    if(!k.person || !sida.grenar.includes(person(k.person)?.gren)) continue;
    if(!urval.has(k.person)) urval.set(k.person,[]);
    urval.get(k.person).push(k);
  }
  const rank=i=>sida.tips.includes(i)?sida.tips.indexOf(i):sida.tips.length;
  const rader=[...urval].sort(([a],[b])=>rank(a)-rank(b)||person(a).namn.localeCompare(person(b).namn,'sv'));
  const rad=([i,kort])=>{
    const f=facts(i), led=band.filter(b=>b.barn===i);
    const poster=f.filter(o=>['Född','Död','Födelsedatum','Möjlig födelsenotis','Uppgiven dödsdag','Möjlig dödsnotis'].includes(o.typ)||o.status==='Motstridig');
    const konflikt=[...f,...led].some(o=>o.status==='Motstridig');
    const uppgifter=[...new Set(kort.map(k=>k.utdrag))].map(u=>'<p>'+h(u)+'</p>').join('');
    const namn=person(i).namn;
    return '<article class="jamrad" data-gren="'+h(person(i).gren)+'" data-avvikelse="'+konflikt+'">'+
      '<div><span class="over">'+h(person(i).gren)+'</span><h3>'+link(i)+'</h3>'+
      (konflikt?'<span class="tag">Motstridig uppgift</span>':'')+'</div>'+
      '<div><b>Ancestry</b>'+uppgifter+refs({kallor:kort.map(k=>k.id)})+'</div>'+
      '<div><b>Släktboken</b>'+poster.map(o=>'<p>'+h(o.typ)+' '+h(o.datum)+' '+flag(o)+'</p>'+
        (o.status==='Motstridig'&&o.text?'<p>'+h(o.text)+'</p>':'')).join('')+
      led.map(b=>'<p>'+h(b.roll)+' · '+link(b.foralder)+' '+flag(b)+'</p>').join('')+
      '<a class="tillkort" aria-label="Öppna personkort och källor för '+h(namn)+'" href="'+url('trad',i)+'">Personkort och källor →</a></div></article>';
  };
  return '<section class="jamfor"><div class="anval"><div>'+
    sidor.map(s=>'<a href="'+url('jamfor',s.id)+'"'+(s===sida?' aria-current="page"':'')+'>'+s.namn+'</a>').join('')+'</div></div>'+
    lead('Ancestry · '+sida.antal+' anpositioner',sida.namn,sida.ingress)+
    '<p class="small">'+sida.fraga+' '+refs(sida)+'</p>'+
    '<p>En person kan förekomma på flera platser i antavlan. Varje jämfört personkort visas en gång. Listan omfattar även sidogrenar. Familjeträdet är en andrahandskälla. <a href="#forskning">Se var de belagda leden slutar →</a></p>'+
    '<div class="kallfilter"><input type="search" id="jamnamn" placeholder="Sök på namn, år eller ort" aria-label="Sök i jämförelsen">'+
    '<select id="jamgren" aria-label="Välj gren"><option value="">Båda grenarna</option>'+sida.grenar.map(g=>'<option>'+g+'</option>').join('')+'</select>'+
    '<label><input id="jamkonflikt" type="checkbox"> Personer med motstridiga uppgifter</label><span class="small" role="status"></span></div>'+
    rader.map(rad).join('')+'</section>';
}

function bindJamforelse(){
  const rader=Array.from(document.querySelectorAll('.jamrad'),rad=>({rad,text:soktext(rad.textContent)}));
  const filtrera=()=>{
    const fraga=soktext($('#jamnamn').value.trim()), gren=$('#jamgren').value, konflikt=$('#jamkonflikt').checked;
    let antal=0;
    for(const {rad,text} of rader){
      rad.hidden=!text.includes(fraga)||(gren!==''&&rad.dataset.gren!==gren)||(konflikt&&rad.dataset.avvikelse!=='true');
      if(!rad.hidden) antal++;
    }
    $('.jamfor [role="status"]').textContent=antal+' av '+rader.length+' personer';
  };
  $('.jamfor .kallfilter').addEventListener('input',filtrera);
  filtrera();
}

// Hushållen har egna person- och käll-id:n och ingår inte i huvudbokens anlinjer.
function holjerud(id) {
  const grupper = window.slakt.holjerud;
  const grupp = grupper.find(g=>find(g.personer,id)) || grupper[0];
  const p = find(grupp.personer,id) || find(grupp.personer,grupp.ingang[0]);
  const kort = k=>find(grupp.personer,k);
  const vag = k=>url('holjerud',k);
  const ar = x=>[x.fodd.slice(0,4),x.dod.slice(0,4)].filter(Boolean).join('–');
  const datum = d=>d.length===10 ? new Date(d+'T12:00Z').toLocaleDateString('sv-SE',{
    year:'numeric',month:'long',day:'numeric',timeZone:'UTC'
  }) : d;
  const val = x=>'<option value="'+h(x.id)+'"'+(x===p?' selected':'')+'>'+
    h([x.namn,ar(x)].filter(Boolean).join(' · '))+'</option>';
  const listor = '<optgroup label="Börja i ett träd">'+
    grupper.flatMap(g=>g.ingang.map(k=>val(find(g.personer,k)))).join('')+'</optgroup>'+
    grupper.map(g=>'<optgroup label="'+h(g.namn)+'">'+
    g.personer.filter(x=>!g.ingang.includes(x.id)).map(val).join('')+'</optgroup>').join('');
  const ingangar = grupper.map(g=>'<div class="bygd-familj"'+(g===grupp?' data-aktiv':'')+'>'+
    '<span>'+h(g.namn)+'</span>'+g.ingang.map(k=>'<a href="'+vag(k)+'"'+(k===p.id?' aria-current="page"':'')+'>'+
      h(find(g.personer,k).namn)+'</a>').join('')+'</div>').join('');
  const hem = grupp.familjer.find(f=>f.barn.includes(p.id));
  const egna = grupp.familjer.filter(f=>[f.mor,f.far].includes(p.id));
  const syskon = hem ? grupp.familjer.filter(f=>(f.far&&f.far===hem.far)||(f.mor&&f.mor===hem.mor))
    .flatMap(f=>f.barn).filter(k=>k!==p.id) : [];
  const ruta = (k,roll)=>k ? '<a href="'+vag(k)+'"><small>'+roll+'</small><strong>'+
    h(kort(k).namn)+'</strong><span>'+h(ar(kort(k)))+'</span></a>' : '';
  const foraldrar = hem ? '<div class="parents">'+ruta(hem.far,'Far')+ruta(hem.mor,'Mor')+
    '</div><div class="stem"></div>' : '';
  const familjer = egna.map(f=>{
    const make = f.far===p.id ? f.mor : f.far;
    const par = make ? '<div class="bygd-par"><span>'+(f.vigsel?'Vigsel '+h(datum(f.vigsel)):f.barn.length?'Barn med':'Makar')+
      '</span><a href="'+vag(make)+'">'+h(kort(make).namn)+'</a></div>' : '';
    const barn = f.barn.map(k=>ruta(k,kort(k).kon==='M'?'Son':'Dotter')).join('');
    return '<div class="bygd-led">'+par+(barn?'<div class="stem"></div><div class="children">'+barn+'</div>':'')+'</div>';
  }).join('');
  const delarMor = syskon.some(k=>!hem.barn.includes(k));
  const sidor = syskon.length ? '<div class="bygd-syskon"><b>Syskon'+(delarMor?' via modern':'')+
    '</b><div>'+syskon.map(k=>'<a href="'+vag(k)+'">'+h(kort(k).namn)+' <small>'+h(ar(kort(k)))+'</small></a>').join('')+'</div></div>' : '';
  const kallor = [...new Set([...p.kallor,...(hem?.kallor||[]),...egna.flatMap(f=>f.kallor)])];
  const bildlankar = kallor.map(k=>{
    const rad = grupp.kallor[k];
    return '<a class="bygd-bild" target="_blank" rel="noreferrer" href="https://sok.riksarkivet.se/bildvisning/'+
      h(rad.bild)+'">'+h(rad.titel)+' <span aria-hidden="true">↗</span></a>';
  }).join('');
  const dop = '<aside class="bygd-dop"><div class="over">Steneby · 1904–1909</div><h2>Vem var dopvittnet?</h2>'+
    '<p>Vid <a href="#kallor/E1">Ruts dop 1904</a> står Albertina Jansson i Höljerud. Vid '+
    '<a href="#kallor/RU33">Eriks dop 1909</a> står en kvinna med samma namn i Högen. '+
    '<a href="#holjerud/g-albertina">Albertina Johannesdotter</a>, gift Jansson, '+
    '<a href="#kallor/RU32">flyttade dit 1906</a>. Hon kan ha varit fadder vid båda dopen. '+
    'Dopnotiserna visar inget släktskap mellan familjerna.</p></aside>';
  return '<section class="bygd"><div class="over">Steneby · Lokalhistoria</div><h1>Familjer i Höljerud</h1>'+
    '<p>Följ fem familjer kring sekelskiftet 1900. Träden visar ett urval av hushållen i kyrkböckerna och hålls åtskilda från släktens antavla.</p>'+
    '<div class="bygd-val" role="group" aria-label="Välj familj">'+ingangar+'</div>'+
    '<div class="bygd-rubrik"><div class="over">'+h(grupp.namn)+'</div><select id="bygd-person" aria-label="Alla personer i Höljerud">'+listor+'</select></div>'+
    '<div class="split"><div><div class="tree">'+foraldrar+'<div class="focus"><small>Vald person</small><strong>'+
    h(p.namn)+'</strong><span>'+h(ar(p))+'</span></div>'+familjer+'</div>'+sidor+
    '<p class="small">Välj ett namn för att följa familjen. Syskonskaror kan vara ofullständiga. Där ett efternamn saknas visas bara förnamnen.</p></div>'+
    '<div class="bygd-text"><h2>'+h(p.namn)+'</h2>'+
    (p.fodd?'<p><b>Född</b> '+h(datum(p.fodd))+(p.ort?' i '+h(p.ort):'')+'</p>':'')+
    (p.dod?'<p><b>Död</b> '+h(datum(p.dod))+'</p>':'')+
    (p.notis?'<p class="bygd-notis">'+h(p.notis)+'</p>':'')+
    '<h3>Person och familj i arkivet</h3>'+bildlankar+'</div></div>'+dop+'</section>';
}
