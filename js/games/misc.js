// Misc / chaotic / surprise microgames.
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

  // 1. STARE - do nothing
  reg({
    name:'STARE', prompt:'STARE...', duration:3000,
    setup(g){
      g.state.ch = C.randomBlockie(130);
      g.onClick(()=> g.lose());
      g.onAnyKey(()=> g.lose());
    },
    onTimeout(g){ g.win(); },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#000010'; ctx.fillRect(0,0,w,h);
      // pulse eyes open/close
      const t = performance.now()/400;
      const s = 130 + Math.sin(t)*5;
      ctx.drawImage(g.state.ch.baked, w/2-s/2, h/2-s/2 - 20, s, s);
      drawBigText(ctx, 'DO NOTHING', w/2, h - 60, 20, '#00ffe0');
    }
  });

  // 2. SHAKE - move mouse rapidly
  reg({
    name:'SHAKE!', prompt:'SHAKE MOUSE!', duration:3500,
    setup(g){
      g.state.dist = 0;
      g.state.target = 3500;
      g.state.lastX = null;
      g.state.lastY = null;
      g.state.ch = C.randomBlockie(120);
      g.state.pulse = 0;
      g.onMove((p)=>{
        if (g.state.lastX !== null){
          const d = Math.hypot(p.x - g.state.lastX, p.y - g.state.lastY);
          g.state.dist += d;
          g.state.pulse = performance.now();
        }
        g.state.lastX = p.x; g.state.lastY = p.y;
        if (g.state.dist >= g.state.target) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1a0a00'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      const wobble = Math.max(0, 1 - (t - g.state.pulse)/200) * 10;
      const ox = (Math.random()-0.5)*wobble;
      const oy = (Math.random()-0.5)*wobble;
      ctx.drawImage(g.state.ch.baked, w/2-60+ox, h/2-80+oy, 120, 120);
      drawBigText(ctx, 'SHAKE IT!', w/2, 50, 24, '#ffd400');
      const frac = Math.min(1, g.state.dist / g.state.target);
      ctx.fillStyle = '#000'; ctx.fillRect(60, h-80, w-120, 28);
      ctx.fillStyle = '#ff4081'; ctx.fillRect(60, h-80, (w-120)*frac, 28);
    }
  });

  // 3. PET - click many times on sprite
  reg({
    name:'PET!', prompt:'PET HIM!', duration:3500,
    setup(g){
      g.state.count = 0;
      g.state.target = 10;
      g.state.ch = C.randomBlockie(160);
      g.state.hearts = [];
      g.onClick((p)=>{
        g.state.count++;
        g.state.hearts.push({ x:p.x, y:p.y, t:performance.now() });
        SFX.click();
        if (g.state.count >= g.state.target) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#2c0328'; ctx.fillRect(0,0,w,h);
      // sprite bounce
      const t = performance.now();
      const bounce = Math.sin(t/150)*5;
      ctx.drawImage(g.state.ch.baked, w/2-80, h/2-100+bounce, 160, 160);
      drawBigText(ctx, `${g.state.count} / ${g.state.target}`, w/2, h - 70, 24, '#ffd400');
      drawBigText(ctx, 'TAP!', w/2, 60, 22, '#ff4081');
      // float hearts
      for (const hrt of g.state.hearts){
        const age = (t - hrt.t)/500;
        if (age > 1) continue;
        ctx.save();
        ctx.globalAlpha = 1 - age;
        ctx.font = '28px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText('❤️', hrt.x, hrt.y - age*60);
        ctx.restore();
      }
      g.state.hearts = g.state.hearts.filter(h => (t - h.t) < 500);
    }
  });

  // 4. FEED - drag food to mouth
  reg({
    name:'FEED!', prompt:'FEED HIM!', duration:4500,
    setup(g){
      g.state.ch = C.randomBlockie(140);
      g.state.food = {
        x: 80, y: g.h - 90, r: 32,
        emoji: C.pick(['🍕','🍔','🌮','🍩','🍎','🍗'])
      };
      g.state.dragging = false;
      g.state.mouth = { x: g.w/2, y: g.h/2 - 10, r: 40 };
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        const p = window.MicroEngine._canvasPos(e);
        if (Math.hypot(p.x - g.state.food.x, p.y - g.state.food.y) < g.state.food.r){
          g.state.dragging = true;
        }
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.dragging) return;
        const p = window.MicroEngine._canvasPos(e);
        g.state.food.x = p.x; g.state.food.y = p.y;
        if (Math.hypot(p.x - g.state.mouth.x, p.y - g.state.mouth.y) < g.state.mouth.r){
          g.win();
        }
      });
      g.on(g.canvas, 'pointerup', ()=>{ g.state.dragging = false; });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#003010'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'FEED HIM!', w/2, 50, 24, '#ffd400');
      ctx.drawImage(g.state.ch.baked, w/2-70, h/2-90, 140, 140);
      C.drawEmoji(ctx, g.state.food.emoji, g.state.food.x, g.state.food.y, 56);
    }
  });

  // 5. ESC - press escape... err, press everything
  reg({
    name:'SING!', prompt:'SING!', duration:3500,
    setup(g){
      const needed = ['a','s','d','f','g','h','j','k'];
      g.state.needed = C.pick([3,4]);
      g.state.picked = [];
      while (g.state.picked.length < g.state.needed){
        const k = C.pick(needed);
        if (!g.state.picked.includes(k)) g.state.picked.push(k);
      }
      g.state.pressed = new Set();
      g.on(window, 'keydown', (e)=>{
        const k = (e.key||'').toLowerCase();
        if (g.state.picked.includes(k)){
          g.state.pressed.add(k);
          SFX.tick();
          if (g.state.pressed.size === g.state.picked.length) g.win();
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#001c3c'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HOLD THESE!', w/2, 60, 20, '#00ffe0');
      const ks = g.state.picked;
      const total = ks.length;
      const spacing = (w - 80) / total;
      for (let i=0;i<total;i++){
        const x = 40 + (i+0.5)*spacing;
        const y = h/2;
        const on = g.state.pressed.has(ks[i]);
        ctx.fillStyle = on ? '#2eff9a' : '#2a0630';
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        ctx.fillRect(x-40, y-50, 80, 100);
        ctx.strokeRect(x-40, y-50, 80, 100);
        drawBigText(ctx, ks[i].toUpperCase(), x, y, 36, on ? '#000' : '#fff');
      }
      drawBigText(ctx, '(at the same time!)', w/2, h - 50, 12, '#ff4081');
    }
  });

  // 6. SPIN
  reg({
    name:'SPIN!', prompt:'SPIN IT!', duration:4500,
    setup(g){
      g.state.angle = 0;
      g.state.lastAngle = null;
      g.state.rot = 0;
      g.state.target = Math.PI*4;
      g.state.cx = g.w/2; g.state.cy = g.h/2;
      g.state.ch = C.randomBlockie(80);
      g.onMove((p)=>{
        const a = Math.atan2(p.y - g.state.cy, p.x - g.state.cx);
        if (g.state.lastAngle !== null){
          let delta = a - g.state.lastAngle;
          if (delta > Math.PI) delta -= Math.PI*2;
          if (delta < -Math.PI) delta += Math.PI*2;
          g.state.rot += delta;
          if (Math.abs(g.state.rot) >= g.state.target) g.win();
        }
        g.state.lastAngle = a;
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#001030'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CIRCLE MOUSE!', w/2, 60, 18, '#00ffe0');
      // circle guide
      ctx.strokeStyle = '#ffd400'; ctx.lineWidth=3; ctx.setLineDash([8,8]);
      ctx.beginPath(); ctx.arc(g.state.cx, g.state.cy, 140, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
      // spin character
      ctx.save();
      ctx.translate(g.state.cx, g.state.cy);
      ctx.rotate(g.state.rot);
      ctx.drawImage(g.state.ch.baked, -40, -40, 80, 80);
      ctx.restore();
      const frac = Math.min(1, Math.abs(g.state.rot) / g.state.target);
      ctx.fillStyle = '#000'; ctx.fillRect(60, h-80, w-120, 24);
      ctx.fillStyle = '#2eff9a'; ctx.fillRect(60, h-80, (w-120)*frac, 24);
    }
  });

  // 7. BLOW up balloon
  reg({
    name:'BLOW!', prompt:'BLOW BIG!', duration:3800,
    setup(g){
      g.state.size = 40;
      g.state.target = 200;
      g.state.popped = false;
      g.state.lastMash = 0;
      g.state.ended = false;
      const mash = ()=>{
        if (g.state.ended) return;
        g.state.size += 8;
        g.state.lastMash = performance.now();
        SFX.click();
        if (g.state.size > g.state.target){
          g.state.popped = true; g.state.ended = true; g.lose();
        }
      };
      g.onKey(' ', mash);
      g.onClick(mash);
    },
    onTimeout(g){
      if (g.state.ended) return;
      g.state.ended = true;
      if (g.state.size > g.state.target*0.7) g.win();
      else g.lose();
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#102840'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'MASH SPACE', w/2, 50, 20, '#ffd400');
      // balloon
      const t = performance.now();
      const wobble = Math.max(0, 1 - (t - g.state.lastMash)/150);
      const s = g.state.size + wobble*10;
      const cx = w/2, cy = h/2 + 20;
      ctx.fillStyle = '#ff4081'; ctx.strokeStyle='#000'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      // string
      ctx.strokeStyle = '#fff'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(cx, cy+s); ctx.lineTo(cx - 10, cy+s+60); ctx.stroke();
      // danger zone indicator
      if (s > g.state.target*0.7){
        drawBigText(ctx, '!!!', w/2, h-60, 32, '#ff3344');
      }
    }
  });

})();
