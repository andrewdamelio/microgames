// Rhythm microgames.
(function(){
  const reg = window.MicroEngine.register;
  const C = window.Characters;

  function drawBigText(ctx, text, x, y, size, color){
    ctx.save();
    ctx.font = `bold ${size}px 'Press Start 2P', monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = '#000';
    ctx.fillStyle = color || '#ffd400';
    ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
    ctx.restore();
  }

  // 1. DDR - 3 arrows, hit each when it crosses target line
  reg({
    name:'DDR!', prompt:'HIT ARROWS!', duration:5200,
    setup(g){
      const dirs = ['←','↓','↑','→'];
      const dirKeys = {'←':['arrowleft','a'], '↓':['arrowdown','s'], '↑':['arrowup','w'], '→':['arrowright','d']};
      const arrows = [];
      const N = 4;
      for (let i=0;i<N;i++){
        const dir = dirs[Math.floor(Math.random()*dirs.length)];
        arrows.push({
          dir, y: -60 - i*130, hit: false, missed: false
        });
      }
      g.state.arrows = arrows;
      g.state.hits = 0;
      g.state.misses = 0;
      g.state.dirKeys = dirKeys;
      g.state.lineY = g.h - 140;
      g.onAnyKey((e)=>{
        const k = (e.key||'').toLowerCase();
        for (const a of arrows){
          if (a.hit || a.missed) continue;
          if (Math.abs(a.y - g.state.lineY) < 50){
            if (dirKeys[a.dir].includes(k)){
              a.hit = true; g.state.hits++; SFX.click();
              if (g.state.hits >= 3) g.win();
              return;
            }
          }
        }
      });
    },
    onTimeout(g){ if (g.state.hits >= 3) g.win(); else g.lose(); },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0b0518'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HIT ON LINE!', w/2, 40, 16, '#ffd400');
      // target line
      ctx.strokeStyle = '#2eff9a'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(0, g.state.lineY); ctx.lineTo(w, g.state.lineY); ctx.stroke();
      // arrows fall
      for (const a of g.state.arrows){
        if (!a.hit && !a.missed){ a.y += 0.28*dt; }
        if (a.y > g.state.lineY + 60 && !a.hit && !a.missed){ a.missed = true; g.state.misses++; if (g.state.misses >= 2) g.lose(); }
        if (a.hit) continue;
        ctx.save();
        ctx.fillStyle = a.missed ? '#555' : '#ffd400';
        ctx.font = `bold 64px sans-serif`;
        ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText(a.dir, w/2, a.y);
        ctx.restore();
      }
      drawBigText(ctx, `HITS ${g.state.hits}/3`, w/2, h - 50, 16, '#00ffe0');
    }
  });

  // 2. TEMPO - match tempo of 3 beats
  reg({
    name:'TEMPO', prompt:'MATCH TEMPO', duration:6500,
    setup(g){
      const bpm = 500 + Math.floor(Math.random()*200);
      g.state.bpm = bpm;
      g.state.phase = 'show';
      g.state.showCount = 0;
      g.state.lastShowBeat = performance.now();
      g.state.taps = [];
      g.state.pulse = 0;
      const tap = ()=>{
        if (g.state.phase !== 'input') return;
        const t = performance.now();
        g.state.taps.push(t);
        g.state.pulse = t;
        SFX.click();
        if (g.state.taps.length === 3){
          // compute user tempo avg
          const d1 = g.state.taps[1] - g.state.taps[0];
          const d2 = g.state.taps[2] - g.state.taps[1];
          const avg = (d1+d2)/2;
          const diff = Math.abs(avg - bpm);
          if (diff < 120) g.win(); else g.lose();
        }
      };
      g.onKey(' ', tap); g.onClick(tap);
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#110022'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      if (g.state.phase === 'show'){
        if (t - g.state.lastShowBeat > g.state.bpm){
          g.state.lastShowBeat = t;
          g.state.showCount++;
          SFX.tick();
          g.state.pulse = t;
          if (g.state.showCount >= 4){ g.state.phase = 'input'; g.state.taps = []; }
        }
      }
      drawBigText(ctx, g.state.phase==='show'?'LISTEN...':'TAP 3x!', w/2, 50, 22, '#ffd400');
      // pulse
      const p = Math.max(0, 1 - (t - g.state.pulse)/180);
      const r = 60 + p*40;
      ctx.fillStyle = g.state.phase==='show' ? '#ff4081' : '#2eff9a';
      ctx.beginPath(); ctx.arc(w/2, h/2, r, 0, Math.PI*2); ctx.fill();
      drawBigText(ctx, `${g.state.taps.length} / 3`, w/2, h - 60, 22, '#00ffe0');
    }
  });

  // 3. NOTES falling, hit key as each arrives
  reg({
    name:'NOTES!', prompt:'HIT KEYS!', duration:5500,
    setup(g){
      const lanes = ['A','S','D','F'];
      const laneX = i => 80 + i*((g.w-160)/3);
      const notes = [];
      for (let i=0;i<5;i++){
        notes.push({
          lane: Math.floor(Math.random()*lanes.length),
          y: -80 - i*100,
          hit: false, missed: false
        });
      }
      g.state.notes = notes;
      g.state.lanes = lanes;
      g.state.laneX = laneX;
      g.state.lineY = g.h - 140;
      g.state.hits = 0;
      g.onAnyKey((e)=>{
        const k = (e.key||'').toUpperCase();
        const laneIdx = lanes.indexOf(k);
        if (laneIdx === -1) return;
        for (const n of notes){
          if (n.hit || n.missed) continue;
          if (n.lane === laneIdx && Math.abs(n.y - g.state.lineY) < 55){
            n.hit = true; g.state.hits++; SFX.click();
            if (g.state.hits >= 3) g.win();
            return;
          }
        }
      });
    },
    onTimeout(g){ if (g.state.hits >= 3) g.win(); else g.lose(); },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#040025'; ctx.fillRect(0,0,w,h);
      // lanes
      for (let i=0;i<g.state.lanes.length;i++){
        const x = g.state.laneX(i);
        ctx.strokeStyle = '#222'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x, h-60); ctx.stroke();
        // target circle
        ctx.fillStyle = '#1a1a4a'; ctx.beginPath(); ctx.arc(x, g.state.lineY, 32, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#00ffe0'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x, g.state.lineY, 32, 0, Math.PI*2); ctx.stroke();
        drawBigText(ctx, g.state.lanes[i], x, g.state.lineY, 22, '#00ffe0');
      }
      // notes
      for (const n of g.state.notes){
        if (!n.hit && !n.missed) n.y += 0.32*dt;
        if (n.y > g.state.lineY + 50 && !n.hit && !n.missed){ n.missed = true; }
        if (n.hit) continue;
        const x = g.state.laneX(n.lane);
        ctx.fillStyle = n.missed ? '#444' : '#ffd400';
        ctx.beginPath(); ctx.arc(x, n.y, 26, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#000'; ctx.lineWidth=2; ctx.stroke();
      }
      drawBigText(ctx, `HITS ${g.state.hits}/3`, w/2, 50, 16, '#ffd400');
    }
  });

  // 4. CLAP - 4 down beats in a row, tap each
  reg({
    name:'CLAP!', prompt:'CLAP 4x!', duration:5500,
    setup(g){
      g.state.interval = 550;
      g.state.nextBeat = performance.now() + 700;
      g.state.count = 0;
      g.state.missed = 0;
      g.state.pulse = 0;
      g.state.target = 4;
      const tap = ()=>{
        const t = performance.now();
        const d = Math.abs(t - g.state.nextBeat);
        if (d < 200){
          g.state.count++;
          g.state.pulse = t;
          SFX.click();
          if (g.state.count >= g.state.target) g.win();
        } else {
          g.state.missed++;
          if (g.state.missed >= 2) g.lose();
        }
      };
      g.onKey(' ', tap); g.onClick(tap);
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#20004a'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      while (t > g.state.nextBeat + 200){
        g.state.nextBeat += g.state.interval;
      }
      drawBigText(ctx, 'CLAP ON BEAT', w/2, 50, 18, '#ffd400');
      // pulsing circle
      const frac = Math.max(0, Math.min(1, (g.state.nextBeat - t) / g.state.interval));
      ctx.strokeStyle = '#ff4081'; ctx.lineWidth=6;
      ctx.beginPath(); ctx.arc(w/2, h/2, 50 + frac*130, 0, Math.PI*2); ctx.stroke();
      const pulse = Math.max(0, 1 - (t - g.state.pulse)/180);
      ctx.fillStyle = '#ffd400';
      ctx.beginPath(); ctx.arc(w/2, h/2, 50 + pulse*20, 0, Math.PI*2); ctx.fill();
      drawBigText(ctx, `${g.state.count} / ${g.state.target}`, w/2, h-70, 24, '#00ffe0');
    }
  });

  // 5. ECHO - 3-note melody, play back by clicking pads
  reg({
    name:'ECHO', prompt:'REPEAT TUNE', duration:7000,
    setup(g){
      const N = 3;
      const seq = [];
      for (let i=0;i<N;i++) seq.push(Math.floor(Math.random()*3));
      g.state.seq = seq;
      g.state.phase = 'play';
      g.state.playIdx = 0;
      g.state.playT = performance.now() + 300;
      g.state.inputIdx = 0;
      g.state.flash = -1;
      g.state.flashT = 0;
      const pads = [
        { freq: 440, color:'#ff4081' },
        { freq: 660, color:'#2eff9a' },
        { freq: 880, color:'#ffd400' },
      ];
      g.state.pads = pads;
      const padX = i => g.w/2 + (i-1)*110;
      const padY = g.h - 140;
      g.state.padX = padX; g.state.padY = padY;
      g.onClick((p)=>{
        if (g.state.phase !== 'input') return;
        for (let i=0;i<3;i++){
          const x = padX(i);
          if (Math.abs(p.x-x)<50 && Math.abs(p.y-padY)<50){
            g.state.flash = i; g.state.flashT = performance.now();
            SFX.click();
            if (window.SFX && typeof SFX !== 'undefined'){ /* rely on SFX.click */ }
            if (i === seq[g.state.inputIdx]){
              g.state.inputIdx++;
              if (g.state.inputIdx >= seq.length) g.win();
            } else {
              g.lose();
            }
            return;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#080028'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      if (g.state.phase === 'play'){
        if (t > g.state.playT){
          if (g.state.playIdx < g.state.seq.length){
            g.state.flash = g.state.seq[g.state.playIdx];
            g.state.flashT = t;
            SFX.tick();
            g.state.playIdx++;
            g.state.playT = t + 550;
          } else if (t > g.state.playT + 300){
            g.state.phase = 'input';
            g.state.flash = -1;
          }
        }
      }
      drawBigText(ctx, g.state.phase==='play'?'LISTEN':'REPEAT', w/2, 50, 22, '#ffd400');
      for (let i=0;i<3;i++){
        const x = g.state.padX(i);
        const y = g.state.padY;
        const flashing = g.state.flash === i && (t - g.state.flashT < 300);
        ctx.fillStyle = flashing ? g.state.pads[i].color : '#220044';
        ctx.strokeStyle = g.state.pads[i].color; ctx.lineWidth=4;
        ctx.fillRect(x-50, y-50, 100, 100);
        ctx.strokeRect(x-50, y-50, 100, 100);
      }
      drawBigText(ctx, `${g.state.inputIdx} / ${g.state.seq.length}`, w/2, h-40, 16, '#00ffe0');
    }
  });

})();
