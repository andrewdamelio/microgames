// Physics-based microgames.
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

  // 1. CATAPULT - hold to charge, release to launch (aim fixed)
  reg({
    name:'LAUNCH!', prompt:'HIT TARGET', duration:4500,
    setup(g){
      g.state.power = 0;
      g.state.charging = false;
      g.state.fired = false;
      g.state.ch = C.randomBlockie(48);
      g.state.px = 80;
      g.state.py = g.h - 100;
      g.state.vx = 0;
      g.state.vy = 0;
      g.state.target = { x: g.w - 100, y: g.h - 120, r: 55 };
      const beginCharge = ()=>{ if (!g.state.fired) g.state.charging = true; };
      const endCharge = ()=>{
        if (g.state.fired || !g.state.charging) return;
        g.state.fired = true;
        g.state.charging = false;
        const p = g.state.power;
        g.state.vx = 6 + p*0.22;
        g.state.vy = -(7 + p*0.14);
      };
      g.on(window, 'keydown', (e)=>{ if (e.key === ' ' && !e.repeat) beginCharge(); });
      g.on(window, 'keyup',   (e)=>{ if (e.key === ' ') endCharge(); });
      g.on(g.canvas, 'pointerdown', (e)=>{ e.preventDefault(); beginCharge(); });
      g.on(g.canvas, 'pointerup',   ()=> endCharge());
    },
    onTimeout(g){ if (!g.state.fired) g.lose(); else g.lose(); },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0e2017'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HOLD SPACE', w/2, 40, 18, '#ffd400');
      // ground
      ctx.fillStyle = '#2d4d2d'; ctx.fillRect(0, h-60, w, 60);

      if (g.state.charging){
        g.state.power = Math.min(100, g.state.power + dt*0.15);
      }
      if (g.state.fired){
        g.state.vy += 0.38 * (dt/16);
        g.state.px += g.state.vx * (dt/16);
        g.state.py += g.state.vy * (dt/16);
        if (g.state.py > h-60){
          const hit = Math.hypot(g.state.px - g.state.target.x, g.state.py - g.state.target.y) < g.state.target.r + 20;
          if (hit) g.win(); else g.lose();
        }
      }

      // target
      ctx.fillStyle='#ff3344'; ctx.strokeStyle='#fff'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(g.state.target.x, g.state.target.y, g.state.target.r, 0, Math.PI*2);
      ctx.fill(); ctx.stroke();
      drawBigText(ctx, 'HIT', g.state.target.x, g.state.target.y, 18, '#fff');

      // character
      ctx.drawImage(g.state.ch.baked, g.state.px-24, g.state.py-24, 48, 48);

      // power bar
      ctx.fillStyle = '#000'; ctx.fillRect(60, h-40, w-120, 14);
      ctx.fillStyle = g.state.power > 70 ? '#ff3344' : (g.state.power > 40 ? '#ffd400' : '#2eff9a');
      ctx.fillRect(60, h-40, (w-120) * g.state.power/100, 14);
    }
  });

  // 2. BOUNCE - click paddle to bounce ball into hoop
  reg({
    name:'BOUNCE!', prompt:'BOUNCE IN!', duration:4500,
    setup(g){
      g.state.ball = { x: 100, y: 100, vx: 2.2, vy: 3 };
      g.state.paddleX = g.w/2;
      g.state.hoop = { x: g.w - 80, y: 120, r: 40 };
      g.state.ended = false;
      g.on(g.canvas, 'pointermove', (e)=>{
        const p = window.MicroEngine._canvasPos(e);
        g.state.paddleX = Math.max(60, Math.min(g.w-60, p.x));
      });
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#090218'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'MOVE PADDLE', w/2, 40, 16, '#00ffe0');
      const b = g.state.ball;
      b.vy += 0.22*(dt/16);
      b.x += b.vx*(dt/16); b.y += b.vy*(dt/16);
      if (b.x < 12){ b.x=12; b.vx *= -1; }
      if (b.x > w-12){ b.x = w-12; b.vx *= -1; }
      if (b.y < 12) { b.y = 12; b.vy *= -1; }
      // paddle
      const py = h - 80;
      ctx.fillStyle = '#ffd400'; ctx.fillRect(g.state.paddleX - 60, py, 120, 14);
      // paddle collision
      if (b.y+12 > py && b.y+12 < py+14 && Math.abs(b.x - g.state.paddleX) < 60 && b.vy > 0){
        b.vy = -(8 + Math.random()*2);
        b.vx += (b.x - g.state.paddleX) * 0.08;
        SFX.bump();
      }
      // hoop
      const hp = g.state.hoop;
      ctx.strokeStyle = '#ff3344'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(hp.x, hp.y, hp.r, 0.2, Math.PI - 0.2); ctx.stroke();
      // win when ball enters hoop from above
      if (Math.hypot(b.x-hp.x, b.y-hp.y) < hp.r && b.vy > 0 && b.y > hp.y - 10){
        if (!g.state.ended){ g.state.ended = true; g.win(); }
      }
      if (b.y > h){ if (!g.state.ended){ g.state.ended = true; g.lose(); } }
      // draw ball
      ctx.fillStyle = '#ff4081'; ctx.strokeStyle='#fff'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(b.x, b.y, 12, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    }
  });

  // 3. STACK BLOCKS
  reg({
    name:'STACK!', prompt:'STACK 3!', duration:5500,
    setup(g){
      g.state.stacked = 0;
      g.state.target = 3;
      g.state.moving = { x: 0, width: 120, dir: 1, y: 140, speed: 4 };
      g.state.piles = [{ x: g.w/2 - 60, y: g.h - 120, width: 120 }];
      g.state.ended = false;
      const drop = ()=>{
        if (g.state.ended) return;
        const top = g.state.piles[g.state.piles.length-1];
        const mv = g.state.moving;
        const left = Math.max(mv.x, top.x);
        const right = Math.min(mv.x + mv.width, top.x + top.width);
        const overlap = right - left;
        if (overlap < 20){
          g.state.ended = true; g.lose(); return;
        }
        // Trim to overlap
        const newWidth = overlap;
        const newX = left;
        const newY = top.y - 30;
        g.state.piles.push({ x: newX, y: newY, width: newWidth });
        g.state.stacked++;
        SFX.click();
        if (g.state.stacked >= g.state.target){ g.state.ended = true; g.win(); return; }
        // next moving block
        mv.width = newWidth;
        mv.y -= 30;
        mv.x = 0;
        mv.speed += 0.6;
      };
      g.onKey(' ', drop);
      g.onClick(drop);
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#01132a'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, `STACK ${g.state.stacked}/${g.state.target}`, w/2, 40, 18, '#ffd400');
      if (!g.state.ended){
        const mv = g.state.moving;
        mv.x += mv.dir * mv.speed * (dt/16);
        if (mv.x + mv.width > w){ mv.x = w - mv.width; mv.dir = -1; }
        if (mv.x < 0){ mv.x = 0; mv.dir = 1; }
        ctx.fillStyle = '#00ffe0'; ctx.fillRect(mv.x, mv.y, mv.width, 26);
        ctx.strokeStyle = '#000'; ctx.lineWidth=3; ctx.strokeRect(mv.x, mv.y, mv.width, 26);
      }
      for (const p of g.state.piles){
        ctx.fillStyle = '#ffd400';
        ctx.fillRect(p.x, p.y, p.width, 26);
        ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
        ctx.strokeRect(p.x, p.y, p.width, 26);
      }
    }
  });

  // 4. FLING slingshot
  reg({
    name:'FLING!', prompt:'SLINGSHOT!', duration:4500,
    setup(g){
      g.state.origin = { x: 80, y: g.h - 100 };
      g.state.ch = C.randomBlockie(42);
      g.state.pos = { x: g.state.origin.x, y: g.state.origin.y };
      g.state.vel = { x: 0, y: 0 };
      g.state.dragging = false;
      g.state.fired = false;
      g.state.target = { x: g.w - 90, y: 130, r: 55 };
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        if (g.state.fired) return;
        g.state.dragging = true;
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.dragging || g.state.fired) return;
        const p = window.MicroEngine._canvasPos(e);
        g.state.pos.x = p.x; g.state.pos.y = p.y;
      });
      g.on(g.canvas, 'pointerup', ()=>{
        if (!g.state.dragging || g.state.fired) return;
        g.state.dragging = false;
        g.state.fired = true;
        const dx = g.state.origin.x - g.state.pos.x;
        const dy = g.state.origin.y - g.state.pos.y;
        g.state.vel.x = dx * 0.22;
        g.state.vel.y = dy * 0.22;
      });
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1b0928'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DRAG BACK!', w/2, 40, 18, '#ffd400');
      // ground
      ctx.fillStyle = '#552057'; ctx.fillRect(0, h-60, w, 60);

      // target
      const t = g.state.target;
      ctx.fillStyle = '#2eff9a'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r*0.55, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ff3344'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r*0.22, 0, Math.PI*2); ctx.fill();

      // sling Y
      if (g.state.fired){
        g.state.vel.y += 0.3*(dt/16);
        g.state.pos.x += g.state.vel.x*(dt/16);
        g.state.pos.y += g.state.vel.y*(dt/16);
      }
      // band
      if (!g.state.fired){
        ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(g.state.origin.x - 20, g.state.origin.y);
        ctx.lineTo(g.state.pos.x, g.state.pos.y);
        ctx.lineTo(g.state.origin.x + 20, g.state.origin.y);
        ctx.stroke();
      }
      // post
      ctx.fillStyle = '#222';
      ctx.fillRect(g.state.origin.x - 6, g.state.origin.y, 12, 40);
      // projectile
      ctx.drawImage(g.state.ch.baked, g.state.pos.x-21, g.state.pos.y-21, 42, 42);
      // check hit
      if (g.state.fired && Math.hypot(g.state.pos.x - t.x, g.state.pos.y - t.y) < t.r){
        g.win();
      }
      if (g.state.pos.y > h+30){ g.lose(); }
    }
  });

  // 5. DROP at right time
  reg({
    name:'DROP!', prompt:'DROP ON CART!', duration:4500,
    setup(g){
      g.state.dropped = false;
      g.state.objX = g.w/2;
      g.state.objY = 80;
      g.state.cartX = -80;
      g.state.cartV = 3.2 + Math.random()*1.2;
      g.state.ch = C.randomEmoji();
      const drop = ()=>{ if (!g.state.dropped) g.state.dropped = true; };
      g.onKey(' ', drop);
      g.onClick(drop);
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#003'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DROP ON CART', w/2, 50, 16, '#00ffe0');
      g.state.cartX += g.state.cartV * (dt/16);
      if (g.state.cartX > w + 40){ g.state.cartX = -80; }

      // top bar with object
      ctx.fillStyle = '#552'; ctx.fillRect(0, 70, w, 6);
      // object
      if (g.state.dropped){
        g.state.objY += 10*(dt/16);
      }
      C.drawCharacter(ctx, g.state.ch, g.state.objX, g.state.objY, 50);

      // cart
      ctx.fillStyle = '#ff3344'; ctx.strokeStyle='#fff'; ctx.lineWidth=3;
      ctx.fillRect(g.state.cartX - 40, h - 100, 80, 40);
      ctx.strokeRect(g.state.cartX - 40, h - 100, 80, 40);
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(g.state.cartX-20, h-60, 9, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(g.state.cartX+20, h-60, 9, 0, Math.PI*2); ctx.fill();

      // land check
      if (g.state.dropped && g.state.objY > h - 120 && g.state.objY < h - 80){
        if (Math.abs(g.state.objX - g.state.cartX) < 42) g.win();
        else g.lose();
      }
      if (g.state.objY > h) g.lose();
    }
  });

  // 6. SWING pendulum release
  reg({
    name:'SWING!', prompt:'RELEASE AT TOP', duration:5000,
    setup(g){
      g.state.anchor = { x: g.w/2, y: 80 };
      g.state.len = 200;
      g.state.angle = Math.PI*0.4;
      g.state.vel = 0;
      g.state.free = false;
      g.state.pos = { x: 0, y: 0 };
      g.state.released = false;
      g.state.target = { x: g.w - 70, y: g.h - 90, r: 40 };
      const rel = ()=>{
        if (g.state.released) return;
        g.state.released = true;
        g.state.free = true;
        const a = g.state.angle;
        const vTangential = g.state.vel * g.state.len;
        g.state.pos.x = g.state.anchor.x + Math.sin(a)*g.state.len;
        g.state.pos.y = g.state.anchor.y + Math.cos(a)*g.state.len;
        g.state.velo = {
          x: Math.cos(a) * vTangential * 0.8,
          y: -Math.sin(a) * vTangential * 0.8
        };
      };
      g.onKey(' ', rel); g.onClick(rel);
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#180a2a'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'RELEASE ON TARGET!', w/2, 40, 14, '#ffd400');
      // target
      const t = g.state.target;
      ctx.fillStyle = '#2eff9a'; ctx.strokeStyle='#fff'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      // pendulum physics
      if (!g.state.free){
        g.state.vel += (-Math.sin(g.state.angle) * 0.004) * dt;
        g.state.vel *= 0.999;
        g.state.angle += g.state.vel * dt;
        const x = g.state.anchor.x + Math.sin(g.state.angle) * g.state.len;
        const y = g.state.anchor.y + Math.cos(g.state.angle) * g.state.len;
        g.state.pos.x = x; g.state.pos.y = y;
        // string
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(g.state.anchor.x, g.state.anchor.y); ctx.lineTo(x, y); ctx.stroke();
      } else {
        g.state.velo.y += 0.35*(dt/16);
        g.state.pos.x += g.state.velo.x*(dt/16);
        g.state.pos.y += g.state.velo.y*(dt/16);
        if (Math.hypot(g.state.pos.x - t.x, g.state.pos.y - t.y) < t.r + 14){ g.win(); }
        if (g.state.pos.y > h+30 || g.state.pos.x > w+30) g.lose();
      }
      // ball
      ctx.fillStyle = '#ffd400'; ctx.strokeStyle='#000'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(g.state.pos.x, g.state.pos.y, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    }
  });

  // 7. ROLL tilt
  reg({
    name:'ROLL!', prompt:'ROLL TO GOAL', duration:4500,
    setup(g){
      g.state.ballX = 60;
      g.state.ballY = g.h/2;
      g.state.vx = 0;
      g.state.tilt = 0;
      const keys = {};
      g.state._keys = keys;
      g.on(window, 'keydown', (e)=> keys[(e.key||'').toLowerCase()] = true);
      g.on(window, 'keyup', (e)=> keys[(e.key||'').toLowerCase()] = false);
      g.state.goal = { x: g.w - 60, y: g.h/2, r: 40 };
      g.state.holes = [
        { x: g.w*0.35, y: g.h/2 + 20, r: 24 },
        { x: g.w*0.60, y: g.h/2 - 30, r: 24 },
      ];
      g.state.ended = false;
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#000820'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TILT WITH ← →', w/2, 40, 14, '#00ffe0');
      const k = g.state._keys;
      if (k['arrowleft']||k['a']) g.state.tilt = Math.max(-0.3, g.state.tilt - 0.004*dt);
      else if (k['arrowright']||k['d']) g.state.tilt = Math.min(0.3, g.state.tilt + 0.004*dt);
      else g.state.tilt *= 0.95;

      g.state.vx += g.state.tilt * 0.35 * (dt/16);
      g.state.vx *= 0.98;
      g.state.ballX += g.state.vx * (dt/16);
      g.state.ballY = g.h/2 + Math.sin(g.state.tilt) * 20;

      // table
      ctx.save(); ctx.translate(w/2, g.h/2); ctx.rotate(g.state.tilt*0.3);
      ctx.fillStyle = '#220450'; ctx.fillRect(-w/2+30, -40, w-60, 80);
      ctx.restore();
      // holes
      for (const hole of g.state.holes){
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI*2); ctx.fill();
      }
      // goal
      ctx.fillStyle = 'rgba(46,255,154,.35)'; ctx.strokeStyle = '#2eff9a'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(g.state.goal.x, g.state.goal.y, g.state.goal.r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      // ball
      ctx.fillStyle = '#ffd400'; ctx.strokeStyle='#000'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(g.state.ballX, g.state.ballY, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();

      if (g.state.ended) return;
      // check holes
      for (const hole of g.state.holes){
        if (Math.hypot(g.state.ballX - hole.x, g.state.ballY - hole.y) < hole.r){ g.state.ended=true; g.lose(); return; }
      }
      if (Math.hypot(g.state.ballX - g.state.goal.x, g.state.ballY - g.state.goal.y) < g.state.goal.r){ g.state.ended=true; g.win(); return; }
      if (g.state.ballX < 0 || g.state.ballX > w){ g.state.ended=true; g.lose(); }
    }
  });

  // 8. DICE shake to roll
  reg({
    name:'ROLL 6', prompt:'GET A 6!', duration:3800,
    setup(g){
      g.state.face = 1;
      g.state.spin = 0;
      g.state.shakes = 0;
      g.state.lastX = null;
      g.state.stopped = false;
      g.state.target = 6;
      g.onMove((p)=>{
        if (g.state.stopped) return;
        if (g.state.lastX !== null){
          const d = Math.abs(p.x - g.state.lastX);
          g.state.shakes += d;
          if (g.state.shakes > 300) g.state.spin += d * 0.02;
        }
        g.state.lastX = p.x;
      });
      g.onKey(' ', ()=>{ if (g.state.shakes > 400) g.state.stopped = true; });
      g.onClick(()=>{ if (g.state.shakes > 400) g.state.stopped = true; });
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1b1b0a'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'SHAKE THEN TAP', w/2, 40, 14, '#ffd400');
      if (!g.state.stopped){
        g.state.face = 1 + Math.floor(Math.random()*6);
        if (g.state.shakes < 400) drawBigText(ctx, 'SHAKE MORE', w/2, h-60, 14, '#ff3344');
        else drawBigText(ctx, 'TAP TO STOP!', w/2, h-60, 18, '#2eff9a');
      } else {
        if (g.state.face === g.state.target) g.win(); else g.lose();
      }
      // draw die
      const dx = w/2 - 75, dy = h/2 - 75;
      ctx.save();
      ctx.translate(w/2, h/2); ctx.rotate(g.state.spin); ctx.translate(-w/2, -h/2);
      ctx.fillStyle = '#fff'; ctx.fillRect(dx, dy, 150, 150);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.strokeRect(dx, dy, 150, 150);
      ctx.fillStyle = '#000';
      const pips = {
        1: [[75,75]],
        2: [[35,35],[115,115]],
        3: [[35,35],[75,75],[115,115]],
        4: [[35,35],[115,35],[35,115],[115,115]],
        5: [[35,35],[115,35],[75,75],[35,115],[115,115]],
        6: [[35,35],[115,35],[35,75],[115,75],[35,115],[115,115]]
      };
      for (const [px, py] of pips[g.state.face]){
        ctx.beginPath(); ctx.arc(dx+px, dy+py, 10, 0, Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }
  });

  // 9. DOMINO - tap first to chain
  reg({
    name:'DOMINO', prompt:'TIP FIRST!', duration:4500,
    setup(g){
      const N = 8;
      const arr = [];
      for (let i=0;i<N;i++){
        arr.push({
          x: 70 + i*((g.w - 140)/(N-1)),
          y: g.h/2,
          angle: 0,
          falling: false
        });
      }
      g.state.dominos = arr;
      g.state.firstTipped = false;
      g.onClick((p)=>{
        const d = arr[0];
        if (!g.state.firstTipped && Math.abs(p.x - d.x) < 30 && Math.abs(p.y - d.y) < 60){
          d.falling = true;
          g.state.firstTipped = true;
        }
      });
    },
    onTimeout(g){
      const allDown = g.state.dominos.every(d => d.angle >= Math.PI/2 - 0.1);
      if (allDown) g.win(); else g.lose();
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#140418'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TIP FIRST DOMINO!', w/2, 40, 14, '#ffd400');
      ctx.fillStyle = '#4a0030'; ctx.fillRect(0, h/2 + 45, w, 10);

      for (let i=0;i<g.state.dominos.length;i++){
        const d = g.state.dominos[i];
        if (d.falling){
          d.angle += 0.004*dt;
          if (d.angle > Math.PI/2 - 0.15){
            d.angle = Math.PI/2 - 0.1;
            if (i+1 < g.state.dominos.length && !g.state.dominos[i+1].falling){
              g.state.dominos[i+1].falling = true;
            }
            if (g.state.dominos.every(dd => dd.angle >= Math.PI/2 - 0.15)){
              g.win();
            }
          }
        }
        ctx.save();
        ctx.translate(d.x, d.y + 45);
        ctx.rotate(d.angle);
        ctx.fillStyle = i===0 ? '#ffd400' : '#00ffe0';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
        ctx.fillRect(-10, -90, 20, 90);
        ctx.strokeRect(-10, -90, 20, 90);
        ctx.restore();
      }
    }
  });

  // 10. PUSH mash to push
  reg({
    name:'PUSH!', prompt:'PUSH BOX!', duration:4200,
    setup(g){
      g.state.x = 80;
      g.state.target = g.w - 90;
      g.state.energy = 0;
      g.state.ch = C.randomBlockie(50);
      const push = (e)=>{
        if (e && e.repeat) return;
        g.state.x += 14;
        g.state.energy = performance.now();
        SFX.click();
        if (g.state.x >= g.state.target) g.win();
      };
      g.onKey(' ', push);
      g.onClick(push);
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#2e1b00'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'MASH TO PUSH!', w/2, 40, 16, '#ffd400');
      ctx.fillStyle = '#7b4500'; ctx.fillRect(0, h-90, w, 90);
      // goal line
      ctx.strokeStyle = '#2eff9a'; ctx.lineWidth = 4; ctx.setLineDash([6,6]);
      ctx.beginPath(); ctx.moveTo(g.state.target, 0); ctx.lineTo(g.state.target, h); ctx.stroke();
      ctx.setLineDash([]);
      // box
      const t = performance.now();
      const shake = Math.max(0, 1 - (t - g.state.energy)/150) * 4;
      ctx.fillStyle = '#ffd400'; ctx.strokeStyle='#000'; ctx.lineWidth=4;
      const bx = g.state.x + (Math.random()-.5)*shake;
      ctx.fillRect(bx, h-160, 60, 60);
      ctx.strokeRect(bx, h-160, 60, 60);
      drawBigText(ctx, '?', bx+30, h-130, 26, '#000');
      // character pushing
      ctx.drawImage(g.state.ch.baked, g.state.x - 50, h - 150, 45, 45);
    }
  });

})();
