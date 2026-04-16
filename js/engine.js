// Core game engine — microgame loop, lives, speed ramp.
(function(){
  const games = [];
  const recent = [];
  const RECENT_COUNT = 8;

  const LIVES_MAX = 3;
  const state = {
    running: false,
    phase: 'idle',    // 'idle' | 'prompt' | 'play' | 'result' | 'gameover'
    lives: LIVES_MAX,
    score: 0,
    level: 1,
    speedMul: 1,
    mobileMode: false,
    debugMode: false,
    forceGame: null,
    debugOnEnd: null,
    currentGame: null,
    gameCtx: null,
    listeners: [],
    timeouts: [],
    gamePromptEndTime: 0,
    gameEndTime: 0,
    lastFrame: 0,
  };

  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  const $score = document.getElementById('score');
  const $level = document.getElementById('level');
  const $lives = document.getElementById('lives');
  const $timerFill = document.getElementById('timer-fill');
  const $promptOverlay = document.getElementById('prompt-overlay');
  const $promptText   = document.getElementById('prompt-text');
  const $resultOverlay = document.getElementById('result-overlay');
  const $resultText    = document.getElementById('result-text');
  const $stage = document.getElementById('stage');
  const $gameover = document.getElementById('gameover');
  const $finalScore = document.getElementById('final-score');
  const $bestScore  = document.getElementById('best-score');

  function probeMobile(game){
    if (!game.setup) { game._mobileOk = true; return; }
    let usedKeyboard = false, usedPointer = false, crashed = false;
    const probeCtx = {
      canvas, ctx, w: W, h: H, speed: 1, level: 1, score: 0, state: {},
      on(target, ev){
        if (ev === 'keydown' || ev === 'keyup' || ev === 'keypress') usedKeyboard = true;
        else if (ev === 'pointerdown' || ev === 'pointermove' || ev === 'pointerup') usedPointer = true;
      },
      onKey(){ usedKeyboard = true; },
      onAnyKey(){ usedKeyboard = true; },
      onClick(){ usedPointer = true; },
      onMove(){ usedPointer = true; },
      onUp(){ usedPointer = true; },
      after(){ return 0; },
      canvasPos,
      win(){}, lose(){},
      rand: Characters.rand, randInt: Characters.randInt, pick: Characters.pick,
    };
    try { game.setup.call(game, probeCtx); }
    catch(e){ crashed = true; }
    // Mobile-friendly if pointer was wired, OR no keyboard was needed at all.
    // Crashed probes default to desktop-only to be safe.
    game._mobileOk = !crashed && (usedPointer || !usedKeyboard);
  }

  function register(game){ probeMobile(game); games.push(game); }

  function setMobile(b){ state.mobileMode = !!b; }
  function mobileCount(){ return games.filter(g => g._mobileOk).length; }

  function clearListeners(){
    for (const l of state.listeners){
      try { l.target.removeEventListener(l.ev, l.handler, l.opts); } catch(e){}
    }
    state.listeners.length = 0;
    for (const id of state.timeouts) clearTimeout(id);
    state.timeouts.length = 0;
  }

  function canvasPos(e){
    const r = canvas.getBoundingClientRect();
    let cx, cy;
    if (e.touches && e.touches[0]){ cx = e.touches[0].clientX; cy = e.touches[0].clientY; }
    else if (e.changedTouches && e.changedTouches[0]){ cx = e.changedTouches[0].clientX; cy = e.changedTouches[0].clientY; }
    else { cx = e.clientX; cy = e.clientY; }
    return { x: (cx - r.left) * (W / r.width), y: (cy - r.top) * (H / r.height) };
  }

  function drawRandomBackground(){
    const hue = Math.floor(Math.random()*360);
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0, `hsl(${hue}, 65%, 28%)`);
    g.addColorStop(1, `hsl(${(hue+55)%360}, 70%, 12%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0,0,W,H);

    // Confetti dots for vibes
    for (let i=0;i<80;i++){
      ctx.fillStyle = `hsl(${Math.floor(Math.random()*360)}, 80%, 60%)`;
      const s = 2 + Math.random()*5;
      ctx.fillRect(Math.random()*W, Math.random()*H, s, s);
    }
  }

  function pickNextGame(){
    if (state.forceGame){
      const g = state.forceGame;
      state.forceGame = null;
      return g;
    }
    const available = state.mobileMode ? games.filter(g => g._mobileOk) : games;
    if (!available.length) return games[0];
    const pool = available.filter(g => !recent.includes(g));
    const g = pool.length ? pool[Math.floor(Math.random()*pool.length)]
                          : available[Math.floor(Math.random()*available.length)];
    recent.push(g);
    if (recent.length > Math.min(RECENT_COUNT, Math.max(1, available.length-1))) recent.shift();
    return g;
  }

  function makeGameContext(){
    let done = false;
    const gc = {
      canvas, ctx, w: W, h: H,
      speed: state.speedMul,
      level: state.level,
      score: state.score,
      state: {},

      on(target, ev, handler, opts){
        const wrapped = function(e){
          if (done) return;
          if (state.phase !== 'play' && state.phase !== 'prompt') return;
          handler(e);
        };
        target.addEventListener(ev, wrapped, opts);
        state.listeners.push({ target, ev, handler: wrapped, opts });
      },

      onKey(key, handler){
        this.on(window, 'keydown', (e)=>{
          if (e.repeat) return;
          const k = (e.key || '').toLowerCase();
          if (Array.isArray(key)){
            if (key.includes(k)) handler(e);
          } else if (key === '*') {
            handler(e);
          } else if (k === key) {
            handler(e);
          }
        });
      },

      onAnyKey(handler){
        this.on(window, 'keydown', (e)=>{ if (!e.repeat) handler(e); });
      },

      onClick(handler){
        this.on(canvas, 'pointerdown', (e)=>{
          e.preventDefault();
          const p = canvasPos(e);
          handler(p, e);
        });
      },

      onMove(handler){
        this.on(canvas, 'pointermove', (e)=>{
          const p = canvasPos(e);
          handler(p, e);
        });
      },

      onUp(handler){
        this.on(canvas, 'pointerup', (e)=>{
          const p = canvasPos(e);
          handler(p, e);
        });
      },

      after(ms, fn){
        const id = setTimeout(()=>{
          if (state.phase === 'play' || state.phase === 'prompt') fn();
        }, ms);
        state.timeouts.push(id);
        return id;
      },

      canvasPos,

      win(){
        if (done) return;
        done = true;
        onWin();
      },
      lose(){
        if (done) return;
        done = true;
        onLose();
      },

      // Utilities
      rand: Characters.rand,
      randInt: Characters.randInt,
      pick: Characters.pick,
    };
    return gc;
  }

  function startNext(){
    if (!state.running) return;
    state.currentGame = pickNextGame();
    state.phase = 'prompt';
    state.gameCtx = makeGameContext();
    state.gameCtx.state = {};

    // Clear + background
    ctx.clearRect(0,0,W,H);
    drawRandomBackground();

    // Setup game (input is gated by phase)
    try {
      if (state.currentGame.setup) state.currentGame.setup(state.gameCtx);
    } catch(err){ console.error('setup err', err); }

    // Show prompt overlay
    const promptTxt = state.currentGame.prompt || state.currentGame.name || '!';
    $promptText.textContent = promptTxt;
    $promptOverlay.classList.remove('hidden');
    $promptOverlay.style.animation='none'; void $promptOverlay.offsetHeight; $promptOverlay.style.animation='';
    SFX.prompt();

    const promptMs = 650;
    const baseDur = (state.currentGame.duration || 4000);
    const dur = Math.max(1200, baseDur * state.speedMul);
    const now = performance.now();
    state.gamePromptEndTime = now + promptMs;
    state.gameEndTime = state.gamePromptEndTime + dur;
  }

  function renderFinalFrame(){
    if (state.currentGame && state.currentGame.tick && state.gameCtx){
      try {
        const elapsed = Math.max(0, performance.now() - state.gamePromptEndTime);
        state.currentGame.tick(state.gameCtx, 0, elapsed);
      } catch(e){ console.error('final tick err', e); }
    }
  }

  function onWin(){
    if (state.phase !== 'play' && state.phase !== 'prompt') return;
    renderFinalFrame();
    state.phase = 'result';
    if (state.debugMode){
      showResult('NICE!', 'win'); SFX.win();
      scheduleTimeout(650, advance);
      return;
    }
    state.score++;
    updateHud();
    showResult('NICE!', 'win');
    SFX.win();

    const leveledUp = state.score > 0 && state.score % 5 === 0;
    if (leveledUp){
      state.speedMul = Math.max(0.42, state.speedMul * 0.9);
      state.level++;
      updateHud();
      scheduleTimeout(700, ()=> {
        showResult('SPEED UP!', 'win');
        SFX.levelup();
        scheduleTimeout(900, advance);
      });
    } else {
      scheduleTimeout(650, advance);
    }
  }

  function onLose(){
    if (state.phase !== 'play' && state.phase !== 'prompt') return;
    renderFinalFrame();
    state.phase = 'result';
    shake();
    if (state.debugMode){
      showResult('OOPS!', 'lose'); SFX.lose();
      scheduleTimeout(900, advance);
      return;
    }
    state.lives--;
    updateHud();
    showResult('OOPS!', 'lose');
    SFX.lose();

    if (state.lives <= 0){
      scheduleTimeout(1000, gameOver);
    } else {
      scheduleTimeout(900, advance);
    }
  }

  function scheduleTimeout(ms, fn){
    const id = setTimeout(fn, ms);
    state.timeouts.push(id);
  }

  function advance(){
    clearListeners();
    try { state.currentGame && state.currentGame.cleanup && state.currentGame.cleanup(state.gameCtx); } catch(e){}
    hidePrompt();
    hideResult();
    if (!state.running) return;
    if (state.debugMode){
      state.debugMode = false;
      state.running = false;
      const cb = state.debugOnEnd; state.debugOnEnd = null;
      ctx.clearRect(0,0,W,H);
      if (cb) cb();
      return;
    }
    startNext();
  }

  function gameOver(){
    clearListeners();
    try { state.currentGame && state.currentGame.cleanup && state.currentGame.cleanup(state.gameCtx); } catch(e){}
    state.running = false;
    state.phase = 'gameover';
    hidePrompt(); hideResult();
    SFX.gameover();
    const prevBest = +localStorage.getItem('microblockies:best') || 0;
    const best = Math.max(prevBest, state.score);
    localStorage.setItem('microblockies:best', String(best));
    $finalScore.textContent = state.score;
    $bestScore.textContent = best;
    $gameover.classList.remove('hidden');
  }

  function showResult(txt, kind){
    $resultText.textContent = txt;
    $resultText.className = 'result-text ' + kind;
    $resultOverlay.classList.remove('hidden');
    $resultOverlay.style.animation='none'; void $resultOverlay.offsetHeight; $resultOverlay.style.animation='';
  }
  function hidePrompt(){ $promptOverlay.classList.add('hidden'); }
  function hideResult(){ $resultOverlay.classList.add('hidden'); }

  function updateHud(){
    $score.textContent = state.score;
    $level.textContent = state.level;
    $lives.innerHTML = '';
    for (let i=0;i<LIVES_MAX;i++){
      const s = document.createElement('span');
      s.className = 'heart' + (i >= state.lives ? ' gone' : '');
      s.textContent = '♥';
      $lives.appendChild(s);
    }
  }

  function shake(){
    $stage.classList.remove('shake');
    void $stage.offsetWidth;
    $stage.classList.add('shake');
  }

  function mainLoop(t){
    if (state.phase === 'prompt' && t >= state.gamePromptEndTime){
      state.phase = 'play';
      hidePrompt();
    }
    if (state.phase === 'play' && t >= state.gameEndTime){
      if (state.currentGame && typeof state.currentGame.onTimeout === 'function'){
        state.currentGame.onTimeout(state.gameCtx);
      } else {
        // Default: timeout = lose
        state.gameCtx && state.gameCtx.lose();
      }
    }

    // Per-frame tick
    if ((state.phase === 'play' || state.phase === 'prompt') && state.currentGame && state.currentGame.tick){
      const dt = Math.min(50, t - (state.lastFrame || t));
      state.lastFrame = t;
      const elapsed = Math.max(0, t - state.gamePromptEndTime);
      try { state.currentGame.tick(state.gameCtx, dt, elapsed); } catch(err){ console.error('tick err', err); }
    } else {
      state.lastFrame = t;
    }

    // Timer bar
    if (state.phase === 'play'){
      const dur = state.gameEndTime - state.gamePromptEndTime;
      const remain = Math.max(0, state.gameEndTime - t);
      $timerFill.style.transform = `scaleX(${Math.max(0, Math.min(1, remain/dur))})`;
    } else if (state.phase === 'prompt'){
      $timerFill.style.transform = `scaleX(1)`;
    }

    requestAnimationFrame(mainLoop);
  }

  function start(){
    state.lives = LIVES_MAX;
    state.score = 0;
    state.level = 1;
    state.speedMul = 1;
    state.debugMode = false;
    state.forceGame = null;
    recent.length = 0;
    clearListeners();
    hidePrompt(); hideResult();
    $gameover.classList.add('hidden');
    updateHud();
    state.running = true;
    startNext();
  }

  function playDebug(gameName, onEnd){
    const g = games.find(x => x.name === gameName);
    if (!g) { if (onEnd) onEnd(); return; }
    state.lives = LIVES_MAX;
    state.score = 0;
    state.level = 1;
    state.speedMul = 1;
    state.debugMode = true;
    state.forceGame = g;
    state.debugOnEnd = onEnd || null;
    recent.length = 0;
    clearListeners();
    hidePrompt(); hideResult();
    updateHud();
    state.running = true;
    startNext();
  }

  function listGames(){ return games.slice(); }

  function totalGames(){ return games.length; }

  // Expose
  window.MicroEngine = {
    register, start, playDebug, listGames, totalGames, mobileCount, setMobile, state,
    _canvasPos: canvasPos,
  };

  // Kick off render loop
  requestAnimationFrame(mainLoop);
})();
