'use strict';

// Samma kartbild som översikten, beskuren runt Västsverige. Linjerna skiljer närliggande orter åt.
function regionkarta(selected, mini) {
  const etiketter = {
    Karlanda:[33,8], Torrskog:[33,22], Ärtemark:[33,36], Skallsjö:[33,58], Morup:[33,81],
    Vårvik:[67,18], Bäcke:[67,36], Hemsjö:[67,55], Ljungby:[67,71], Vinberg:[67,86]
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
    '<p class="small">Öppna ett namn för att läsa källorna och följa äldre led. Markeringen gäller föräldrabandet. Ett frågetecken efter ett årtal betyder att uppgiften är osäker.</p>' +
    '<ul class="antrad">' + gren(valdPerson.id, 4) + '</ul></section>';
}
