
"use strict";
const $ = selector => document.querySelector(selector);
const byId = id => drinks.find(d => d.id === Number(id));
const image = (d,lazy=false) => `<img ${lazy?'loading="lazy"':''} decoding="async" width="250" height="625" src="assets/cans/${d.file}.webp" alt="Банка ${d.name}">`;
const icon = id => `<svg aria-hidden="true" class="icon"><use href="#${id}"/></svg>`;
const free = d => d.series === 'Ultra' || d.id === 18 || d.id === 21;
const still = d => d.series === 'Java' || d.series === 'Rehab';
const series = ['Все','Original','Ultra','Juice','Java','Rehab'];
const storage = 'monster-atlas.saved.v1';
const saved = new Set();
try {
  const data = JSON.parse(localStorage.getItem(storage));
  if (Array.isArray(data)) data.filter(id => byId(id)).forEach(id => saved.add(+id));
} catch {}
const state = { category: 'Все', favorites: false, scale: 'can' };
const modal = $('#detail');
const grid = $('#cards');
let activeDrink = null;
let toastTimer;
const normalize = text => text.trim().toLowerCase().replaceAll('ё','е').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\d]+/gu,' ').trim();
const terms = new Map(drinks.map(d=>[d.id,normalize(`Monster Energy ${d.name} ${d.series} ${d.taste} ${d.keywords} ${d.art} ${free(d)?'без сахара zero sugar':''} ${still(d)?'без газа':''}`)]));
const tell = message => {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  toastTimer = setTimeout(()=>$('#toast').classList.remove('visible'),2100);
};
function navigate(id) {
  if (location.hash !== '#'+id) history.pushState(null,'','#'+id);
  $('#'+id).scrollIntoView();
}
function saveLabel(d) {
  return (saved.has(d.id) ? 'Удалить из избранного' : 'Добавить в избранное')+' — '+d.name;
}
function saveButton(d,full=false) {
  return `<button class="${full?'btn outline':'save'}" data-save="${d.id}" aria-pressed="${saved.has(d.id)}" aria-label="${saveLabel(d)}">${icon('heart')}${full?`<span>${saved.has(d.id)?'В избранном':'В избранное'}</span>`:''}</button>`;
}
function toggleSave(id) {
  if(saved.has(id)) saved.delete(id); else saved.add(id);
  let stored=true;
  try {localStorage.setItem(storage,JSON.stringify([...saved]))} catch {stored=false}
  const d = byId(id);
  document.querySelectorAll(`[data-save="${id}"]`).forEach(button=>{
    button.setAttribute('aria-pressed',saved.has(id));
    button.setAttribute('aria-label',saveLabel(d));
    const label = button.querySelector('span');
    if (label) label.textContent=saved.has(id)?'В избранном':'В избранное';
  });
  $('#saved-count').textContent=saved.size;
  if (state.favorites) {
    const nextFocus = Math.max(0,displayed.findIndex(d=>d.id===id));
    render();
    if (!modal.open) (grid.querySelectorAll('.save')[Math.min(nextFocus,displayed.length-1)] || grid.querySelector('button') || $('#saved')).focus({preventScroll:true});
  }
  let message = saved.has(id) ? 'Добавлено в избранное' : 'Убрано из избранного';
  if(!stored) message += ' только в этой вкладке';
  collection.showShelf();
  if(!modal.open) tell(message);
  else $('#modal-status').textContent=message;
}
function card(d) {
  return `<article class="card" style="--tint:${d.color}">
    <div class="card-photo paint">${image(d,true)}<span class="series-label">${d.series}</span>${collection.badge(d.id)}</div>
    <div class="card-body">
      <h3><button class="open" data-open="${d.id}" aria-haspopup="dialog">${d.name}</button></h3>
      <p>${d.taste}</p>
      <div class="metrics"><span>${d.ml} мл</span><span>Кофеин <b>${d.caffeine} мг</b></span></div>
    </div>${saveButton(d)}
  </article>`;
}
let displayed=[];
$('#series').innerHTML=series.map(name=>`<button data-series="${name}">${name}</button>`).join('');
function render() {
  const query = normalize($('#search').value).split(' ');
  const sugar = $('#sugar').checked, flat = $('#flat').checked, sort = $('#sort').value;
  const filtered = sugar || flat || sort!=='default';
  displayed=drinks.filter(d=>
    (state.category==='Все'||state.category===d.series) && (!state.favorites||saved.has(d.id)) &&
    (!sugar||free(d)) && (!flat||still(d)) && query.every(word=>terms.get(d.id).includes(word)));
  if(sort==='name') displayed.sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==='energy') displayed.sort((a,b)=>a.calories-b.calories);
  if(sort==='caf') displayed.sort((a,b)=>a.caffeine-b.caffeine);
  $('#number').textContent=displayed.length;
  $('#status').textContent='Найдено напитков — '+displayed.length;
  $('#saved-count').textContent=saved.size;
  $('#saved').setAttribute('aria-pressed',state.favorites);
  $('#series').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.series===state.category));
  $('#filters').classList.toggle('active',filtered);
  const tags=[];
  if(state.favorites) tags.push(['saved','Избранное']);
  if($('#filter-opts').hidden){
    if(sugar) tags.push(['sugar','Без сахара']);
    if(flat) tags.push(['flat','Без газа']);
    if(sort!=='default') tags.push(['sort',$('#sort').selectedOptions[0].textContent]);
  }
  $('#applied').innerHTML=tags.map(([key,title])=>`<button class="tag" data-remove="${key}" aria-label="Убрать фильтр ${title}">${title}${icon('cross')}</button>`).join('');
  $('#applied').hidden=!tags.length;
  const emptySaved=state.favorites && saved.size===0;
  grid.innerHTML=displayed.length?displayed.map(card).join(''):`<div class="no-match"><h3>${emptySaved?'Избранное пока пусто':'Совпадений нет'}</h3>
  <p>${emptySaved?'Нажми на сердце в карточке, чтобы сохранить вкус.':'Попробуй другое название или убери часть фильтров.'}</p>
  <button class="btn" data-reset>Показать весь каталог</button></div>`;
}
function reset(category='Все',favorites=false) {
  state.category=category;
  state.favorites=favorites;
  $('#sort').value='default';
  $('#search').value='';
  $('#sugar').checked=$('#flat').checked=false;
  $('#filter-opts').hidden=true;
  $('#filters').setAttribute('aria-expanded','false');
  render();
}
$('#search').addEventListener('input',render);
$('#filter-opts').addEventListener('change',render);
$('#filters').onclick=()=>{
  const panel=$('#filter-opts');
  panel.hidden=!panel.hidden;
  $('#filters').setAttribute('aria-expanded',!panel.hidden);
  render();
};
$('#saved').onclick=()=>{reset('Все',!state.favorites);navigate('catalog')};
document.addEventListener('click',event=>{
  const item=event.target.closest('button');
  if(!item) return;
  const data=item.dataset;
  if(data.open) showProduct(+data.open, item.closest(".card")?.querySelector("img"));
  if(data.save) { toggleSave(+data.save); if(item.isConnected && saved.has(+data.save)) fx.like(item); }
  if(data.series){state.category=data.series;render();fx.deal(grid)}
  if(data.reset!==undefined){reset();$('#series button').focus({preventScroll:true})}
  if(data.remove){
    if(data.remove==='saved') state.favorites=false;
    else if(data.remove==='sort') $('#sort').value='default';
    else $('#'+data.remove).checked=false;
    render();
    $('#filters').focus({preventScroll:true});
  }
  if(data.browse){reset(data.browse);navigate('catalog')}
  if(data.scale){state.scale=data.scale;fillFacts()}
});
document.querySelectorAll('a[href="#catalog"]').forEach(link=>link.addEventListener('click',()=>reset()));
$('#random').onclick=()=>{
  const options=drinks.filter(d=>d.id!==activeDrink);
  fx.spin(options[Math.floor(Math.random()*options.length)],showProduct);
};
function showProduct(id,origin) {
  const d=byId(id);
  activeDrink=id;
  const similar=byId(d.pair);
  $('#product').innerHTML=`
    <div class="product-art paint" style="--tint:${d.color}">${image(d)}</div>
    <div class="product-copy">
      <p class="sub">${d.series}${free(d)?' · Без сахара':''}${still(d)?' · Без газа':''}</p>
      <h2 id="product-title">${d.name}</h2><p class="flavor">${d.taste}</p>
      <p>${d.review}</p>
      <dl><div><dt>Объём</dt><dd>${d.ml} мл</dd></div><div><dt>Кофеин</dt><dd>${d.caffeine} мг</dd></div>
      <div><dt>Калорийность</dt><dd>${d.calories} ккал</dd></div></dl>
      <a class="photo-source" href="${d.url}" rel="noopener" target="_blank">Данные на банку и фото · Monster Energy США</a>
      ${collection.rating(d)}
      <h3>Как узнать банку</h3><p>${d.art}</p>
      <div class="actions">${saveButton(d,true)}<button class="btn dark" id="compare-this">${icon('compare-icon')}Сравнить</button></div>
      <button class="neighbor" data-open="${similar.id}">Похожий вкус <strong>${similar.name}</strong></button>
      <p class="source-note" id="modal-status" role="status"></p>
    </div>`;
  $('#compare-this').onclick=()=>{
    modal.close();
    choosePair(d.id,d.pair);
    fx.readyDuel();
    navigate('compare');
  };
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  $('#close').focus({preventScroll:true});
  fx.openProduct(origin);
}
$('#close').onclick=()=>modal.close();
modal.addEventListener('click',event=>{
  if(event.target===modal)modal.close();
});


