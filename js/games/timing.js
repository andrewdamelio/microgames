// Timing-based microgames.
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

  // 1. STOP ON TARGET
  reg({
    name:'STOP!', prompt:'STOP ON GREEN', duration:4500,
    setup(g){
      g.state.pos = 0;
      g.state.dir = 1;
      g.state.speed = 3.2 + Math.random()*1.8;
      g.state.target = { min: 0.45, max: 0.55 };
      g.state.stopped = false;
      const doStop = ()=>{
        if (g.state.stopped) return;
        g.state.stopped = true;
        const frac = g.state.pos / (g.w - 80);
        if (frac >= g.state.target.min && frac <= g.state.target.max) g.win();
        else g.lose();
      };
      g.onKey(' ', doStop);
      g.onClick(doStop);
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#071028'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TAP ON GREEN!', w/2, 50, 18, '#00ffe0');
      if (!g.state.stopped){
        g.state.pos += g.state.dir * g.state.speed;
        if (g.state.pos > w - 80){ g.state.pos = w - 80; g.state.dir = -1; }
        if (g.state.pos < 0){ g.state.pos = 0; g.state.dir = 1; }
      }
      const barY = h/2;
      ctx.fillStyle = '#000'; ctx.fillRect(40, barY-24, w-80, 48);
      // target zone
      const tx = 40 + (w-80) * g.state.target.min;
      const tw = (w-80) * (g.state.target.max - g.state.target.min);
      ctx.fillStyle = '#2eff9a'; ctx.fillRect(tx, barY-24, tw, 48);
      // marker
      ctx.fillStyle = '#ffd400';
      ctx.fillRect(40 + g.state.pos - 4, barY-34, 8, 68);
      drawBigText(ctx, 'SPACE', w/2, h-80, 20, '#ffd400');
    }
  });

  // 2. REACT when green
  reg({
    name:'REACT!', prompt:'WAIT FOR GREEN', duration:4000,
    setup(g){
      g.state.color = 'red';
      g.state.switchAt = performance.now() + 700 + Math.random()*1800;
      g.onClick(()=>{
        if (g.state.color === 'green') g.win();
        else g.lose();
      });
      g.onKey(' ', ()=>{
        if (g.state.color === 'green') g.win();
        else g.lose();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      if (g.state.color==='red' && performance.now() > g.state.switchAt){
        g.state.color = 'green';
      }
      ctx.fillStyle = g.state.color==='red' ? '#ff3344' : '#2eff9a';
      ctx.fillRect(0,0,w,h);
      drawBigText(ctx, g.state.color==='red' ? 'WAIT...' : 'TAP NOW!', w/2, h/2, 42, '#000');
    }
  });

  // 3. WAIT EXACTLY
  reg({
    name:'WAIT', prompt:'WAIT FOR IT', duration:3500,
    setup(g){
      // User must tap between the cursor hitting the target zone
      g.state.pos = 0;
      g.state.speed = 0.33; // frac/sec
      g.state.targetMin = 0.85;
      g.state.targetMax = 1.0;
      g.state.tapped = false;
      const doTap = ()=>{
        if (g.state.tapped) return;
        g.state.tapped = true;
        if (g.state.pos >= g.state.targetMin && g.state.pos <= g.state.targetMax) g.win();
        else g.lose();
      };
      g.onKey(' ', doTap);
      g.onClick(doTap);
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0020'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TAP AT THE END!', w/2, 50, 16, '#00ffe0');
      if (!g.state.tapped) g.state.pos = Math.min(1, g.state.pos + (dt/1000)*g.state.speed);
      const barY = h/2;
      ctx.fillStyle = '#000'; ctx.fillRect(40, barY-20, w-80, 40);
      const tx = 40 + (w-80) * g.state.targetMin;
      const tw = (w-80) * (g.state.targetMax - g.state.targetMin);
      ctx.fillStyle = '#2eff9a'; ctx.fillRect(tx, barY-20, tw, 40);
      const mx = 40 + (w-80) * g.state.pos;
      ctx.fillStyle = '#ffd400'; ctx.fillRect(mx-4, barY-30, 8, 60);
    }
  });

  // 4. NOT YET! (inverse of react)
  reg({
    name:'NOT YET', prompt:'WAIT FOR SIGNAL', duration:4000,
    setup(g){
      g.state.signal = false;
      g.state.signalAt = performance.now() + 1200 + Math.random()*1500;
      g.state.ch = C.randomBlockie(100);
      const tap = ()=>{
        if (g.state.signal) g.win(); else g.lose();
      };
      g.onKey(' ', tap);
      g.onClick(tap);
    },
    tick(g){
      const { ctx, w, h } = g;
      if (!g.state.signal && performance.now() > g.state.signalAt){
        g.state.signal = true;
      }
      ctx.fillStyle = g.state.signal ? '#ffd400' : '#140718';
      ctx.fillRect(0,0,w,h);
      ctx.drawImage(g.state.ch.baked, w/2-50, h/2-80, 100, 100);
      drawBigText(ctx, g.state.signal ? 'GO GO GO!' : 'not yet...',
        w/2, h-80, g.state.signal ? 36 : 22, g.state.signal ? '#000' : '#777');
    }
  });

  // BEAT - press on the beat
  reg({
    name:'BEAT', prompt:'PRESS ON BEAT', duration:4200,
    setup(g){
      g.state.nextBeat = performance.now() + 800;
      g.state.interval = 700;
      g.state.beatsHit = 0;
      g.state.beatsMissed = 0;
      g.state.beatsTotal = 0;
      g.state.target = 3;
      g.state.tol = 180;
      g.state.pulse = 0;
      const tap = ()=>{
        const t = performance.now();
        const d = Math.abs(t - g.state.nextBeat);
        if (d < g.state.tol){
          g.state.beatsHit++;
          g.state.pulse = t;
          SFX.click();
          if (g.state.beatsHit >= g.state.target) g.win();
        } else {
          g.state.beatsMissed++;
          if (g.state.beatsMissed >= 2) g.lose();
        }
      };
      g.onKey(' ', tap);
      g.onClick(tap);
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#12002e'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      if (t > g.state.nextBeat + g.state.tol){
        g.state.nextBeat += g.state.interval;
        g.state.beatsTotal++;
      }
      const fracToBeat = 1 - Math.max(0, (g.state.nextBeat - t))/g.state.interval;
      const pulseStrength = Math.max(0, 1 - (t - g.state.pulse)/200);
      drawBigText(ctx, `HIT ${g.state.beatsHit}/${g.state.target}`, w/2, 60, 18, '#00ffe0');
      const cx = w/2, cy = h/2+10;
      ctx.save();
      const scale = 1 + pulseStrength*0.3;
      ctx.translate(cx, cy); ctx.scale(scale, scale);
      ctx.fillStyle = '#ffd400';
      ctx.beginPath(); ctx.arc(0,0,70,0,Math.PI*2); ctx.fill();
      ctx.restore();
      // incoming ring
      const ringR = 160 * (1 - fracToBeat) + 70;
      ctx.strokeStyle = '#ff4081'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, ringR, 0, Math.PI*2); ctx.stroke();
      drawBigText(ctx, 'SPACE', w/2, h - 70, 22, '#ffd400');
    }
  });

})();
