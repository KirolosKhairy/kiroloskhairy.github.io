// Physics is delegated to the local Matter.js engine; the UI runs only on demand.
export function createSimulation(Matter, width = 960) {
  const { Engine, Bodies, Body, Composite, Events } = Matter;
  const W = width, H = width < 600 ? 560 : 600;
  const engine = Engine.create({ gravity: { x: 0, y: 0 }, positionIterations: 8, velocityIterations: 8 });
  const solid = { isStatic: true, restitution: 1, friction: 0, frictionStatic: 0, slop: 0 };
  const paddleWidth = W < 600 ? 100 : 160;
  const paddle = Bodies.rectangle(W / 2, H - 44, paddleWidth, 16, { ...solid, label: 'paddle' });
  const ball = Bodies.circle(W / 2, H - 63, 8, {
    restitution: 1, friction: 0, frictionStatic: 0, frictionAir: 0, inertia: Infinity, slop: 0, label: 'ball'
  });
  const walls = [
    Bodies.rectangle(-12, H / 2, 24, H * 3, solid),
    Bodies.rectangle(W + 12, H / 2, 24, H * 3, solid),
    Bodies.rectangle(W / 2, -12, W + 48, 24, solid)
  ];
  const columns = W < 600 ? 8 : 10, gap = 7, margin = 16;
  const brickWidth = (W - margin * 2 - gap * (columns - 1)) / columns;
  const bricks = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < columns; col++) {
      if ((row === 1 && col === columns - 4) || (row === 2 && [4, 5].includes(col)) || (row === 3 && [5, 6].includes(col))) continue;
      const shield = (row === 1 && col === 2) || (row === 3 && col === columns - 3);
      const cyan = (row + col) % 7 === 4;
      const body = Bodies.rectangle(margin + brickWidth / 2 + col * (brickWidth + gap), 64 + row * 40, brickWidth, 29, { ...solid, label: 'brick' });
      const brick = { body, width: brickWidth, hp: shield ? 2 : 1, shield, cyan };
      body.plugin.brick = brick;
      bricks.push(brick);
    }
  }
  Composite.add(engine.world, [...walls, paddle, ball, ...bricks.map(b => b.body)]);
  const state = { W, H, engine, ball, paddle, paddleWidth, bricks, score: 0, lives: 3, phase: 'ready' };
  let paddleHit = false;
  const hitBricks = new Set();
  Events.on(engine, 'collisionStart', event => {
    for (const { bodyA, bodyB } of event.pairs) {
      const other = bodyA === ball ? bodyB : bodyB === ball ? bodyA : null;
      if (other === paddle) paddleHit = true;
      if (other?.plugin.brick) hitBricks.add(other.plugin.brick);
    }
  });
  state.move = x => {
    const half = paddleWidth / 2 + 4;
    Body.setPosition(paddle, { x: Math.max(half, Math.min(W - half, x)), y: H - 44 });
    if (state.phase === 'ready') Body.setPosition(ball, { x: paddle.position.x, y: H - 63 });
  };
  state.launch = () => {
    if (state.phase !== 'ready') return;
    state.phase = 'playing';
    Body.setVelocity(ball, { x: 2.7, y: -5.2 });
  };
  state.step = () => {
    if (state.phase !== 'playing') return;
    Engine.update(engine, 1000 / 120);
    for (const brick of hitBricks) {
      if (brick.hp <= 0) continue;
      brick.hp--;
      state.score += brick.cyan ? 20 : 10;
      if (!brick.hp) Composite.remove(engine.world, brick.body);
    }
    hitBricks.clear();
    const speed = Math.min(8, 5.9 + state.score / 600);
    if (paddleHit) {
      const offset = Math.max(-1, Math.min(1, (ball.position.x - paddle.position.x) / (paddleWidth / 2)));
      Body.setPosition(ball, { x: ball.position.x, y: Math.min(ball.position.y, H - 61) });
      Body.setVelocity(ball, { x: Math.sin(offset * 1.05) * speed, y: -Math.cos(offset * 1.05) * speed });
      paddleHit = false;
    } else {
      const v = ball.velocity;
      // Keep shallow wall bounces playable instead of trapping a horizontal ball.
      const vy = Math.abs(v.y) < 1.8 ? (v.y < 0 ? -1.8 : 1.8) : v.y;
      const factor = speed / Math.hypot(v.x, vy);
      Body.setVelocity(ball, { x: v.x * factor, y: vy * factor });
    }
    if (bricks.every(b => b.hp === 0)) state.phase = 'won';
    else if (ball.position.y > H + 12) {
      state.lives--;
      state.phase = state.lives ? 'ready' : 'lost';
      Body.setVelocity(ball, { x: 0, y: 0 });
      Body.setPosition(ball, { x: paddle.position.x, y: H - 63 });
    }
  };
  return state;
}

