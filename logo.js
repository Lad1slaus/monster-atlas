(() => {
  const dialog = document.querySelector('#logo-show');
  const brand = document.querySelector('header .brand');
  if (!dialog?.showModal || !brand) return;

  const ink = dialog.querySelector('.logo-ink');
  const ring = dialog.querySelector('.logo-orbit');
  const claw = dialog.querySelector('.logo-claw');
  const type = dialog.querySelector('.logo-type');
  const links = document.querySelectorAll('a.brand[href="#top"]');
  let active = null;

  function goHome() {
    if (location.hash && location.hash !== '#top') {
      try { history.pushState(null, '', '#top'); } catch { location.hash = 'top'; }
    }
    window.scrollTo({top: 0, behavior: 'instant'});
  }

  function finish(run, returnHome = true) {
    if (!run || run !== active) return;
    active = null;
    clearTimeout(run.safety);
    clearTimeout(run.jump);
    run.effects.forEach(effect => effect.cancel());
    ring.replaceChildren();
    claw.querySelectorAll('.logo-tip').forEach(tip => tip.remove());
    if (dialog.open) dialog.close();
    if (returnHome) {
      brand.focus({preventScroll: true});
      goHome();
    }
  }

  function animate(run, x, y) {
    const width = dialog.clientWidth;
    const height = dialog.clientHeight;
    const bounds = claw.getBoundingClientRect();
    const start = document.timeline.currentTime;
    const punch = 'cubic-bezier(.15,.72,.18,1)';
    function move(element, frames, delay, duration, easing = 'linear') {
      const effect = element.animate(frames, {duration, delay, easing, fill: 'both'});
      run.effects.push(effect);
      if (start != null) effect.startTime = start;
      return effect;
    }

    // A narrow lime rim follows the ink from the clicked mark, even from the footer.
    const radius = Math.ceil(Math.hypot(Math.max(x, width-x), Math.max(y, height-y))) + 2;
    const circle = [{clipPath:`circle(0px at ${x}px ${y}px)`}, {clipPath:`circle(${radius}px at ${x}px ${y}px)`}];
    move(dialog, circle, 0, 335, 'cubic-bezier(.42,0,.24,1)');
    move(ink, circle, 47, 335, 'cubic-bezier(.42,0,.24,1)');
    run.jump = setTimeout(goHome, 415);

    // Draw each stroke separately, then bring the oversize claw into the wordmark.
    const dy = height/2 - bounds.top - bounds.height/2;
    const sx = Math.min(width*.95, height*1.09)/bounds.width;
    const sy = height*1.19/bounds.height;
    move(claw, [
      {transform:`translateY(${dy}px) scale(${sx},${sy})`},
      {transform:'translateY(-4%) scale(.89)',offset:.74},
      {transform:'translateY(0) scale(1)'}
    ], 765, 505, 'cubic-bezier(.55,0,.15,1)');
    claw.querySelectorAll('path').forEach((path,i) => {
      const delay = 240 + 63*i;
      const tip = document.createElement('i');
      tip.className = 'logo-tip';
      tip.style.left = (18 + i*31)+'%';
      claw.append(tip);
      move(path, [{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)'}],delay,355,'ease-in');
      move(tip, [
        {transform:'translate(0,-96%)',opacity:0},
        {transform:'translate(-17%,-24%)',opacity:1,offset:.2},
        {transform:'translate(-122%,245%)',opacity:1,offset:.93},
        {transform:'translate(-133%,303%)',opacity:0}
      ],delay,355,'ease-in');
    });

    move(dialog.querySelector('.logo-rays'), [
      {transform:'scale(.22) rotate(-13deg)',opacity:0},
      {transform:'scale(1.25) rotate(-3deg)',opacity:.83,offset:.22},
      {transform:'scale(1.11) rotate(6deg)',opacity:.26,offset:.68},
      {transform:'scale(2) rotate(17deg)',opacity:0}
    ], 730, 2200);
    move(type.querySelector('svg'), [
      {transform:'translateX(-60%) skew(-23deg)',opacity:0},
      {transform:'translateX(4%) skew(-4deg)',opacity:1,offset:.67},
      {transform:'translateX(0) skew(-6deg)',opacity:1}
    ],1030,355,punch);
    move(type.querySelector('img'), [
      {clipPath:'polygon(0 0,0 0,0 48%,0 100%,0 100%)'},
      {clipPath:'polygon(0 0,116% 0,100% 48%,104% 100%,0 100%)'}
    ],1220,350,punch);

    // Sample one elliptical orbit per can once. The compositor plays the frames.
    const count = 8;
    const portrait = height > width * 1.2;
    const rx = width * .405;
    const ry = height * (portrait ? .335 : .396);
    for(let i=0; i<count; i++) {
      const drink = drinks[i];
      const can = new Image();
      can.alt = '';
      can.src = 'assets/cans/'+drink.file+'.webp';
      ring.append(can);
      const frames = [];
      for(let step=0; step<=42; step++) {
        const t = step/42;
        const rise = 1-Math.pow(1-Math.min(t/.32,1),3);
        const launch = Math.pow(Math.max(0,(t-.69)/.31),2);
        const distance = rise + 1.36*launch;
        const angle = i*2*Math.PI/count + (rise-1)*2.35 + t*1.82 + launch*.6;
        const tilt = 17*Math.cos(angle) + (1-rise)*-112 + launch*73;
        const size = rise*(.86+.14*Math.sin(angle)) + launch*1.2;
        const dx = Math.round(rx*distance*Math.cos(angle));
        const dy = Math.round(ry*distance*Math.sin(angle));
        frames.push({
          transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${tilt}deg) scale(${size})`,
          opacity:Math.min(1,rise*2, (1-launch)*3)
        });
      }
      move(can,frames,790+(i%4)*38,1990);
    }

    move(dialog.querySelector('.logo-art'),[
      {transform:'scale(1)',opacity:1},
      {transform:'scale(.94)',opacity:1,offset:.34},
      {transform:'scale(1.85)',opacity:0}
    ],2420,530,'ease-in');

    // Remove the poster along a ragged diagonal, with a thin trailing stripe.
    const jagged = [0,6,1,11,6,13,8,18,15,20,17,28,23,32,26,34,29,39,33,42,40];
    const edge = shift => 'polygon('+jagged.map((v,i)=>`${i*5}% ${v+shift}%`).join(',')+',100% 150%,0 150%)';
    const tear = [{clipPath:edge(-45)}, {clipPath:edge(105)}];
    // The entry effects filled forwards. Only apply the exit wipe after its delay.
    for(const [index,layer] of [ink,dialog].entries()){
      const wipe = layer.animate(tear, {delay:2810+index*42,duration:440,easing:'ease-in-out',fill:'forwards'});
      run.effects.push(wipe);
      if(start != null) wipe.startTime = start;
      if(index===1) wipe.finished.then(()=>finish(run),()=>finish(run));
    }
  }

  for(const link of links) {
    link.addEventListener('click',event=>{
      if(event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if(!document.documentElement.hasAttribute('data-fx')) return;
      event.preventDefault();
      if(active) return;
      const logo = link.querySelector('img').getBoundingClientRect();
      const run = active = {effects:[]};
      try {
        if (!type.childElementCount) {
          for(const part of document.querySelectorAll('.cover h1 svg,.cover h1 img')) type.append(part.cloneNode(true));
        }
        dialog.showModal();
        run.safety = setTimeout(()=>finish(run),4200);
        animate(run, logo.left+logo.width/2,logo.top+logo.height/2);
      } catch(error) {
        finish(run);
        console.warn('Monster Atlas', error);
      }
    });
  }
  dialog.querySelector('#skip-logo').onclick = ()=>finish(active);
  dialog.addEventListener('cancel',event=>{event.preventDefault();finish(active)});
  dialog.addEventListener('close',()=>{if(!dialog.open) finish(active)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) finish(active)});
  window.addEventListener('pagehide',()=>finish(active, false));
  window.addEventListener('popstate',()=>finish(active, false));
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)finish(active)});
})();
