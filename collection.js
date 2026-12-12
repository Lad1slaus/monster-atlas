const collection = (() => {
  // The wheel groups the existing tasting notes, independently from product lines.
  const families = [
    ['Тропики','#47ded8',[60,44,36,67,35,66],'Сравни манго в двух сериях или выбери фруктовый микс с гуавой и маракуйей.'],
    ['Цитрус','#ffad43',[32,39,42,29,21],'От мягкого цитруса до горьковатого грейпфрута. У Ландо Норриса к юдзу добавили дыню.'],
    ['Фрукты','#a8eb51',[43,65,41,45,40,61],'Яблоко, персик, арбуз или виноград? У Paradise на втором плане прячутся лайм и огурец.'],
    ['Ягоды','#ff8299',[38,49,64],'Клубника с кислинкой, тёмная вишня и ягодная смесь с северными мотивами.'],
    ['Пунш','#ffcbaf',[63,67,66,64],'В Pacific Punch ноты сливаются в один вкус. В Rio Punch легко отличить папайю от ванили.'],
    ['Кофе','#dca772',[52,53,54,55],'Кофе со сливками в четырёх вариантах. От классического латте до солёной карамели.'],
    ['Чай','#f5e458',[69,70,71,72],'Негазированные чаи с лимонадом, персиком, ягодами или лёгкой нотой зелёного чая.'],
    ['Классика','#bac3ed',[17,18,26],'Три варианта знакомого сладко-солёного вкуса и три разных уровня калорийности.']
  ];
  const key='monster-atlas.ratings.v1';
  const ratings=new Map();
  let shelfView='all';
  let family=-1;
  let rotation=0;
  const points=id=>ratings.get(id)||0;
  function badge(id) {
    const n=points(id);
    return `<span class="score-badge" data-badge="${id}" ${n?'':'hidden'}>${n?'★ '+n:''}</span>`;
  }
  function rating(d) {
    const score=points(d.id);
    return `<div class="my-rating" data-drink="${d.id}">
      <div class="rating-caption"><strong>Моя оценка</strong><span id="rating-text">${score?score+' из 5':''}</span>
      <button class="clear-rating" data-rate="0" ${score?'':'hidden'}>Снять оценку</button></div>
      <div class="stars" role="group" aria-label="Оценить ${d.name}">
      ${[1,2,3,4,5].map(n=>`<button data-rate="${n}" aria-label="${n} из 5" aria-pressed="${score===n}" class="${score>=n?'lit':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15 8.5 22 9.3 16.8 14.3 18.2 21.5 12 18 5.8 21.5 7.2 14.3 2 9.3 9 8.5Z"/></svg></button>`).join('')}
      </div>
    </div>`;
  }
  function rate(button) {
    const block=button.closest('.my-rating');
    const id=+block.dataset.drink, n=+button.dataset.rate;
    if(n) ratings.set(id,n); else ratings.delete(id);
    let persistent=true;
    try { localStorage.setItem(key,JSON.stringify([...ratings])); } catch { persistent=false; }
    const stars=block.querySelectorAll('.stars button');
    stars.forEach((el,i)=>{
      el.classList.toggle('lit',i<n);
      el.setAttribute('aria-pressed',i===n-1);
    });
    block.querySelector('.clear-rating').hidden=!n;
    if(!n)stars[0].focus({preventScroll:true});
    $('#rating-text').textContent=n?n+' из 5':'';
    $('#modal-status').textContent=(n?'Оценка сохранена':'Оценка снята')+(persistent?'':' только в этой вкладке');
    document.querySelectorAll(`[data-badge="${id}"]`).forEach(mark=>{
      mark.hidden=!n;
      mark.textContent=n?'★ '+n:'';
    });
    showShelf();
    if(n && document.documentElement.hasAttribute('data-fx')) {
      for(let i=0;i<n;i++)stars[i].querySelector('svg').animate([
        {transform:'scale(.76) rotate(-18deg)'},{transform:'scale(1.28) rotate(9deg)'},{transform:'scale(1)'}
      ],{duration:275,delay:i*38});
    }
  }
  function showShelf() {
    const owned=drinks.filter(d=>saved.has(d.id)||points(d.id));
    const visible=owned.filter(d=>shelfView==='hearts'?saved.has(d.id):shelfView==='rated'?points(d.id):true)
      .sort((a,b)=>points(b.id)-points(a.id));
    $('#shelf-count').textContent=owned.length+' из '+drinks.length;
    $('#shelf-progress').max=drinks.length;
    $('#shelf-progress').value=owned.length;
    const mean=ratings.size?[...ratings.values()].reduce((sum,n)=>sum+n,0)/ratings.size:0;
    $('#shelf-stats').textContent=ratings.size?
      `С оценкой — ${ratings.size}. Средняя оценка — ${mean.toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1})} из 5.`:
      'Полка сохраняется в этом браузере.';
    const tools=$('#shelf-tabs');
    tools.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',shelfView===b.dataset.view));
    const box=$('#display-case');
    if(!visible.length) {
      const instruction=shelfView==='rated'?'Поставь первую оценку в карточке напитка':shelfView==='hearts'?'Отметь любимую банку сердцем':'Выбери первую банку для своей полки';
      box.innerHTML=`<div class="case-empty"><h3>${instruction}</h3><a href="#flavors">К карте вкусов</a></div>`;
      return;
    }
    box.innerHTML=visible.map(d=>`<button data-open="${d.id}" aria-haspopup="dialog" class="on-shelf" style="--tint:${d.color}">
      <span class="plinth">${image(d,true)}</span>
      <span class="can-name">${d.name}</span>
      <span class="shelf-score">${saved.has(d.id)?'<span aria-label="В избранном">♥</span> ':''}${points(d.id)?'★ '+points(d.id)+'/5':''}</span>
    </button>`).join('');
  }
  function selectFamily(next) {
    if(next===family) return;
    const [title,color,ids,description]=families[next];
    const featured=byId(ids[0]);
    if(family>=0) rotation+=((next-family+12)%8-4)*45;
    family=next;
    $('#needle').style.transform=`rotate(${rotation}deg)`;
    $('#hub').innerHTML=image(featured,true);
    $('#hub').dataset.open=featured.id;
    $('#hub').setAttribute('aria-label','Открыть '+featured.name);
    $('#sectors').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',next===i));
    $('#family-name').textContent=title+' ('+ids.length+')';
    $('#family-name').style.setProperty('--family',color);
    $('#family-note').textContent=description;
    $('#flavor-picks').innerHTML=ids.map(id=>{
      const d=byId(id);
      return `<div class="map-item">
        <button class="map-drink" data-open="${id}" aria-haspopup="dialog">
          <span class="map-sample" style="--tint:${d.color}">${image(d,true)}</span>
          <span><strong>${d.name}</strong><small>${d.taste}</small></span>
          ${badge(id)}
        </button>${saveButton(d)}
      </div>`;
    }).join('');
  }
  function makeWheel() {
    const position=(angle,r)=>[50+Math.sin(angle)*r,50-Math.cos(angle)*r];
    $('#sectors').innerHTML=families.map(([title,color],i)=>{
      const phi=Math.PI*i/4;
      const [x,y]=position(phi,36);
      const wedge=[phi-Math.PI/8,phi+Math.PI/8].map(a=>position(a,74).map(v=>v+'%').join(' '));
      return `<button class="sector" style="background-color:${color};clip-path:polygon(50% 50%,${wedge})" data-family="${i}" aria-controls="flavor-picks"><span style="left:${x}%;top:${y}%">${title}</span></button>`;
    }).join('');
    $('#sectors').addEventListener('click',e=>{
      const b=e.target.closest('[data-family]');
      if(b)selectFamily(+b.dataset.family);
    });
    selectFamily(0);
  }
  function start() {
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(data))for(const pair of data) {
        if(!Array.isArray(pair))continue;
        const [id,n]=pair;
        if(Number.isInteger(id)&&byId(id)&&Number.isInteger(n)&&n>0&&n<=5)ratings.set(id,n);
      }
    } catch{}
    $('#product').addEventListener('click',e=>{
      const b=e.target.closest('[data-rate]');
      if(b)rate(b);
    });
    $('#shelf-tabs').addEventListener('click',e=>{
      const b=e.target.closest('[data-view]');
      if(!b)return;
      shelfView=b.dataset.view;
      showShelf();
    });
    makeWheel();
    showShelf();
  }
  return {start,showShelf,badge,rating};
})();
