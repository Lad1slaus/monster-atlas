
const fx=(()=>{
  const root=document.documentElement;
  const motionQuery=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const supported=typeof root.animate==='function';
  let override=null;
  try{override=localStorage.getItem('monster-atlas.motion')}catch{}
  let enabled=false, round=null, observer=null;
  const running=new Set();
  const apply=()=>{
    enabled=supported && !motionQuery?.matches && override!=='off';
    root.toggleAttribute('data-fx',enabled);
    const button=document.querySelector('#motion');
    const locked=motionQuery?.matches || !supported;
    button.setAttribute('aria-pressed',enabled);
    button.title=locked?'Движение отключено в настройках устройства':enabled?'Выключить анимации':'Включить анимации';
    button.setAttribute('aria-label',button.title);
    button.disabled=Boolean(locked);
    if(!enabled){
      finishRound();
      for(const animation of running)animation.cancel();
      document.querySelector('.cover').classList.remove('printing');
    }
  };
  function play(el,frames,duration,options={},done){
    if(!enabled || !el){done?.();return}
    const anim=el.animate(frames,{duration,easing:'cubic-bezier(.18,.72,.24,1)',...options});
    running.add(anim);
    function clear(){
      running.delete(anim);
      done?.();
    }
    anim.finished.then(clear,clear);
    return anim;
  }
  function cover(){
    if(!enabled || window.scrollY>120 || (location.hash && location.hash!=='#top'))return;
    const page=$('.cover');
    page.classList.add('printing');
    setTimeout(()=>page.classList.remove('printing'),850);
  }
  function like(target){
    if(!enabled)return;
    play(target.querySelector('.icon'),[{scale:'.7',rotate:'-20deg'},{scale:'1.42',rotate:'9deg',offset:.45},{scale:'1',rotate:'0deg'}],380);
    const box=target.querySelector('.icon').getBoundingClientRect();
    const container=target.closest('dialog') || document.body;
    for(let i=0;i<12;i++){
      const angle=(i+Math.random()*.4)*Math.PI/6;
      const dot=document.createElement('i');
      dot.className='crack';
      dot.setAttribute('aria-hidden','true');
      Object.assign(dot.style,{position:'fixed',top:box.top+box.height/2+'px',left:box.left+box.width/2+'px',background:i%3===0?'#161714':i%3===1?'#fff':'#b7ff00'});
      container.append(dot);
      const distance=32+Math.random()*29;
      const at=(r,s)=>`translate(${Math.cos(angle)*r}px,${Math.sin(angle)*r}px) rotate(${angle+Math.PI/2}rad) scale(${s})`;
      play(dot,[{transform:at(10,0)},{transform:at(distance*.78,1),offset:.46},{transform:at(distance,.05)}],410+Math.random()*140,{},()=>dot.remove());
    }
  }
  function openProduct(origin){
    if(!enabled)return;
    const art=$('.product-art'),can=art.querySelector('img');
    play($('.product-copy'),[{opacity:.3,translate:'18px 0'},{opacity:1,translate:'0 0'}],270);
    play(art,[{clipPath:'polygon(0 0,42% 0,0 42%,0 100%)'},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'}],380);
    if(!origin || !origin.complete) {
      play(can,[{transform:'translateY(-45%) rotate(-32deg) scale(.45)'},{transform:'translateY(2%) rotate(13deg) scale(1.06)',offset:.7},{transform:'rotate(8deg)'}],485);
      return;
    }
    // The dialog owns the moving copy so it stays above its backdrop.
    const a=origin.getBoundingClientRect(), b=can.getBoundingClientRect();
    if(!a.width || !b.width || !can.offsetWidth)return;
    const dx=a.left+a.width/2-b.left-b.width/2, dy=a.top+a.height/2-b.top-b.height/2;
    const scale=origin.offsetWidth/can.offsetWidth;
    const flying=can.cloneNode();
    flying.className='product-fly';
    flying.alt='';
    Object.assign(flying.style,{left:b.left+(b.width-can.offsetWidth)/2+'px',top:b.top+(b.height-can.offsetHeight)/2+'px',width:can.offsetWidth+'px'});
    modal.append(flying);
    can.style.visibility='hidden';
    play(flying,[
      {transform:`translate(${dx}px,${dy}px) rotate(-6deg) scale(${scale})`},
      {transform:`translate(${dx*.22}px,${dy*.24-25}px) rotate(-14deg) scale(.95)`,offset:.46},
      {transform:'translate(0,0) rotate(11deg) scale(1.04)',offset:.83},
      {transform:'translate(0,0) rotate(8deg) scale(1)'}
    ],470,{easing:'cubic-bezier(.27,.58,.4,1)'},()=>{can.style.visibility='';flying.remove()});
  }
  function deal(container){
    if(!enabled)return;
    Array.from(container.children).slice(0,8).forEach((el,i)=>{
      play(el,[{transform:`perspective(850px) translateY(25px) rotateY(${i%2?25:-25}deg) rotate(${i%2?3:-3}deg) scale(.93)`,opacity:.36},{transform:'perspective(850px) translateY(0px) rotateY(0deg) rotate(0deg) scale(1)',opacity:1}],350,{delay:28*i,fill:'backwards'});
    });
  }
  function change(panel){
    const direction=panel.parentNode.id==='option-a'?-1:1;
    play(panel.querySelector('img'),[{translate:`${direction*145}% -35%`,rotate:`${direction*55}deg`},{translate:'0 0',rotate:'0deg'}],445);
  }
  function duel(){
    if(!enabled)return;
    $('.pair').classList.add('clash');
    const cans=document.querySelectorAll('.compare-can img');
    cans.forEach((el,i)=>{
      const side=i?1:-1;
      const distance=Math.max(0,(el.parentNode.clientWidth-el.clientWidth)*.5-15);
      play(el,[
        {transform:`translateX(${side*135}%) rotate(${side*43}deg) scale(.7)`},
        {transform:`translateX(${-side*distance}px) rotate(${-side*23}deg) scale(1.08)`,offset:.48},
        {transform:`translateX(${side*9}%) rotate(${-side*5}deg) scale(.96)`,offset:.77},
        {transform:`translateX(0) rotate(${-side*9}deg) scale(1)`}
      ],690,{easing:'cubic-bezier(.36,.04,.18,1)'});
    });
    setTimeout(()=>$('.pair').classList.remove('clash'),930);
  }
  function readyDuel(){
    if(!observer)return;
    observer.unobserve($('.pair'));
    observer.observe($('.pair'));
  }
  function finishRound(reveal=true){
    if(!round)return;
    const last=round;
    round=null;
    clearTimeout(last.timer);
    last.track?.cancel();
    $('#shuffle').close();
    $('#reel').replaceChildren();
    $('.slot').classList.remove('hit');
    if(reveal)last.open(last.drink.id);
  }
  function spin(drink,open){
    if(!enabled){open(drink.id);return}
    if(round)return;
    const state=round={drink,open};
    const other=drinks.filter(d=>d.id!==drink.id);
    const set=Array.from({length:12},()=>other.splice(Math.floor(Math.random()*other.length),1)[0]);
    set.splice(10,0,drink);
    const reel=$('#reel');
    reel.innerHTML=set.map(d=>image(d)).join('');
    $('.slot').style.setProperty('--winner',drink.color);
    $('#shuffle').showModal();
    const target=reel.children[10];
    const roll=()=>{
      if(round!==state)return;
      const transform=(image,extra=0)=>`translateX(${extra-image.offsetLeft-image.offsetWidth/2}px)`;
      const stop=transform(target);
      reel.style.transform=stop;
      state.track=play(reel,[
        {transform:transform(reel.children[2]),easing:'cubic-bezier(.14,.33,.24,1)'},
        {transform:transform(target,-13),offset:.89},
        {transform:stop}
      ],1450,{easing:'linear'});
      state.track.finished.then(()=>{
        if(round!==state)return;
        $('.slot').classList.add('hit');
        play(target,[{transform:'rotate(8deg)'},{transform:'rotate(-9deg) scale(1.16)',offset:.57},{transform:'rotate(8deg) scale(1.05)'}],395,{fill:'forwards'});
        state.timer=setTimeout(()=>finishRound(),410);
      },()=>{});
    };
    // Give cold-cache images a short head start without blocking the skip control.
    reel.style.transform=`translateX(${-reel.children[2].offsetLeft-reel.children[2].offsetWidth/2}px)`;
    Promise.race([Promise.allSettled(Array.from(reel.children,img=>img.decode?.())),new Promise(resolve=>setTimeout(resolve,260))]).then(roll);
  }
  function start(){
    apply();
    cover();
    $('#motion').onclick=()=>{
      override=enabled?'off':'on';
      try{localStorage.setItem('monster-atlas.motion',override)}catch{}
      apply();
      if(enabled)cover();
      tell(enabled?'Анимации включены':'Анимации выключены');
    };
    motionQuery?.addEventListener?.('change',apply);
    $('#skip-spin').onclick=()=>finishRound();
    $('#cancel-spin').onclick=()=>finishRound(false);
    $('#shuffle').oncancel=event=>{event.preventDefault();finishRound(false)};
    $('#shuffle').onclick=event=>{if(event.target===$('#shuffle'))finishRound(false)};
    window.addEventListener('resize',()=>{if(round)finishRound()});
    modal.addEventListener('close',()=>modal.querySelectorAll('.product-fly').forEach(el=>el.remove()));
    if('IntersectionObserver' in window){
      observer=new IntersectionObserver(entries=>{
        for(const item of entries)if(item.isIntersecting){
          observer.unobserve(item.target);
          duel();
        }
      },{threshold:.32});
      readyDuel();
    }
    let frame=0;
    grid.addEventListener('pointermove',e=>{
      if(!enabled || frame || e.pointerType!=='mouse')return;
      const card=e.target.closest('.card');
      if(!card)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const box=card.getBoundingClientRect();
        if(!box.width)return;
        card.style.setProperty('--dx',((e.clientX-box.x)/box.width-.5)*18+'px');
        card.style.setProperty('--dy',((e.clientY-box.y)/box.height-.5)*14+'px');
      });
    },{passive:true});
  }
  return {start,like,openProduct,deal,change,spin,readyDuel};
})();