function choosePair(a,b) {
  for (const [slot,id] of [['a',a],['b',b]]) {
    const host=$('#option-'+slot);
    const d=byId(id);
    host.style.setProperty('--tint',d.color);
    host.innerHTML=`<div class="paint">${image(d,true)}</div>
      <select id="pick-${slot}" aria-label="${slot==='a'?'Первый':'Второй'} напиток">${series.slice(1).map(category=>
        `<optgroup label="${category}">${drinks.filter(p=>p.series===category).map(p=>
          `<option value="${p.id}"${id===p.id?' selected':''}>${p.name}</option>`).join('')}</optgroup>`).join('')}</select>`;
    const select=host.querySelector('select');
    select.addEventListener('change',()=>{
      const chosen=byId(select.value);
      const other=$('#pick-'+(slot==='a'?'b':'a'));
      if(chosen.id===+other.value){
        other.value=select.dataset.previous;
        updateImage(other);
      }
      updateImage(select);
      fillFacts();
    });
    select.dataset.previous=id;
  }
  fillFacts();
}
function updateImage(select){
  const d=byId(select.value);
  select.dataset.previous=d.id;
  select.parentElement.style.setProperty('--tint',d.color);
  select.previousElementSibling.innerHTML=image(d);
  fx.change(select.previousElementSibling);
}
function fillFacts(){
  const pair=[$('#pick-a'),$('#pick-b')].map(s=>byId(s.value));
  const per100=state.scale==='100';
  document.querySelectorAll('[data-scale]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scale===state.scale));
  const quantity=(d,k)=>per100?(d[k]*100/(d.oz*29.5735295625)).toLocaleString('ru-RU',{maximumFractionDigits:1}):d[k];
  const rows=[
    ['Серия',d=>d.series],['Вкус',d=>d.taste],['Объём банки',d=>d.ml+' мл'],
    ['Кофеин',d=>quantity(d,'caffeine')+' мг'],['Калорийность',d=>quantity(d,'calories')+' ккал'],
    ['Газ',d=>still(d)?'Без газа':'Газированный']
  ];
  $('#facts').innerHTML=`<table><caption class="sr-only">Сравнение ${per100?'на 100 мл':'на банку'}</caption>
    <thead class="sr-only"><tr><th>${pair[0].name}</th><th>Свойство</th><th>${pair[1].name}</th></tr></thead>
    <tbody>${rows.map(([label,fn])=>`<tr><td>${fn(pair[0])}</td><th scope="row">${label}</th><td>${fn(pair[1])}</td></tr>`).join('')}</tbody></table>`;
}
const guide=[
  ['Original',17,26,'Знакомая чёрная банка и её вариации','Зелёная буква M на чёрном фоне — ориентир для тех, кто ищет классический сладко-солёный вкус. Голубая указывает на Lo-Carb. В этой же серии есть эксперименты с текстурой, например азотный Nitro Super Dry.'],
  ['Ultra',32,40,'Фрукты, цитрусы и ноль сахара','Серию легко узнать по серебристому логотипу и узору во всю банку. У белой Zero Ultra мягкий цитрусовый профиль, у фиолетовой Ultra Violet к нему добавляется виноград. Сахара в обоих нет, а кофеина столько же, сколько у сокового Mango Loco.'],
  ['Juice',60,67,'Сок и рисованные этикетки','У этой линейки свои сюжеты на банках. Взгляни на скелеты Mango Loco или морские татуировки Pacific Punch. Внутри тоже есть выбор между одним ведущим фруктом и сложным сочетанием, как в Pipeline Punch с маракуйей, гуавой и апельсином.'],
  ['Java',52,53,'Холодный кофе со сливками','Кофейная серия без газа. В Mean Bean главную роль играет ваниль, в Loca Moca — шоколад. У обеих банок фактура дерева, 444 мл напитка и 200 мг кофеина. Больше, чем в 473 мл Original Green.'],
  ['Rehab',69,70,'Чайная основа без газа','В эту серию входят холодные чаи с витаминами и электролитами. У Tea + Lemonade к заваренному чаю добавлен лимонад, у Peach Tea на первом плане персик. В обеих американских версиях по 160 мг кофеина на банку.']
];
$('#guide-list').innerHTML=guide.map(([series,a,b,heading,description],index)=>`<details data-index="${index}"${!index?' open':''}>
  <summary>${series}</summary><h3>${heading}</h3><p>${description}</p>
  <button class="btn dark" data-browse="${series}">${icon('grid')}Смотреть ${series} (${drinks.filter(p=>p.series===series).length})</button>
</details>`).join('');
function showGuide(index){
  const [,a,b]=guide[index];
  $('#guide-art').innerHTML=image(byId(a),true)+image(byId(b),true);
  $('#guide-art').style.setProperty('--tint',byId(a).color);
}
$('#guide-list').addEventListener('toggle',e=>{
  if(!e.target.open)return;
  $('#guide-list').querySelectorAll('details[open]').forEach(el=>{if(el!==e.target)el.open=false});
  showGuide(e.target.dataset.index);
},true);
function menu(open){
  $('#burger').setAttribute('aria-expanded',open);
  $('#burger').innerHTML=icon(open?'cross':'bars');
  $('#nav').classList.toggle('expanded',open);
}
$('#burger').onclick=()=>menu(!$('#nav').classList.contains('expanded'));
document.addEventListener('click',e=>{
  if(!e.composedPath().includes($('#burger')) && $('#nav').classList.contains('expanded')) menu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('#nav').classList.contains('expanded')){menu(false);$('#burger').focus()}
});
if('IntersectionObserver' in window){
  const currentSection=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const link=$('nav a[href="#'+entry.target.id+'"]');
      if(link) link.classList.toggle('current',entry.isIntersecting);
    }
  },{rootMargin:'-20% 0px -65% 0px'});
  document.querySelectorAll('main section[id]').forEach(el=>currentSection.observe(el));
}
collection.start();
render();
choosePair(17,32);
showGuide(0);
fx.start();


