// Movement / arrow-key microgames.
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

  // Track a set of held keys
  function trackKeys(g){
    const keys = {};
    g.state._keys = keys;
    g.on(window, 'keydown', (e)=>{
      const k = (e.key||'').toLowerCase();
      keys[k] = true;
    });
    g.on(window, 'keyup', (e)=>{
      const k = (e.key||'').toLowerCase();
      keys[k] = false;
    });
    return keys;
  }

  // 1. DODGE projectiles
  reg({
    name:'DODGE!', prompt:'DODGE!', duration:4500,
    setup(g){
      const keys = trackKeys(g);
      g.state.ch = C.randomBlockie(54);
      g.state.px = g.w/2; g.state.py = g.h-100;
      g.state.r = 22;
      g.state.projectiles = [];
      g.state.spawnAt = performance.now() + 250;
      g.state.ended = false;
    },
    onTimeout(g){ if(!g.state.ended){ g.state.ended=true; g.win(); } },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#05011a'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DODGE!', w/2, 40, 20, '#ff4081');
      const keys = g.state._keys;
      const sp = 0.28 * dt;
      if (keys['arrowleft']||keys['a']) g.state.px -= sp;
      if (keys['arrowright']||keys['d']) g.state.px += sp;
      if (keys['arrowup']||keys['w']) g.state.py -= sp;
      if (keys['arrowdown']||keys['s']) g.state.py += sp;
      g.state.px = Math.max(25, Math.min(w-25, g.state.px));
      g.state.py = Math.max(80, Math.min(h-25, g.state.py));

      // spawn
      if (performance.now() > g.state.spawnAt){
        g.state.projectiles.push({
          x: Math.random()*w, y: -30,
          vx: (Math.random()-0.5)*3,
          vy: 3 + Math.random()*3 + g.level*0.2,
          r: 16
        });
        g.state.spawnAt = performance.now() + 300 + Math.random()*200;
      }

      // update projectiles
      for (const p of g.state.projectiles){
        p.x += p.vx*(dt/16); p.y += p.vy*(dt/16);
      }
      g.state.projectiles = g.state.projectiles.filter(p => p.y < h+30 && p.x > -30 && p.x < w+30);

      // collide
      for (const p of g.state.projectiles){
        const dx = p.x - g.state.px, dy = p.y - g.state.py;
        if (dx*dx+dy*dy < (p.r+g.state.r)*(p.r+g.state.r)){
          if (!g.state.ended){ g.state.ended = true; g.lose(); }
          return;
        }
      }

      // draw projectiles
      for (const p of g.state.projectiles){
        ctx.fillStyle = '#ff3344'; ctx.strokeStyle='#000'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); ctx.stroke();
      }
      // draw player
      ctx.drawImage(g.state.ch.baked, g.state.px-27, g.state.py-27, 54, 54);
    }
  });

  // 2. CHASE - reach target
  reg({
    name:'CHASE!', prompt:'REACH IT!', duration:4000,
    setup(g){
      trackKeys(g);
      g.state.ch = C.randomBlockie(60);
      g.state.target = C.randomEmoji();
      g.state.px = 60; g.state.py = g.h/2;
      g.state.tx = g.w - 60; g.state.ty = g.h/2 + (Math.random()-0.5)*200;
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#013013'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CATCH IT!', w/2, 40, 20, '#2eff9a');
      const keys = g.state._keys;
      const sp = 0.32 * dt;
      if (keys['arrowleft']||keys['a']) g.state.px -= sp;
      if (keys['arrowright']||keys['d']) g.state.px += sp;
      if (keys['arrowup']||keys['w']) g.state.py -= sp;
      if (keys['arrowdown']||keys['s']) g.state.py += sp;
      g.state.px = Math.max(30, Math.min(w-30, g.state.px));
      g.state.py = Math.max(80, Math.min(h-30, g.state.py));

      // target wanders slowly
      g.state.tx += Math.sin(performance.now()/400) * 0.5;

      // draw target
      C.drawCharacter(ctx, g.state.target, g.state.tx, g.state.ty, 60);
      // draw player
      ctx.drawImage(g.state.ch.baked, g.state.px-30, g.state.py-30, 60, 60);

      const dx = g.state.px - g.state.tx, dy = g.state.py - g.state.ty;
      if (dx*dx + dy*dy < 50*50) g.win();
    }
  });

  // 3. CATCH falling
  reg({
    name:'CATCH!', prompt:'CATCH!', duration:4500,
    setup(g){
      trackKeys(g);
      g.state.x = g.w/2;
      g.state.items = [];
      g.state.caught = 0;
      g.state.target = 3;
      g.state.spawnAt = performance.now() + 200;
      g.state.basketCh = C.randomBlockie(70);
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#170730'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, `CATCH ${g.state.caught}/${g.state.target}`, w/2, 40, 18, '#ffd400');
      const keys = g.state._keys;
      const sp = 0.42 * dt;
      if (keys['arrowleft']||keys['a']) g.state.x -= sp;
      if (keys['arrowright']||keys['d']) g.state.x += sp;
      g.state.x = Math.max(45, Math.min(w-45, g.state.x));

      if (performance.now() > g.state.spawnAt){
        g.state.items.push({ x: 40 + Math.random()*(w-80), y:-20, vy: 4 + Math.random()*2 });
        g.state.spawnAt = performance.now() + 500 + Math.random()*400;
      }

      for (const it of g.state.items){
        it.y += it.vy * (dt/16);
      }

      // catch
      for (const it of g.state.items){
        if (it.y > h-80 && Math.abs(it.x - g.state.x) < 50){
          it.caught = true;
          g.state.caught++;
          SFX.click();
          if (g.state.caught >= g.state.target) g.win();
        }
        if (it.y > h){ it.gone = true; }
      }
      g.state.items = g.state.items.filter(it => !it.caught && !it.gone);

      // draw items (coins)
      for (const it of g.state.items){
        ctx.fillStyle = '#ffd400'; ctx.strokeStyle='#000'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.arc(it.x, it.y, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        drawBigText(ctx, '$', it.x, it.y, 18, '#000');
      }

      // draw basket/player
      ctx.drawImage(g.state.basketCh.baked, g.state.x-35, h-75, 70, 70);
    }
  });

  // 4. FLAP (flappy-ish)
  reg({
    name:'FLAP!', prompt:'FLAP TO GAP', duration:4500,
    setup(g){
      g.state.y = g.h/2;
      g.state.vy = 0;
      g.state.ch = C.randomEmoji();
      g.state.pipes = [];
      g.state.pipeAt = performance.now() + 600;
      g.state.passed = 0;
      g.state.target = 2;
      const flap = ()=>{ g.state.vy = -7; SFX.click(); };
      g.onKey(' ', flap);
      g.onClick(flap);
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0b173f'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TAP TO FLAP', w/2, 40, 14, '#00ffe0');
      drawBigText(ctx, `${g.state.passed}/${g.state.target}`, w/2, 70, 20, '#ffd400');
      // gravity
      g.state.vy += 0.4 * (dt/16);
      g.state.y += g.state.vy * (dt/16);
      if (g.state.y < 30 || g.state.y > h-30){
        return g.lose();
      }

      if (performance.now() > g.state.pipeAt){
        const gapY = 150 + Math.random()*(h-300);
        const gapH = 150;
        g.state.pipes.push({ x: w + 30, gapY, gapH, passed: false });
        g.state.pipeAt = performance.now() + 1100;
      }
      // move pipes
      for (const p of g.state.pipes){ p.x -= 3.2 * (dt/16); }
      g.state.pipes = g.state.pipes.filter(p => p.x > -60);

      // draw + check collisions
      const px = 100;
      for (const p of g.state.pipes){
        ctx.fillStyle = '#2eff9a';
        ctx.fillRect(p.x-30, 0, 60, p.gapY - p.gapH/2);
        ctx.fillRect(p.x-30, p.gapY + p.gapH/2, 60, h - (p.gapY+p.gapH/2));
        ctx.strokeStyle = '#000'; ctx.lineWidth=3;
        ctx.strokeRect(p.x-30, 0, 60, p.gapY - p.gapH/2);
        ctx.strokeRect(p.x-30, p.gapY + p.gapH/2, 60, h - (p.gapY+p.gapH/2));

        if (Math.abs(p.x - px) < 30 + 22){
          if (g.state.y < p.gapY - p.gapH/2 + 22 || g.state.y > p.gapY + p.gapH/2 - 22){
            return g.lose();
          }
        }
        if (!p.passed && p.x < px - 30){
          p.passed = true;
          g.state.passed++;
          SFX.win();
          if (g.state.passed >= g.state.target) g.win();
        }
      }

      // player
      C.drawCharacter(ctx, g.state.ch, px, g.state.y, 60);
    }
  });

  // 5. JUMP over obstacle
  reg({
    name:'JUMP!', prompt:'JUMP!', duration:4000,
    setup(g){
      g.state.ch = C.randomBlockie(70);
      g.state.x = 100;
      g.state.y = g.h - 120;
      g.state.vy = 0;
      g.state.ground = g.h - 120;
      g.state.obstacles = [];
      g.state.spawnAt = performance.now() + 500;
      g.state.survived = 0;
      const jump = ()=>{
        if (g.state.y >= g.state.ground - 1){ g.state.vy = -11; SFX.click(); }
      };
      g.onKey(' ', jump);
      g.onKey('arrowup', jump);
      g.onKey('w', jump);
      g.onClick(jump);
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#2a102d'; ctx.fillRect(0,0,w,h);
      // ground
      ctx.fillStyle = '#4a2060'; ctx.fillRect(0, g.state.ground+60, w, 80);
      drawBigText(ctx, `JUMP! ${g.state.survived}/2`, w/2, 40, 18, '#ffd400');

      g.state.vy += 0.5 * (dt/16);
      g.state.y += g.state.vy * (dt/16);
      if (g.state.y > g.state.ground){ g.state.y = g.state.ground; g.state.vy = 0; }

      if (performance.now() > g.state.spawnAt){
        g.state.obstacles.push({ x: w+30, passed:false });
        g.state.spawnAt = performance.now() + 1200;
      }
      for (const o of g.state.obstacles){ o.x -= 5*(dt/16); }
      g.state.obstacles = g.state.obstacles.filter(o => o.x > -40);

      for (const o of g.state.obstacles){
        // obstacle is 30x50 at ground
        ctx.fillStyle = '#ff3344'; ctx.strokeStyle='#000'; ctx.lineWidth=3;
        ctx.fillRect(o.x-15, g.state.ground+20, 30, 40);
        ctx.strokeRect(o.x-15, g.state.ground+20, 30, 40);
        const playerBottom = g.state.y + 35;
        if (Math.abs(o.x - g.state.x) < 35 && playerBottom > g.state.ground + 20){
          return g.lose();
        }
        if (!o.passed && o.x < g.state.x - 15){
          o.passed = true; g.state.survived++;
          if (g.state.survived >= 2) g.win();
        }
      }

      ctx.drawImage(g.state.ch.baked, g.state.x-35, g.state.y-35, 70, 70);
    }
  });

  // 6. BALANCE
  reg({
    name:'BALANCE', prompt:'STAY CENTER', duration:4200,
    setup(g){
      g.state.ballX = g.w/2;
      g.state.ballVX = 0;
      g.state.tilt = 0;
      g.state.tiltV = 0.001 * (Math.random() > 0.5 ? 1 : -1);
      g.state.ended = false;
    },
    onTimeout(g){ if(!g.state.ended){ g.state.ended = true; g.win(); } },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#001f2a'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'BALANCE!', w/2, 40, 22, '#00ffe0');
      drawBigText(ctx, '← →', w/2, 75, 18, '#ffd400');
      const keys = g.state._keys || trackKeys(g);

      // tilt chaos
      g.state.tiltV += (Math.random()-0.5)*0.0006;
      g.state.tilt += g.state.tiltV * dt;
      g.state.tilt = Math.max(-0.5, Math.min(0.5, g.state.tilt));

      // input counter-tilt
      if (keys['arrowleft']||keys['a']) g.state.tiltV -= 0.00003*dt;
      if (keys['arrowright']||keys['d']) g.state.tiltV += 0.00003*dt;
      g.state.tiltV *= 0.98;

      // ball responds to tilt
      g.state.ballVX += g.state.tilt * 0.3 * (dt/16);
      g.state.ballVX *= 0.98;
      g.state.ballX += g.state.ballVX * (dt/16);

      // platform
      const cx = w/2, cy = h/2 + 60;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(g.state.tilt);
      ctx.fillStyle = '#4a2060'; ctx.fillRect(-200,0,400,20);
      ctx.strokeStyle = '#000'; ctx.lineWidth=3; ctx.strokeRect(-200,0,400,20);
      ctx.restore();

      // ball
      const bxLocal = g.state.ballX - cx;
      const byLocal = -18;
      const ballDx = Math.cos(g.state.tilt) * bxLocal - Math.sin(g.state.tilt) * byLocal;
      const ballDy = Math.sin(g.state.tilt) * bxLocal + Math.cos(g.state.tilt) * byLocal;
      const bx = cx + ballDx;
      const by = cy + ballDy;
      ctx.fillStyle = '#ffd400'; ctx.strokeStyle='#000'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI*2); ctx.fill(); ctx.stroke();

      if (Math.abs(g.state.ballX - cx) > 200){
        if(!g.state.ended){ g.state.ended = true; g.lose(); }
      }
    }
  });

  // 7. FLEE
  reg({
    name:'FLEE!', prompt:'FLEE!', duration:4500,
    setup(g){
      trackKeys(g);
      g.state.ch = C.randomBlockie(56);
      g.state.px = g.w/2; g.state.py = g.h/2;
      g.state.enemies = [];
      for (let i=0;i<3;i++){
        g.state.enemies.push({
          x: Math.random()*g.w,
          y: Math.random()*g.h,
          speed: 1.5 + Math.random()*1.2,
          emoji: C.pick(['👹','🐺','👻','🦈'])
        });
      }
      g.state.ended = false;
    },
    onTimeout(g){ if(!g.state.ended){ g.state.ended = true; g.win(); } },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#200010'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'SURVIVE!', w/2, 40, 20, '#ff4081');
      const keys = g.state._keys;
      const sp = 0.38 * dt;
      if (keys['arrowleft']||keys['a']) g.state.px -= sp;
      if (keys['arrowright']||keys['d']) g.state.px += sp;
      if (keys['arrowup']||keys['w']) g.state.py -= sp;
      if (keys['arrowdown']||keys['s']) g.state.py += sp;
      g.state.px = Math.max(30, Math.min(w-30, g.state.px));
      g.state.py = Math.max(80, Math.min(h-30, g.state.py));

      for (const en of g.state.enemies){
        const dx = g.state.px - en.x, dy = g.state.py - en.y;
        const d = Math.sqrt(dx*dx+dy*dy) || 1;
        en.x += (dx/d) * en.speed * (dt/16);
        en.y += (dy/d) * en.speed * (dt/16);
        C.drawEmoji(ctx, en.emoji, en.x, en.y, 44);
        if (d < 40){ if(!g.state.ended){ g.state.ended = true; g.lose(); } return; }
      }
      ctx.drawImage(g.state.ch.baked, g.state.px-28, g.state.py-28, 56, 56);
    }
  });

  // 8. AIM with mouse
  reg({
    name:'AIM!', prompt:'SHOOT ALL!', duration:4000,
    setup(g){
      g.state.targets = [];
      for (let i=0;i<4;i++){
        g.state.targets.push({
          x: 60 + Math.random()*(g.w-120),
          y: 120 + Math.random()*(g.h-240),
          r: 28, alive: true
        });
      }
      g.state.mx = g.w/2; g.state.my = g.h/2;
      g.onMove(p => { g.state.mx = p.x; g.state.my = p.y; });
      g.onClick(p => {
        for (const t of g.state.targets){
          if (!t.alive) continue;
          const dx = p.x - t.x, dy = p.y - t.y;
          if (dx*dx+dy*dy < t.r*t.r){
            t.alive = false;
            SFX.click();
            break;
          }
        }
        if (g.state.targets.every(t => !t.alive)) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#070014'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'SHOOT THEM!', w/2, 40, 18, '#00ffe0');
      for (const t of g.state.targets){
        if (!t.alive) continue;
        // bullseye
        ctx.fillStyle = '#ff3344'; ctx.beginPath(); ctx.arc(t.x,t.y,t.r,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(t.x,t.y,t.r*0.6,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#ff3344'; ctx.beginPath(); ctx.arc(t.x,t.y,t.r*0.3,0,Math.PI*2); ctx.fill();
      }
      // crosshair
      ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(g.state.mx-20, g.state.my); ctx.lineTo(g.state.mx+20, g.state.my);
      ctx.moveTo(g.state.mx, g.state.my-20); ctx.lineTo(g.state.mx, g.state.my+20);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(g.state.mx, g.state.my, 15, 0, Math.PI*2); ctx.stroke();
    }
  });

})();
