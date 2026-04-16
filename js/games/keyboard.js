// Keyboard-input microgames.
(function(){
  const reg = window.MicroEngine.register;
  const C = window.Characters;

  function drawCharCenter(gctx, ch, size){
    const { ctx, w, h } = gctx;
    ch = ch || C.randomChar();
    C.drawCharacter(ctx, ch, w/2, h/2 - 20, size || 120);
    return ch;
  }

  function drawBigText(ctx, text, x, y, size, color){
    ctx.save();
    ctx.font = `bold ${size}px 'Press Start 2P', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#000';
    ctx.fillStyle = color || '#ffd400';
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // 1. PRESS - hit the moving blockie
  reg({
    name:'PRESS!', prompt:'HIT IT!', duration:3000,
    setup(g){
      g.state.ch = C.randomBlockie(80);
      g.state.x = 60 + Math.random()*(g.w-120);
      g.state.y = g.h/2;
      g.state.vx = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random()*2.5);
      g.state.vy = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random()*2);
      g.state.hit = false;
      const tryHit = (p)=>{
        if (g.state.hit) return;
        if (Math.abs(p.x - g.state.x) < 44 && Math.abs(p.y - g.state.y) < 44){
          g.state.hit = true;
          g.win();
        } else {
          g.lose();
        }
      };
      g.onClick(tryHit);
      g.onKey(' ', ()=>{
        tryHit({ x: g.state.x, y: g.state.y });
      });
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1b0340'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HIT IT!', w/2, 50, 22, '#ffd400');
      if (!g.state.hit){
        g.state.x += g.state.vx * (dt/16);
        g.state.y += g.state.vy * (dt/16);
        if (g.state.x < 50){ g.state.x = 50; g.state.vx *= -1; }
        if (g.state.x > w-50){ g.state.x = w-50; g.state.vx *= -1; }
        if (g.state.y < 110){ g.state.y = 110; g.state.vy *= -1; }
        if (g.state.y > h-80){ g.state.y = h-80; g.state.vy *= -1; }
      }
      ctx.drawImage(g.state.ch.baked, g.state.x - 40, g.state.y - 40, 80, 80);
    }
  });

  // 2. SPACE
  reg({
    name:'SPACE!', prompt:'SPACE!', duration:2500,
    setup(g){
      drawCharCenter(g);
      drawBigText(g.ctx, '[ ___ ]', g.w/2, g.h - 80, 36, '#00ffe0');
      g.onKey(' ', ()=> g.win());
    }
  });

  // 3. TYPE LETTER
  reg({
    name:'TYPE!', prompt:'TYPE!', duration:3000,
    setup(g){
      const letter = C.pick('QWERTYUIOPASDFGHJKLZXCVBNM'.split(''));
      drawCharCenter(g, null, 90);
      drawBigText(g.ctx, letter, g.w/2, g.h - 110, 100, '#ffd400');
      g.onAnyKey((e)=>{
        const k = (e.key||'').toUpperCase();
        if (k === letter) g.win();
        else if (k.length === 1) g.lose();
      });
    }
  });

  // 4. UP ARROW
  reg({
    name:'UP!', prompt:'UP!', duration:2500,
    setup(g){
      drawCharCenter(g);
      drawBigText(g.ctx, '↑', g.w/2, g.h - 80, 100, '#ffd400');
      g.onKey('arrowup', ()=> g.win());
      g.onKey('w', ()=> g.win());
    }
  });

  // 5. DOWN ARROW
  reg({
    name:'DOWN!', prompt:'DOWN!', duration:2500,
    setup(g){
      drawCharCenter(g);
      drawBigText(g.ctx, '↓', g.w/2, g.h - 80, 100, '#ffd400');
      g.onKey('arrowdown', ()=> g.win());
      g.onKey('s', ()=> g.win());
    }
  });

  // 6. LEFT ARROW
  reg({
    name:'LEFT!', prompt:'LEFT!', duration:2500,
    setup(g){
      drawCharCenter(g);
      drawBigText(g.ctx, '←', g.w/2, g.h - 80, 100, '#ffd400');
      g.onKey('arrowleft', ()=> g.win());
      g.onKey('a', ()=> g.win());
    }
  });

  // 7. RIGHT ARROW
  reg({
    name:'RIGHT!', prompt:'RIGHT!', duration:2500,
    setup(g){
      drawCharCenter(g);
      drawBigText(g.ctx, '→', g.w/2, g.h - 80, 100, '#ffd400');
      g.onKey('arrowright', ()=> g.win());
      g.onKey('d', ()=> g.win());
    }
  });

  // 8. MASH! spacebar N times
  reg({
    name:'MASH!', prompt:'MASH!', duration:3500,
    setup(g){
      g.state.target = 8;
      g.state.count = 0;
      g.state.ch = C.randomBlockie(100);
      g.onKey(' ', ()=>{
        g.state.count++;
        SFX.click();
        if (g.state.count >= g.state.target) g.win();
      });
    },
    tick(g, dt, elapsed){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1a0030';
      ctx.fillRect(0,0,w,h);
      // bounce character when mashing
      const t = elapsed/100;
      const bounce = Math.sin(g.state.count*2.5) * 12;
      ctx.drawImage(g.state.ch.baked, w/2 - 50, h/2 - 80 + bounce, 100, 100);
      drawBigText(ctx, `${g.state.count} / ${g.state.target}`, w/2, h - 90, 32, '#ffd400');
      drawBigText(ctx, 'SPACE!', w/2, h - 40, 20, '#00ffe0');
    }
  });

  // 9. DON'T PRESS!
  reg({
    name:"DON'T!", prompt:"DON'T!", duration:2600,
    setup(g){
      const ch = drawCharCenter(g);
      drawBigText(g.ctx, 'do nothing', g.w/2, g.h - 80, 20, '#ff4081');
      g.onAnyKey(()=> g.lose());
      g.onClick(()=> g.lose());
    },
    onTimeout(g){ g.win(); }
  });

  // 10. HOLD KEY
  reg({
    name:'HOLD!', prompt:'HOLD SPACE', duration:3000,
    setup(g){
      g.state.holding = false;
      g.state.holdStart = 0;
      g.state.needed = 1000;
      g.state.ch = C.randomBlockie(110);
      g.on(window, 'keydown', (e)=>{
        if ((e.key===' '||e.code==='Space') && !g.state.holding){
          g.state.holding = true;
          g.state.holdStart = performance.now();
        }
      });
      g.on(window, 'keyup', (e)=>{
        if (e.key===' '||e.code==='Space'){
          const held = performance.now() - g.state.holdStart;
          if (held >= g.state.needed) g.win();
          else { g.state.holding = false; g.state.holdStart = 0; }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#20072f';
      ctx.fillRect(0,0,w,h);
      ctx.drawImage(g.state.ch.baked, w/2-55, h/2-100, 110, 110);
      let p = 0;
      if (g.state.holding){
        p = Math.min(1, (performance.now()-g.state.holdStart)/g.state.needed);
        if (p >= 1) g.win();
      }
      ctx.fillStyle = '#000';
      ctx.fillRect(60, h-110, w-120, 30);
      ctx.fillStyle = '#2eff9a';
      ctx.fillRect(60, h-110, (w-120)*p, 30);
      drawBigText(ctx, 'HOLD [SPACE]', w/2, h-50, 20, '#00ffe0');
    }
  });

  // 11. SEQUENCE
  reg({
    name:'SEQUENCE', prompt:'TYPE IT!', duration:4000,
    setup(g){
      const letters = [];
      const pool = 'QWERASDFZXCV';
      const len = 3;
      for (let i=0;i<len;i++) letters.push(C.pick(pool.split('')));
      g.state.seq = letters;
      g.state.idx = 0;
      g.onAnyKey((e)=>{
        const k = (e.key||'').toUpperCase();
        if (k.length !== 1) return;
        if (k === g.state.seq[g.state.idx]){
          g.state.idx++;
          SFX.click();
          if (g.state.idx >= g.state.seq.length) g.win();
        } else {
          g.lose();
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0b0220';
      ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TYPE IN ORDER', w/2, 60, 16, '#00ffe0');
      const letters = g.state.seq;
      const total = letters.length;
      const size = 60;
      const gap = 20;
      const totalW = total*size + (total-1)*gap;
      const startX = (w - totalW)/2;
      for (let i=0;i<total;i++){
        const x = startX + i*(size+gap);
        const y = h/2 - 30;
        ctx.fillStyle = i < g.state.idx ? '#2eff9a' : (i===g.state.idx ? '#ffd400' : '#2a1040');
        ctx.fillRect(x, y, size, size);
        ctx.strokeStyle = '#000'; ctx.lineWidth=3;
        ctx.strokeRect(x, y, size, size);
        ctx.save();
        ctx.font=`bold 36px 'Press Start 2P', monospace`;
        ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillStyle = i <= g.state.idx ? '#000' : '#fff';
        ctx.fillText(letters[i], x + size/2, y + size/2);
        ctx.restore();
      }
    }
  });

  // 12. WORD
  reg({
    name:'WORD!', prompt:'TYPE WORD', duration:4500,
    setup(g){
      const words = ['CAT','DOG','BUG','MOP','ZAP','TAX','GUN','FOX','PIE','HAM','JAM','WOW'];
      g.state.word = C.pick(words);
      g.state.typed = '';
      g.onAnyKey((e)=>{
        const k = (e.key||'').toUpperCase();
        if (k.length !== 1) return;
        g.state.typed += k;
        SFX.click();
        const word = g.state.word;
        if (g.state.typed.length === word.length){
          if (g.state.typed === word) g.win(); else g.lose();
        } else if (g.state.typed !== word.substr(0, g.state.typed.length)){
          g.lose();
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#170a33';
      ctx.fillRect(0,0,w,h);
      drawBigText(ctx, g.state.word, w/2, h/2 - 40, 62, '#ffd400');
      drawBigText(ctx, g.state.typed + '_', w/2, h/2 + 60, 36, '#00ffe0');
    }
  });

})();
