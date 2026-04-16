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

  // BOUNCE - keep ball in the air with the paddle
  reg({
    name:'BOUNCE!', prompt:'KEEP IT UP!', duration:5000,
    setup(g){
      const dir = Math.random() < 0.5 ? -1 : 1;
      g.state.ball = { x: g.w/2, y: 120, vx: dir * (2 + Math.random()*2), vy: 2 };
      g.state.paddleX = g.w/2;
      g.state.bounces = 0;
      g.state.ended = false;
      g.on(g.canvas, 'pointermove', (e)=>{
        const p = window.MicroEngine._canvasPos(e);
        g.state.paddleX = Math.max(60, Math.min(g.w-60, p.x));
      });
    },
    onTimeout(g){ if (!g.state.ended) g.win(); },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#090218'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'KEEP IT UP!', w/2, 40, 18, '#00ffe0');
      const b = g.state.ball;
      const py = h - 80;
      if (!g.state.ended){
        b.vy += 0.22*(dt/16);
        b.x += b.vx*(dt/16); b.y += b.vy*(dt/16);
        if (b.x < 12){ b.x=12; b.vx *= -1; }
        if (b.x > w-12){ b.x = w-12; b.vx *= -1; }
        if (b.y < 12) { b.y = 12; b.vy *= -1; }
        // paddle collision
        if (b.y+12 > py && b.y+12 < py+14 && Math.abs(b.x - g.state.paddleX) < 60 && b.vy > 0){
          b.vy = -(7 + Math.random()*2);
          b.vx += (b.x - g.state.paddleX) * 0.08;
          b.vx = Math.max(-8, Math.min(8, b.vx));
          g.state.bounces++;
          SFX.bump();
        }
        if (b.y > h){ g.state.ended = true; g.lose(); }
      }
      // paddle
      ctx.fillStyle = '#ffd400'; ctx.fillRect(g.state.paddleX - 60, py, 120, 14);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(g.state.paddleX - 60, py, 120, 14);
      // ball
      ctx.fillStyle = '#ff4081'; ctx.strokeStyle='#fff'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(b.x, b.y, 12, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      drawBigText(ctx, `${g.state.bounces}`, w/2, h-30, 20, '#2eff9a');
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

  // DOMINO - tap first to chain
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