export function initBreakout(panel, Matter) {
  const ru = document.documentElement.lang === 'ru';
  const text = ru ? {
    ready: 'Готовы?', start: 'Играть', playing: 'Игра идёт', paused: 'Пауза', resume: 'Продолжить',
    next: 'Следующая попытка', won: 'Брандмауэр пройден', lost: 'Игра окончена', again: 'Играть снова',
    pause: 'Пауза', soundOn: 'Включить звук', soundOff: 'Выключить звук', lives: 'Попытки', score: 'Очки'
  } : {
    ready: 'Ready?', start: 'Play', playing: 'Playing', paused: 'Paused', resume: 'Resume',
    next: 'Next ball', won: 'Firewall cleared', lost: 'Game over', again: 'Play again',
    pause: 'Pause', soundOn: 'Enable sound', soundOff: 'Mute sound', lives: 'Lives', score: 'Score'
  };
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const stage = panel.querySelector('.breakout-stage');
  const overlay = panel.querySelector('.breakout-overlay');
  const primary = panel.querySelector('[data-game-start]');
  const heading = panel.querySelector('[data-game-heading]');
  const pause = panel.querySelector('[data-game-pause]');
  const sound = panel.querySelector('[data-game-sound]');
  const status = panel.querySelector('[data-game-status]');
  const score = panel.querySelector('[data-game-score]');
  const lives = panel.querySelector('[data-game-lives]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let sim, running = false, frame = 0, last = 0, accumulator = 0, key = 0;
  let muted = true, audio, drag = null, trail = [], cssWidth = 0;
  function reset() {
    if (sim) { Matter.Events.off(sim.engine); Matter.Engine.clear(sim.engine); }
    sim = createSimulation(Matter, Math.min(960, Math.max(420, panel.clientWidth - 2)));
    stage.style.aspectRatio = `${sim.W} / ${sim.H}`;
    trail = [];
    size();
  }
  function updateUI() {
    panel.dataset.state = running ? 'playing' : sim.phase === 'playing' ? 'paused' : sim.phase;
    const label = running ? text.playing : sim.phase === 'playing' ? text.paused : sim.phase === 'won' ? text.won : sim.phase === 'lost' ? text.lost : text.ready;
    const announcement = `${label}. ${text.score}: ${sim.score}. ${text.lives}: ${sim.lives}.`;
    if (status.textContent !== announcement) status.textContent = announcement;
    score.textContent = sim.score;
    lives.setAttribute('aria-label', `${text.lives}: ${sim.lives}`);
    lives.querySelectorAll('.ui-icon').forEach((heart, i) => heart.classList.toggle('is-empty', i >= sim.lives));
    overlay.hidden = running;
    heading.textContent = label;
    primary.textContent = sim.phase === 'playing' ? text.resume : ['won','lost'].includes(sim.phase) ? text.again : sim.lives < 3 ? text.next : text.start;
    pause.disabled = sim.phase !== 'playing';
    pause.title = pause.ariaLabel = running ? text.pause : text.resume;
    pause.querySelector('.ui-icon').style.setProperty('--icon', `url('/images/icons/${running ? 'pause' : 'play'}.svg')`);
  }
  function beep() {
    if (muted || !audio || audio.state !== 'running') return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = 540;
    gain.gain.setValueAtTime(.035, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .06);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(); oscillator.stop(audio.currentTime + .07);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function size() {
    cssWidth = canvas.getBoundingClientRect().width || panel.clientWidth;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssWidth * sim.H / sim.W * dpr);
    ctx.setTransform(canvas.width / sim.W, 0, 0, canvas.height / sim.H, 0, 0);
    draw();
  }
  function rounded(x, y, w, h, radius, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(x,y,w,h,radius); ctx.fillStyle=fill; ctx.fill();
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=1.3; ctx.stroke(); }
  }
  function draw() {
    ctx.fillStyle='#050b18'; ctx.fillRect(0,0,sim.W,sim.H);
    for (const brick of sim.bricks) {
      if (!brick.hp) continue;
      const x = brick.body.position.x - brick.width/2, y = brick.body.position.y - 14.5;
      const fill = ctx.createLinearGradient(0,y,0,y+29);
      fill.addColorStop(0,brick.cyan?'#25d1ed':'#2877f0');
      fill.addColorStop(1,brick.cyan?'#08afd6':'#1252da');
      rounded(x,y,brick.width,29,5,fill,brick.cyan?'#70e7f7':'#3985fb');
      ctx.fillStyle='rgba(234,242,255,.22)'; ctx.fillRect(x+4,y+2,brick.width-8,2);
      if (brick.shield && brick.hp === 2) {
        const cx = brick.body.position.x, cy = brick.body.position.y;
        ctx.beginPath(); ctx.moveTo(cx,cy-9); ctx.lineTo(cx+8,cy-5); ctx.lineTo(cx+7,cy+3);
        ctx.quadraticCurveTo(cx+4,cy+8,cx,cy+10); ctx.quadraticCurveTo(cx-4,cy+8,cx-7,cy+3);
        ctx.lineTo(cx-8,cy-5); ctx.closePath(); ctx.strokeStyle='#eaf2ff'; ctx.lineWidth=2; ctx.stroke();
      }
    }
    if (!reduced.matches && running && trail.length > 1) {
      ctx.beginPath(); ctx.moveTo(trail[0].x,trail[0].y);
      for (const p of trail) ctx.lineTo(p.x,p.y);
      ctx.strokeStyle='rgba(56,189,248,.28)'; ctx.lineWidth=6; ctx.lineCap='round'; ctx.stroke();
    }
    const {x,y} = sim.ball.position;
    const ballFill = ctx.createRadialGradient(x-2,y-3,1,x,y,9);
    ballFill.addColorStop(0,'#ffffff'); ballFill.addColorStop(1,'#9be9ff');
    ctx.beginPath(); ctx.arc(x,y,8,0,Math.PI*2); ctx.fillStyle=ballFill; ctx.fill();
    const paddleFill=ctx.createLinearGradient(0,sim.H-52,0,sim.H-36);
    paddleFill.addColorStop(0,'#2bd8ed'); paddleFill.addColorStop(1,'#0eafd5');
    rounded(sim.paddle.position.x-sim.paddleWidth/2,sim.H-52,sim.paddleWidth,16,8,paddleFill,'#72e9f5');
  }
  function stop() {
    running=false; key=0; drag=null;
    cancelAnimationFrame(frame); frame=0; trail=[];
    draw(); updateUI();
  }
  function tick(time) {
    if (!running) return;
    accumulator += Math.min(time-last,50); last=time;
    while (accumulator >= 1000/120 && sim.phase === 'playing') {
      if (key) sim.move(sim.paddle.position.x + key * 4);
      sim.step(); accumulator-=1000/120;
    }
    if (!reduced.matches) { trail.push({...sim.ball.position}); if(trail.length>9)trail.shift(); }
    draw();
    if (sim.score !== Number(score.textContent)) { beep(); updateUI(); }
    if (sim.phase !== 'playing') { stop(); return; }
    frame=requestAnimationFrame(tick);
  }
  function start() {
    if (!panel.open) return;
    if (['won','lost'].includes(sim.phase)) reset();
    if (sim.phase === 'ready') sim.launch();
    running=true; last=performance.now(); accumulator=0;
    updateUI(); canvas.focus({preventScroll:true});
    cancelAnimationFrame(frame); frame=requestAnimationFrame(tick);
  }
  function movePointer(e) {
    const r=canvas.getBoundingClientRect(); sim.move((e.clientX-r.left)/r.width*sim.W);
    if(!running)draw();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    drag=e.pointerId; canvas.setPointerCapture(e.pointerId);
    canvas.focus({preventScroll:true}); movePointer(e);
  });
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||drag===e.pointerId)movePointer(e);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;});
  canvas.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();key=e.key==='ArrowLeft'?-1:1;if(!running){sim.move(sim.paddle.position.x+key*20);draw();key=0;}}
    if(e.code==='Space'){e.preventDefault();if(!e.repeat){if(running)stop();else start();}}
    if(e.key==='Escape')stop();
  });
  canvas.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))key=0;});
  canvas.addEventListener('blur',()=>{key=0;});
  primary.addEventListener('click',start);
  pause.addEventListener('click',()=>{if(running)stop();else start();});
  panel.querySelector('[data-game-reset]').addEventListener('click',()=>{stop();reset();updateUI();});
  sound.addEventListener('click',async()=>{
    if(muted){
      try { const Audio=window.AudioContext||window.webkitAudioContext; if(!Audio)return; audio ||= new Audio(); await audio.resume(); muted=false; } catch { return; }
    } else muted=true;
    sound.setAttribute('aria-pressed',String(!muted));
    sound.title=sound.ariaLabel=muted?text.soundOn:text.soundOff;
    sound.querySelector('.ui-icon').style.setProperty('--icon',`url('/images/icons/${muted?'volume-x':'volume-2'}.svg')`);
  });
  panel.addEventListener('toggle',()=>{if(!panel.open)stop();else size();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('blur',()=>{if(running)stop();});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&running)stop();}).observe(stage);
  new ResizeObserver(()=>{if(panel.open)size();}).observe(stage);
  panel.querySelector('[data-game-ui]').hidden=false;
  reset(); updateUI();
}
