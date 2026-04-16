// More click + draw microgames.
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

  // 1. WHACK-A-MOLE
  reg({
    name:'WHACK!', prompt:'WHACK MOLES!', duration:4500,
    setup(g){
      const holes = [];
      const cols=3, rows=3;
      const padX = 90, padY = 150;
      const gridW = g.w - padX*2;
      const gridH = g.h - padY*2;
      for (let r=0;r<rows;r++){
        for (let c=0;c<cols;c++){
          holes.push({
            x: padX + c*(gridW/(cols-1||1)),
            y: padY + r*(gridH/(rows-1||1)),
            pop: false,
            popUntil: 0
          });
        }
      }
      g.state.holes = holes;
      g.state.whacked = 0;
      g.state.target = 3;
      g.state.nextPop = performance.now() + 200;
      g.onClick((p)=>{
        for (const h of holes){
          if (h.pop && Math.abs(p.x-h.x) < 40 && Math.abs(p.y-h.y) < 40){
            h.pop = false;
            g.state.whacked++;
            SFX.click();
            if (g.state.whacked >= g.state.target){ g.win(); return; }
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#3a1a00'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, `WHACK ${g.state.whacked}/${g.state.target}`, w/2, 70, 18, '#ffd400');
      const t = performance.now();
      if (t > g.state.nextPop){
        const off = g.state.holes.filter(h => !h.pop);
        if (off.length){
          const pick = off[Math.floor(Math.random()*off.length)];
          pick.pop = true; pick.popUntil = t + 900;
          g.state.nextPop = t + 450 + Math.random()*350;
        }
      }
      for (const hole of g.state.holes){
        // hole
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(hole.x, hole.y+20, 42, 14, 0, 0, Math.PI*2); ctx.fill();
        // mole
        if (hole.pop){
          if (t > hole.popUntil) hole.pop = false;
          C.drawEmoji(ctx, '🐹', hole.x, hole.y - 5, 52);
        }
      }
    }
  });

  // 2. ZAP - click bolts rapidly
  reg({
    name:'ZAP!', prompt:'ZAP ALL!', duration:4000,
    setup(g){
      const bolts = [];
      for (let i=0;i<6;i++){
        bolts.push({
          x: 60 + Math.random()*(g.w-120),
          y: 120 + Math.random()*(g.h-240),
          alive: true
        });
      }
      g.state.bolts = bolts;
      g.onClick((p)=>{
        for (const b of bolts){
          if (b.alive && Math.hypot(p.x-b.x, p.y-b.y) < 36){
            b.alive = false;
            SFX.bump();
            break;
          }
        }
        if (bolts.every(b => !b.alive)) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0040'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'ZAP ALL!', w/2, 40, 22, '#ffd400');
      for (const b of g.state.bolts){
        if (!b.alive) continue;
        C.drawEmoji(ctx, '⚡', b.x, b.y, 56);
      }
    }
  });

  // 3. SHIELD - click to block arrows near you
  reg({
    name:'BLOCK!', prompt:'BLOCK ARROW', duration:4000,
    setup(g){
      g.state.arrow = { x: -40, y: g.h/2, vx: 4.8 + Math.random()*2 };
      g.state.shieldX = g.w/2;
      g.state.shieldR = 45;
      g.state.blocked = false;
      g.onMove((p)=>{
        g.state.shieldX = p.x;
      });
      g.onClick(()=>{
        const dist = Math.abs(g.state.arrow.x - g.state.shieldX);
        if (dist < g.state.shieldR && g.state.arrow.x > g.w*0.55 && g.state.arrow.x < g.w*0.9){
          g.state.blocked = true;
          g.win();
        } else {
          g.lose();
        }
      });
    },
    tick(g, dt){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#150020'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CLICK TO BLOCK!', w/2, 40, 16, '#ffd400');
      if (!g.state.blocked){
        g.state.arrow.x += g.state.arrow.vx * (dt/16);
        if (g.state.arrow.x > w+40){ g.lose(); }
      }
      // target zone
      ctx.fillStyle = 'rgba(46,255,154,.2)';
      ctx.fillRect(w*0.55, g.h/2 - 60, w*0.35, 120);
      drawBigText(ctx, 'BLOCK ZONE', w*0.72, g.h/2 + 70, 10, '#2eff9a');
      // arrow
      ctx.fillStyle = '#ff3344'; ctx.strokeStyle='#fff'; ctx.lineWidth=2;
      const a = g.state.arrow;
      ctx.beginPath(); ctx.moveTo(a.x+24, a.y);
      ctx.lineTo(a.x-24, a.y-14); ctx.lineTo(a.x-14, a.y); ctx.lineTo(a.x-24, a.y+14); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // shield cursor
      ctx.fillStyle = 'rgba(0,255,224,.5)'; ctx.strokeStyle='#00ffe0'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(g.state.shieldX, g.h/2, g.state.shieldR, 0, Math.PI*2);
      ctx.fill(); ctx.stroke();
    }
  });

  // 4. HOT / COLD - tap to probe, win by tapping on the hidden spot
  reg({
    name:'HOT/COLD', prompt:'FIND IT!', duration:6000,
    setup(g){
      g.state.hidden = { x: 80 + Math.random()*(g.w-160), y: 150 + Math.random()*(g.h-300) };
      g.state.probes = [];
      g.onClick(p => {
        const d = Math.hypot(p.x - g.state.hidden.x, p.y - g.state.hidden.y);
        if (d < 50){ g.win(); return; }
        const maxD = Math.hypot(g.w, g.h);
        const heat = 1 - Math.min(1, d / (maxD*0.55));
        g.state.probes.push({ x: p.x, y: p.y, heat, t: performance.now() });
        SFX.click();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      const last = g.state.probes.length ? g.state.probes[g.state.probes.length-1] : null;
      const heat = last ? last.heat : 0;
      const r = Math.floor(20 + heat*180);
      const b = Math.floor(60 - heat*60);
      ctx.fillStyle = `rgb(${r}, 20, ${b})`;
      ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TAP TO FIND IT!', w/2, 50, 16, '#fff');
      const label = !last ? 'TAP!' :
        heat > 0.8 ? 'BURNING!!' : heat > 0.55 ? 'HOT!' :
        heat > 0.3 ? 'warm' : heat > 0.15 ? 'cool' : 'COLD';
      drawBigText(ctx, label, w/2, h/2, 30, '#fff');
      const now = performance.now();
      for (const pr of g.state.probes){
        const age = (now - pr.t)/1500;
        if (age > 1) continue;
        const alpha = 1 - age;
        const col = pr.heat > 0.55 ? '255,80,80' : pr.heat > 0.3 ? '255,200,80' : '100,180,255';
        ctx.fillStyle = `rgba(${col},${alpha*0.6})`;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, 20, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, 20, 0, Math.PI*2); ctx.stroke();
      }
    }
  });

  // 5. FLASH - click thing that flashes
  reg({
    name:'FLASH!', prompt:'CLICK FLASH!', duration:4200,
    setup(g){
      const items = [];
      for (let i=0;i<6;i++){
        items.push({
          x: 60 + Math.random()*(g.w-120),
          y: 130 + Math.random()*(g.h-240),
          ch: C.randomEmoji(),
        });
      }
      g.state.items = items;
      g.state.flashIdx = -1;
      g.state.nextFlash = performance.now() + 500;
      g.state.flashUntil = 0;
      g.state.target = items[Math.floor(Math.random()*items.length)];
      g.onClick((p)=>{
        for (const it of items){
          if (Math.abs(p.x-it.x) < 30 && Math.abs(p.y-it.y) < 30){
            if (it === g.state.target) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#040035'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CLICK THE FLASHER', w/2, 50, 14, '#00ffe0');
      const t = performance.now();
      // randomly flash the target sometimes
      if (t > g.state.nextFlash){
        g.state.flashUntil = t + 180;
        g.state.nextFlash = t + 450 + Math.random()*300;
      }
      for (const it of g.state.items){
        const flashing = (it === g.state.target) && t < g.state.flashUntil;
        if (flashing){
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(it.x, it.y, 42, 0, Math.PI*2); ctx.fill();
        }
        C.drawCharacter(ctx, it.ch, it.x, it.y, 50);
      }
    }
  });

  // 6. TRACE path (drag without leaving)
  reg({
    name:'TRACE', prompt:'FOLLOW LINE', duration:5500,
    setup(g){
      const points = [];
      const N = 20;
      const startX = 70, startY = 100;
      const endX = g.w - 70, endY = g.h - 100;
      for (let i=0;i<N;i++){
        const t = i/(N-1);
        const baseX = startX + (endX-startX)*t;
        const baseY = startY + (endY-startY)*t + Math.sin(t*Math.PI*2)*50;
        points.push({ x: baseX, y: baseY });
      }
      g.state.points = points;
      g.state.idx = 0;
      g.state.dragging = false;
      g.state.path = [];
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        const p = window.MicroEngine._canvasPos(e);
        if (Math.hypot(p.x - points[0].x, p.y - points[0].y) < 30){
          g.state.dragging = true;
          g.state.path = [p];
        }
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.dragging) return;
        const p = window.MicroEngine._canvasPos(e);
        g.state.path.push(p);
        // if far from path, lose
        let closest = Infinity;
        for (const pt of points){
          const d = Math.hypot(p.x-pt.x, p.y-pt.y);
          if (d < closest) closest = d;
        }
        if (closest > 40){ g.lose(); return; }
        // update progress
        while (g.state.idx < points.length-1 && Math.hypot(p.x-points[g.state.idx+1].x, p.y-points[g.state.idx+1].y) < 35){
          g.state.idx++;
        }
        if (g.state.idx >= points.length-1 && Math.hypot(p.x - points[points.length-1].x, p.y - points[points.length-1].y) < 30){
          g.win();
        }
      });
      g.on(g.canvas, 'pointerup', ()=>{ g.state.dragging = false; });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0028'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DRAG ALONG LINE', w/2, 40, 14, '#00ffe0');
      // path
      ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i=0;i<g.state.points.length;i++){
        const p = g.state.points[i];
        if (i===0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      // start / end
      const a = g.state.points[0], b = g.state.points[g.state.points.length-1];
      ctx.fillStyle = '#2eff9a'; ctx.beginPath(); ctx.arc(a.x, a.y, 22, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ff4081'; ctx.beginPath(); ctx.arc(b.x, b.y, 22, 0, Math.PI*2); ctx.fill();
      drawBigText(ctx, 'GO', a.x, a.y, 12, '#000');
      drawBigText(ctx, 'END', b.x, b.y, 12, '#000');
      // user path
      if (g.state.path.length > 1){
        ctx.strokeStyle = '#00ffe0'; ctx.lineWidth = 5; ctx.beginPath();
        ctx.moveTo(g.state.path[0].x, g.state.path[0].y);
        for (let i=1;i<g.state.path.length;i++) ctx.lineTo(g.state.path[i].x, g.state.path[i].y);
        ctx.stroke();
      }
    }
  });

  // 7. SLICE - cut across item
  reg({
    name:'SLICE!', prompt:'SLICE IT!', duration:4000,
    setup(g){
      const items = [];
      const N = 3;
      for (let i=0;i<N;i++){
        items.push({
          x: 100 + i*((g.w-200)/(N-1)),
          y: g.h/2,
          sliced: false,
          emoji: C.pick(['🍉','🍊','🍎','🥥','🍋'])
        });
      }
      g.state.items = items;
      g.state.drag = null;
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        const p = window.MicroEngine._canvasPos(e);
        g.state.drag = { from: p, path: [p] };
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.drag) return;
        const p = window.MicroEngine._canvasPos(e);
        g.state.drag.path.push(p);
        // check if slice goes through item
        for (const it of items){
          if (it.sliced) continue;
          // slice if path has points on both left and right of item
          let left = false, right = false;
          for (const pt of g.state.drag.path){
            if (Math.abs(pt.y - it.y) < 40){
              if (pt.x < it.x - 30) left = true;
              if (pt.x > it.x + 30) right = true;
            }
          }
          if (left && right){ it.sliced = true; SFX.click(); }
        }
        if (items.every(it => it.sliced)) g.win();
      });
      g.on(g.canvas, 'pointerup', ()=>{ g.state.drag = null; });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#081a05'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'SWIPE TO SLICE', w/2, 50, 16, '#ffd400');
      for (const it of g.state.items){
        if (it.sliced){
          C.drawEmoji(ctx, it.emoji, it.x - 20, it.y - 10, 50);
          C.drawEmoji(ctx, it.emoji, it.x + 20, it.y + 10, 50);
        } else {
          C.drawEmoji(ctx, it.emoji, it.x, it.y, 70);
        }
      }
      // draw swipe
      if (g.state.drag && g.state.drag.path.length > 1){
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
        ctx.beginPath();
        const pth = g.state.drag.path;
        ctx.moveTo(pth[0].x, pth[0].y);
        for (let i=1;i<pth.length;i++) ctx.lineTo(pth[i].x, pth[i].y);
        ctx.stroke();
      }
    }
  });

  // 8. SEEK - hidden thing pops briefly, click where it was
  reg({
    name:'SEEK', prompt:'SAW THAT?', duration:4200,
    setup(g){
      g.state.popX = 60 + Math.random()*(g.w-120);
      g.state.popY = 130 + Math.random()*(g.h-260);
      g.state.popUntil = performance.now() + 600;
      g.onClick((p)=>{
        if (performance.now() < g.state.popUntil) return;
        if (Math.hypot(p.x - g.state.popX, p.y - g.state.popY) < 45) g.win();
        else g.lose();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#040020'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CLICK WHERE IT WAS', w/2, 50, 14, '#00ffe0');
      if (performance.now() < g.state.popUntil){
        C.drawEmoji(ctx, '👀', g.state.popX, g.state.popY, 70);
      }
    }
  });

  // 9. SORT - drag to correct box (simple: 2 colors)
  reg({
    name:'SORT!', prompt:'SORT COLORS', duration:5500,
    setup(g){
      const items = [];
      const N = 3;
      const colors = [
        { css:'#ff3344', name:'RED' },
        { css:'#2eff9a', name:'GREEN' },
      ];
      for (let i=0;i<N;i++){
        items.push({
          x: 60 + i*((g.w-120)/(N-1)),
          y: g.h/2 - 40,
          color: C.pick(colors),
          sorted: false
        });
      }
      g.state.items = items;
      g.state.bins = [
        { x: g.w*0.25, y: g.h - 90, color: colors[0], w:160, h:80 },
        { x: g.w*0.75, y: g.h - 90, color: colors[1], w:160, h:80 },
      ];
      g.state.dragging = null;
      g.state.sorted = 0;
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        const p = window.MicroEngine._canvasPos(e);
        for (const it of items){
          if (!it.sorted && Math.hypot(p.x - it.x, p.y - it.y) < 32){
            g.state.dragging = it; break;
          }
        }
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.dragging) return;
        const p = window.MicroEngine._canvasPos(e);
        g.state.dragging.x = p.x; g.state.dragging.y = p.y;
      });
      g.on(g.canvas, 'pointerup', ()=>{
        if (!g.state.dragging) return;
        const it = g.state.dragging;
        for (const bin of g.state.bins){
          if (Math.abs(it.x - bin.x) < bin.w/2 && Math.abs(it.y - bin.y) < bin.h/2){
            if (bin.color.name === it.color.name){
              it.sorted = true; g.state.sorted++;
              if (g.state.sorted >= items.length) g.win();
            } else {
              g.lose(); return;
            }
          }
        }
        g.state.dragging = null;
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#050015'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DRAG TO MATCH!', w/2, 50, 16, '#ffd400');
      for (const bin of g.state.bins){
        ctx.fillStyle = bin.color.css + '55';
        ctx.strokeStyle = bin.color.css; ctx.lineWidth = 4;
        ctx.fillRect(bin.x - bin.w/2, bin.y - bin.h/2, bin.w, bin.h);
        ctx.strokeRect(bin.x - bin.w/2, bin.y - bin.h/2, bin.w, bin.h);
        drawBigText(ctx, bin.color.name, bin.x, bin.y, 16, '#fff');
      }
      for (const it of g.state.items){
        if (it.sorted) continue;
        ctx.fillStyle = it.color.css;
        ctx.strokeStyle = '#000'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.arc(it.x, it.y, 32, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      }
    }
  });

  // 10. CURSOR MAZE - click start then drag to end without touching walls
  reg({
    name:'MAZE', prompt:'DRAG TO END', duration:5500,
    setup(g){
      g.state.walls = [
        { x: 80, y: 150, w: g.w-160, h: 20 },
        { x: 80, y: g.h-150, w: g.w-160, h: 20 },
        { x: g.w/2 - 50, y: 250, w: 20, h: g.h-400 },
      ];
      g.state.start = { x: 140, y: g.h/2, r: 30 };
      g.state.end = { x: g.w - 140, y: g.h/2, r: 30 };
      g.state.path = [];
      g.state.dragging = false;
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        const p = window.MicroEngine._canvasPos(e);
        if (Math.hypot(p.x - g.state.start.x, p.y - g.state.start.y) < g.state.start.r){
          g.state.dragging = true; g.state.path = [p];
        }
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.dragging) return;
        const p = window.MicroEngine._canvasPos(e);
        g.state.path.push(p);
        // hit walls?
        for (const wall of g.state.walls){
          if (p.x > wall.x && p.x < wall.x + wall.w && p.y > wall.y && p.y < wall.y + wall.h){
            g.lose(); return;
          }
        }
        // hit edges?
        if (p.x < 40 || p.x > g.w - 40 || p.y < 100 || p.y > g.h - 60){
          g.lose(); return;
        }
        if (Math.hypot(p.x - g.state.end.x, p.y - g.state.end.y) < g.state.end.r){
          g.win();
        }
      });
      g.on(g.canvas, 'pointerup', ()=>{ g.state.dragging = false; });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#000a20'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DRAG TO END', w/2, 50, 16, '#00ffe0');
      // walls
      for (const wall of g.state.walls){
        ctx.fillStyle = '#ff3344'; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      }
      // border hint
      ctx.strokeStyle = '#222'; ctx.lineWidth=2;
      ctx.strokeRect(40, 100, g.w - 80, g.h - 160);
      // start/end
      ctx.fillStyle = '#2eff9a'; ctx.beginPath(); ctx.arc(g.state.start.x, g.state.start.y, g.state.start.r, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.arc(g.state.end.x, g.state.end.y, g.state.end.r, 0, Math.PI*2); ctx.fill();
      drawBigText(ctx, 'GO', g.state.start.x, g.state.start.y, 14, '#000');
      drawBigText(ctx, 'END', g.state.end.x, g.state.end.y, 12, '#000');
      // path
      if (g.state.path.length > 1){
        ctx.strokeStyle = '#00ffe0'; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(g.state.path[0].x, g.state.path[0].y);
        for (let i=1;i<g.state.path.length;i++) ctx.lineTo(g.state.path[i].x, g.state.path[i].y);
        ctx.stroke();
      }
    }
  });

})();
