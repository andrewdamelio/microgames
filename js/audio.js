// Simple Web Audio SFX — chunky retro bleeps.
(function(){
  let ctx = null;
  let enabled = true;

  function ensure(){
    if (!ctx){
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch(e){ ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, opts){
    if (!enabled) return;
    const a = ensure(); if (!a) return;
    opts = opts || {};
    const t0 = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = opts.type || 'square';
    osc.frequency.value = freq;
    if (opts.slideTo){
      osc.frequency.linearRampToValueAtTime(opts.slideTo, t0 + dur);
    }
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(opts.vol || 0.12, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol){
    if (!enabled) return;
    const a = ensure(); if (!a) return;
    vol = vol || 0.1;
    const t0 = a.currentTime;
    const bufSize = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, bufSize, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i=0;i<bufSize;i++) data[i] = (Math.random()*2-1) * (1 - i/bufSize);
    const src = a.createBufferSource();
    src.buffer = buf;
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(g); g.connect(a.destination);
    src.start(t0);
  }

  const SFX = {
    win(){
      tone(660, 0.08, { vol:.15 });
      setTimeout(()=> tone(990, 0.14, { vol:.15 }), 80);
    },
    lose(){
      tone(200, 0.12, { type:'sawtooth', vol:.18, slideTo:80 });
      setTimeout(()=> noise(0.18, 0.12), 120);
    },
    click(){ tone(880, 0.04, { vol:.08 }); },
    bump(){ tone(330, 0.06, { type:'triangle', vol:.1 }); },
    gameover(){
      tone(440, 0.14, { slideTo:110, vol:.18, type:'sawtooth' });
      setTimeout(()=> tone(330, 0.18, { slideTo:80, vol:.18, type:'sawtooth' }),140);
      setTimeout(()=> tone(220, 0.28, { slideTo:55, vol:.2, type:'sawtooth' }),320);
    },
    levelup(){
      [523,659,784,1046].forEach((f,i)=> setTimeout(()=> tone(f,.09,{vol:.14}), i*70));
    },
    prompt(){ tone(1320, 0.05, { vol:.08 }); },
    tick(){ tone(1800, 0.02, { vol:.04 }); }
  };

  window.SFX = SFX;
  window.SFX.setEnabled = function(b){ enabled = !!b; };
  window.SFX.isEnabled = function(){ return enabled; };
})();
