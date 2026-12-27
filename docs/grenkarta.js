'use strict';

// I Magnusson-boken har alla kartlagda personer en gren. Ortsvyn räknar
// varje ort en gång per gren, oavsett hur många notiser som finns där.
function grenkarta(karta){
  const val=karta.querySelector('.grenfilter select'), nyckel=karta.querySelector('.grenlista');
  const katalog=$('#ortkatalog'), detaljer=$('#ortposter');
  const grenAv=new Map(personer.map(p=>[p.id,p.gren]));
  const grenar=rader=>[...new Set(rader.map(f=>grenAv.get(f.person)))].filter(g=>kartgrenar.has(g)).sort();
  const kod=location.hash.split('/')[3];
  val.value=[...kartgrenar.keys()].find(g=>encodeURIComponent(g)===kod)||'';
  karta.querySelector('.kartverktyg').before(nyckel);

  function adress(ort,sekel){
    if(!ort && !sekel && !val.value) return '#karta';
    return url('karta',ort?.id||'alla')+(val.value?'/'+(sekel||'alla')+'/'+encodeURIComponent(val.value):sekel?'/'+sekel:'');
  }

  // Dela markören i lika stora fält när flera grenar har uppgifter på orten.
  function markering(namn){
    const farger=namn.map((g,i)=>'var(--'+g+') '+100*i/namn.length+'% '+100*(i+1)/namn.length+'%');
    return farger.length>1?'linear-gradient(to bottom, '+farger.join(', ')+')':'var(--gren)';
  }
  function uppdatera(orter,tidsposter){
    val.parentElement.hidden=nyckel.hidden=false;
    const antal=new Map(), urval=[];
    for(const ort of orter){
      const alla=grenar(tidsposter(ort));
      for(const g of alla) antal.set(g,(antal.get(g)||0)+1);
      const namn=alla.filter(g=>!val.value||g===val.value);
      if(namn.length) urval.push(ort);
      const punkt=document.getElementById('punkt-'+ort.id);
      if(!punkt) continue;
      const knapp=punkt.previousElementSibling;
      const linje=document.getElementById('linje-'+ort.id);
      for(const del of [punkt,knapp,linje]){
        del.dataset.gren=namn[0]||'';
        del.dataset.grenar=namn.join(' ');
        del.style.setProperty('--markering',markering(namn));
      }
      knapp.title=ort.namn+' · '+namn.join(' och ');
      knapp.setAttribute('aria-label',knapp.title);
    }
    visaKartgrenar(val.value,g=>antal.get(g)||0,'ort');
    return urval;
  }

  const bricka=g=>'<span class="ortgren" data-gren="'+h(g)+'"><i class="grenfarg" aria-hidden="true"></i>'+h(g)+'</span>';
  function visaLista(orter,vald,poster,lankTill){
    peka();
    const lista=[...orter].sort((a,b)=>a.namn.localeCompare(b.namn,'sv'));
    const rubrik=val.value||$('.sekel select').value?'Orter i urvalet':'Alla orter';
    katalog.innerHTML='<h2 tabindex="-1" id="ortlista">'+rubrik+'</h2>'+
      (lista.length?lista.map(ort=>{
        const rader=poster(ort), antal=new Set(rader.map(f=>f.person)).size;
        return '<a class="ortrad" href="'+lankTill(ort)+'" data-ort-id="'+h(ort.id)+'"'+
          (ort===vald?' aria-current="location"':'')+'><span><strong>'+h(ort.namn)+'</strong>'+
          '<span class="ortgrenar">'+grenar(rader).map(bricka).join('')+
          (document.getElementById('punkt-'+ort.id)?'':'<span class="small">Utan kartpunkt</span>')+'</span></span>'+
          '<span class="ortantal">'+antal+(antal===1?' person':' personer')+'</span>'+ikon('merPil')+'</a>';
      }).join(''):'<p>Välj en annan gren eller tidsperiod.</p>');
    if(!vald) return;
    if(!document.getElementById('punkt-'+vald.id)){
      detaljer.querySelector('.radantal').append(' · Utan kartpunkt');
    }
    const allaAr=detaljer.querySelector('.radantal a');
    if(allaAr) allaAr.href=adress(vald,'');
    const rader=poster(vald);
    detaljer.querySelectorAll('.item').forEach((post,i)=>{
      post.insertAdjacentHTML('afterbegin',bricka(grenAv.get(rader[i].person)));
    });
  }

  // Koppla ortlistan till markörerna även när man bläddrar med tangentbordet.
  function peka(id){
    for(const del of karta.querySelectorAll('.etiketter [data-plats]')){
      del.classList.toggle('utpekad',del.dataset.plats===id);
    }
  }
  katalog.onfocusin=katalog.onpointerover=e=>peka(e.target.closest('.ortrad')?.dataset.ortId);
  katalog.onpointerleave=katalog.onfocusout=()=>peka();
  katalog.onclick=e=>{
    const rad=e.target.closest('.ortrad');
    if(rad?.hash!==location.hash || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    $('#ortdetalj')?.focus();
    $('#ortdetalj')?.scrollIntoView();
  };

  // Förhandsvisa en gren utan att byta urval eller avbryta ett pågående kartbesök.
  function framhav(g){
    for(const del of karta.querySelectorAll('.region [data-gren]')){
      const namn=del.dataset.grenar||del.dataset.gren;
      del.classList.toggle('nedtonad',Boolean(g && !val.value && !namn.split(' ').includes(g)));
    }
  }
  nyckel.onpointerover=e=>{if(e.pointerType==='mouse') framhav(e.target.closest('button')?.dataset.gren)};
  nyckel.onpointerleave=()=>framhav();
  nyckel.onfocusin=e=>{if(e.target.matches(':focus-visible')) framhav(e.target.dataset.gren)};
  nyckel.onfocusout=()=>framhav();
  val.addEventListener('change',()=>framhav());

  return {
    adress,uppdatera,visaLista,
    filtrera:rader=>val.value?rader.filter(f=>grenAv.get(f.person)===val.value):rader,
    // Centrera området mellan Strömstad och Ransberg med plats för ortnamn på sidorna.
    utsnitt:{lon:12.71,lat:58.86,skala:(b,h,personlage)=>personlage?Math.min(b/126,h/116):Math.min(b/246,h/142)}
  };
}
