// Click / mouse microgames.
(function(){
  const reg = window.MicroEngine.register;
  const C = window.Characters;

  function dist(ax, ay, bx, by){ const dx=ax-bx, dy=ay-by; return Math.sqrt(dx*dx+dy*dy); }

  function drawBigText(ctx, text, x, y, size, color){
    ctx.save();
    ctx.font = `bold ${size}px 'Press Start 2P', monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = '#000';
    ctx.fillStyle = color || '#ffd400';
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // 1. CLICK!
  reg({
    name:'CLICK!', prompt:'CLICK!', duration:2200,
    setup(g){
      const ch = C.randomBlockie(120);
      g.state.x = g.w/2 + (Math.random()-0.5)*200;
      g.state.y = g.h/2 + (Math.random()-0.5)*180;
      g.state.ch = ch;
      g.state.r = 70;
      g.onClick((p)=>{
        if (dist(p.x,p.y,g.state.x,g.state.y) < g.state.r) g.win();
        else g.lose();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#10062a';
      ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TAP IT', w/2, 50, 18, '#00ffe0');
      ctx.drawImage(g.state.ch.baked, g.state.x-60, g.state.y-60, 120, 120);
    }
  });

  // 2. CLICK 5x
  reg({
    name:'CLICK x5', prompt:'CLICK x5', duration:3500,
    setup(g){
      g.state.hits = 0;
      g.state.target = 5;
      g.state.x = g.w/2; g.state.y = g.h/2;
      g.state.r = 75;
      g.state.ch = C.randomBlockie(150);
      g.state.bouncT = 0;
      g.onClick((p)=>{
        if (dist(p.x,p.y,g.state.x,g.state.y) < g.state.r){
          g.state.hits++;
          g.state.bouncT = performance.now();
          g.state.x = 100 + Math.random()*(g.w-200);
          g.state.y = 140 + Math.random()*(g.h-260);
          SFX.click();
          if (g.state.hits >= g.state.target) g.win();
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0a28';
      ctx.fillRect(0,0,w,h);
      drawBigText(ctx, `${g.state.hits} / ${g.state.target}`, w/2, 50, 26, '#ffd400');
      const pulse = Math.max(0, 1 - (performance.now()-g.state.bouncT)/200);
      const sz = 150 + pulse*30;
      ctx.drawImage(g.state.ch.baked, g.state.x-sz/2, g.state.y-sz/2, sz, sz);
    }
  });

  // 3. DON'T CLICK
  reg({
    name:"DON'T TAP", prompt:"DON'T TAP!", duration:2500,
    setup(g){
      g.state.ch = C.randomBlockie(120);
      g.onClick(()=> g.lose());
      g.onAnyKey(()=> g.lose());
    },
    onTimeout(g){ g.win(); },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#12031e'; ctx.fillRect(0,0,w,h);
      ctx.drawImage(g.state.ch.baked, w/2-60, h/2-80, 120, 120);
      drawBigText(ctx, 'STAY STILL', w/2, h - 60, 22, '#ff4081');
    }
  });

  // 4. POP BALLOONS
  reg({
    name:'POP!', prompt:'POP ALL!', duration:4000,
    setup(g){
      const colors = ['#ff4081','#ffd400','#00ffe0','#2eff9a','#ff6a00','#b84dff'];
      g.state.balloons = [];
      const N = 5;
      for (let i=0;i<N;i++){
        g.state.balloons.push({
          x: 60 + Math.random()*(g.w-120),
          y: 120 + Math.random()*(g.h-220),
          vx:(Math.random()-0.5)*1.2,
          vy:(Math.random()-0.5)*1.2,
          r: 38,
          color: C.pick(colors),
          alive: true
        });
      }
      g.onClick((p)=>{
        for (const b of g.state.balloons){
          if (b.alive && dist(p.x,p.y,b.x,b.y) < b.r){
            b.alive = false;
            SFX.bump();
            break;
          }
        }
        if (g.state.balloons.every(b => !b.alive)) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0b0a29'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'POP ALL', w/2, 40, 18, '#00ffe0');
      for (const b of g.state.balloons){
        if (!b.alive) continue;
        b.x += b.vx; b.y += b.vy;
        if (b.x < b.r || b.x > w-b.r) b.vx *= -1;
        if (b.y < 80+b.r || b.y > h-60-b.r) b.vy *= -1;
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
        ctx.fill(); ctx.stroke();
        // highlight
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.beginPath(); ctx.arc(b.x-b.r*0.35, b.y-b.r*0.35, b.r*0.25, 0, Math.PI*2); ctx.fill();
      }
    }
  });

  // 5. ODD ONE OUT
  reg({
    name:'ODD ONE', prompt:'ODD ONE!', duration:3500,
    setup(g){
      const ch = C.randomBlockie(70);
      const odd = C.randomBlockie(70);
      const cols=3, rows=4;
      const padX = 60, padY = 100;
      const gridW = g.w - padX*2, gridH = g.h - padY*2;
      const items = [];
      const oddIdx = Math.floor(Math.random()*cols*rows);
      for (let r=0;r<rows;r++){
        for (let c=0;c<cols;c++){
          const i = r*cols+c;
          items.push({
            x: padX + c*(gridW/(cols-1||1)),
            y: padY + r*(gridH/(rows-1||1)),
            ch: i===oddIdx ? odd : ch,
            odd: i===oddIdx,
          });
        }
      }
      g.state.items = items;
      g.onClick((p)=>{
        for (const it of items){
          if (dist(p.x,p.y,it.x,it.y) < 38){
            if (it.odd) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0a22'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DIFFERENT?', w/2, 50, 18, '#00ffe0');
      for (const it of g.state.items){
        ctx.drawImage(it.ch.baked, it.x-35, it.y-35, 70, 70);
      }
    }
  });

  // 6. COLOR
  reg({
    name:'RED!', prompt:'CLICK RED', duration:3000,
    setup(g){
      const colors = [
        { name:'RED', css:'#ff3344' },
        { name:'BLUE', css:'#3b82ff' },
        { name:'GREEN', css:'#33dd66' },
        { name:'YELLOW', css:'#ffd400' },
      ];
      g.state.target = C.pick(colors);
      g.state.prompt = 'CLICK ' + g.state.target.name;
      const items = [];
      for (const col of colors){
        items.push({
          x: 100 + Math.random()*(g.w-200),
          y: 140 + Math.random()*(g.h-240),
          color: col,
          r: 50
        });
      }
      g.state.items = items;
      g.onClick((p)=>{
        for (const it of items){
          if (dist(p.x,p.y,it.x,it.y) < it.r){
            if (it.color.name === g.state.target.name) g.win();
            else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a031e'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, g.state.prompt, w/2, 60, 20, '#00ffe0');
      for (const it of g.state.items){
        ctx.fillStyle = it.color.css;
        ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI*2);
        ctx.fill(); ctx.stroke();
      }
    }
  });

  // 7. FIND CHARACTER
  reg({
    name:'FIND!', prompt:'FIND HIM!', duration:4500,
    setup(g){
      const target = C.randomBlockie(60);
      const decoy = C.randomBlockie(60);
      const items = [];
      const N = 12;
      const targetIdx = Math.floor(Math.random()*N);
      for (let i=0;i<N;i++){
        items.push({
          x: 50 + Math.random()*(g.w-100),
          y: 150 + Math.random()*(g.h-250),
          ch: i===targetIdx ? target : (Math.random()<0.5 ? decoy : C.randomBlockie(60)),
          isTarget: i===targetIdx,
        });
      }
      g.state.items = items;
      g.state.target = target;
      g.onClick((p)=>{
        for (const it of items){
          if (dist(p.x,p.y,it.x,it.y) < 30){
            if (it.isTarget) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0c0a1f'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'FIND THIS ONE:', w/2, 40, 14, '#00ffe0');
      ctx.drawImage(g.state.target.baked, w/2 - 30, 65, 60, 60);
      for (const it of g.state.items){
        ctx.drawImage(it.ch.baked, it.x-30, it.y-30, 60, 60);
      }
    }
  });

  // 8. BIG ONE
  reg({
    name:'BIG!', prompt:'CLICK BIG!', duration:2800,
    setup(g){
      const items = [];
      const N = 5;
      const bigIdx = Math.floor(Math.random()*N);
      for (let i=0;i<N;i++){
        items.push({
          x: 70 + (i+0.5)*((g.w-140)/N) - 35,
          y: g.h/2,
          ch: C.randomEmoji(),
          size: i===bigIdx ? 100 : 40 + Math.random()*20,
          isBig: i===bigIdx
        });
      }
      g.state.items = items;
      g.onClick((p)=>{
        for (const it of items){
          const r = it.size/2;
          if (Math.abs(p.x-it.x) < r && Math.abs(p.y-it.y) < r){
            if (it.isBig) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1a0033'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'BIGGEST!', w/2, 50, 22, '#ffd400');
      for (const it of g.state.items){
        C.drawCharacter(ctx, it.ch, it.x, it.y, it.size);
      }
    }
  });

  // 9. COUNT
  reg({
    name:'COUNT', prompt:'HOW MANY?', duration:4200,
    setup(g){
      const N = 3 + Math.floor(Math.random()*5);
      const ch = C.randomBlockie(50);
      const dots = [];
      for (let i=0;i<N;i++){
        dots.push({
          x: 50 + Math.random()*(g.w-100),
          y: 140 + Math.random()*(g.h-280)
        });
      }
      g.state.dots = dots;
      g.state.ch = ch;
      const answer = N;
      g.state.answer = answer;
      // choices: answer plus 3 decoys
      const choices = [answer];
      while (choices.length < 4){
        const c = Math.max(1, answer + (Math.floor(Math.random()*5)-2));
        if (!choices.includes(c)) choices.push(c);
      }
      choices.sort(()=> Math.random()-0.5);
      g.state.choices = choices.map((c, i)=> ({
        val: c,
        x: 60 + i*((g.w-120)/3),
        y: g.h - 70,
        w: 60, h: 48
      }));
      g.onClick((p)=>{
        for (const ch of g.state.choices){
          if (Math.abs(p.x-ch.x) < ch.w/2 && Math.abs(p.y-ch.y) < ch.h/2){
            if (ch.val === answer) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0021'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HOW MANY?', w/2, 50, 18, '#00ffe0');
      for (const d of g.state.dots){
        ctx.drawImage(g.state.ch.baked, d.x-25, d.y-25, 50, 50);
      }
      for (const c of g.state.choices){
        ctx.fillStyle = '#2a104a'; ctx.strokeStyle = '#ffd400'; ctx.lineWidth=3;
        ctx.fillRect(c.x-c.w/2, c.y-c.h/2, c.w, c.h);
        ctx.strokeRect(c.x-c.w/2, c.y-c.h/2, c.w, c.h);
        drawBigText(ctx, String(c.val), c.x, c.y, 24, '#ffd400');
      }
    }
  });

  // 10. SWAT THE FLY
  reg({
    name:'SWAT!', prompt:'SWAT!', duration:3500,
    setup(g){
      g.state.x = Math.random()*g.w;
      g.state.y = 140 + Math.random()*(g.h-240);
      g.state.vx = (Math.random()-0.5)*6;
      g.state.vy = (Math.random()-0.5)*4;
      g.state.alive = true;
      g.state.target = 2;
      g.state.hits = 0;
      g.onClick((p)=>{
        if (dist(p.x,p.y,g.state.x,g.state.y) < 28){
          g.state.hits++;
          if (g.state.hits >= g.state.target) g.win();
          else {
            g.state.x = Math.random()*g.w;
            g.state.y = 140 + Math.random()*(g.h-240);
            g.state.vx = (Math.random()-0.5)*8;
            g.state.vy = (Math.random()-0.5)*6;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#271800'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, `SWAT ${g.state.hits}/${g.state.target}`, w/2, 50, 18, '#ffd400');
      g.state.x += g.state.vx; g.state.y += g.state.vy;
      if (g.state.x < 30 || g.state.x > w-30){ g.state.vx *= -1; g.state.vy += (Math.random()-0.5)*2; }
      if (g.state.y < 100 || g.state.y > h-60){ g.state.vy *= -1; g.state.vx += (Math.random()-0.5)*2; }
      // tiny chaos
      g.state.vx += (Math.random()-0.5)*0.4;
      g.state.vy += (Math.random()-0.5)*0.4;
      g.state.vx = Math.max(-8, Math.min(8, g.state.vx));
      g.state.vy = Math.max(-6, Math.min(6, g.state.vy));
      ctx.save();
      ctx.font='44px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('🦟', g.state.x, g.state.y);
      ctx.restore();
    }
  });

  // 11. MATCH PAIR
  reg({
    name:'MATCH!', prompt:'MATCH PAIR', duration:4500,
    setup(g){
      const pool = [C.randomBlockie(60), C.randomBlockie(60), C.randomBlockie(60), C.randomBlockie(60)];
      const pairCh = C.pick(pool);
      // grid positions: 3x3
      const cols=3, rows=3;
      const padX = 60, padY = 120;
      const gridW = g.w - padX*2, gridH = g.h - padY*2 - 60;
      const N = cols*rows;
      const pairIdxs = [];
      while (pairIdxs.length<2){
        const v = Math.floor(Math.random()*N);
        if (!pairIdxs.includes(v)) pairIdxs.push(v);
      }
      const items = [];
      for (let r=0;r<rows;r++){
        for (let c=0;c<cols;c++){
          const i = r*cols+c;
          const ch = pairIdxs.includes(i) ? pairCh : C.pick(pool.filter(x => x !== pairCh));
          items.push({
            x: padX + c*(gridW/(cols-1||1)),
            y: padY + r*(gridH/(rows-1||1)),
            ch,
            isPair: pairIdxs.includes(i),
            clicked: false
          });
        }
      }
      g.state.items = items;
      g.state.clicks = 0;
      g.onClick((p)=>{
        for (const it of items){
          if (!it.clicked && dist(p.x,p.y,it.x,it.y) < 32){
            if (!it.isPair){ g.lose(); return; }
            it.clicked = true;
            g.state.clicks++;
            SFX.click();
            if (g.state.clicks >= 2) g.win();
            return;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a041c'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CLICK THE PAIR', w/2, 60, 16, '#00ffe0');
      for (const it of g.state.items){
        if (it.clicked){
          ctx.fillStyle = '#2eff9a'; ctx.fillRect(it.x-35,it.y-35,70,70);
        }
        ctx.drawImage(it.ch.baked, it.x-30, it.y-30, 60, 60);
      }
    }
  });

  // 12. ORDER 1-2-3
  reg({
    name:'ORDER!', prompt:'1-2-3!', duration:3800,
    setup(g){
      g.state.idx = 1;
      const items = [];
      for (let i=1;i<=4;i++){
        items.push({
          x: 80 + Math.random()*(g.w-160),
          y: 140 + Math.random()*(g.h-240),
          n: i
        });
      }
      g.state.items = items;
      g.onClick((p)=>{
        for (const it of items){
          if (Math.abs(p.x-it.x) < 36 && Math.abs(p.y-it.y) < 36){
            if (it.n === g.state.idx){
              g.state.idx++;
              SFX.click();
              if (g.state.idx > 4) g.win();
            } else {
              g.lose();
            }
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#070330'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CLICK 1→2→3→4', w/2, 40, 14, '#00ffe0');
      drawBigText(ctx, `NEXT: ${g.state.idx}`, w/2, 70, 18, '#ffd400');
      for (const it of g.state.items){
        ctx.fillStyle = it.n < g.state.idx ? '#2eff9a' : '#ffd400';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(it.x, it.y, 34, 0, Math.PI*2);
        ctx.fill(); ctx.stroke();
        drawBigText(ctx, String(it.n), it.x, it.y, 28, '#000');
      }
    }
  });

  // 13. DRAG
  reg({
    name:'DRAG!', prompt:'DRAG IT!', duration:4000,
    setup(g){
      g.state.obj = { x: 90, y: g.h/2, r: 40, ch: C.randomBlockie(80) };
      g.state.target = { x: g.w - 90, y: g.h/2, r: 60 };
      g.state.dragging = false;
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        const p = g._canvasPos ? g._canvasPos(e) : window.MicroEngine._canvasPos(e);
        if (dist(p.x,p.y,g.state.obj.x,g.state.obj.y) < g.state.obj.r){
          g.state.dragging = true;
        }
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.dragging) return;
        const p = window.MicroEngine._canvasPos(e);
        g.state.obj.x = p.x; g.state.obj.y = p.y;
        if (dist(g.state.obj.x,g.state.obj.y,g.state.target.x,g.state.target.y) < g.state.target.r){
          g.win();
        }
      });
      g.on(g.canvas, 'pointerup', ()=>{ g.state.dragging = false; });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a001e'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DRAG TO TARGET', w/2, 50, 14, '#00ffe0');
      // target
      ctx.fillStyle = 'rgba(46,255,154,.2)';
      ctx.strokeStyle = '#2eff9a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(g.state.target.x, g.state.target.y, g.state.target.r, 0, Math.PI*2);
      ctx.fill(); ctx.stroke();
      drawBigText(ctx, 'HERE', g.state.target.x, g.state.target.y, 16, '#2eff9a');
      ctx.drawImage(g.state.obj.ch.baked, g.state.obj.x-40, g.state.obj.y-40, 80, 80);
    }
  });

  // 14. CLICK FAST - spam clicks
  reg({
    name:'SPAM!', prompt:'SPAM TAP!', duration:3500,
    setup(g){
      g.state.count = 0;
      g.state.target = 15;
      g.state.ch = C.randomBlockie(140);
      g.state.pulse = 0;
      g.onClick(()=>{
        g.state.count++;
        g.state.pulse = performance.now();
        SFX.click();
        if (g.state.count >= g.state.target) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1f001f'; ctx.fillRect(0,0,w,h);
      const p = Math.max(0, 1 - (performance.now()-g.state.pulse)/150);
      const sz = 140 + p*40;
      ctx.drawImage(g.state.ch.baked, w/2-sz/2, h/2-sz/2 - 20, sz, sz);
      drawBigText(ctx, `${g.state.count} / ${g.state.target}`, w/2, h - 80, 28, '#ffd400');
      drawBigText(ctx, 'TAP TAP TAP', w/2, h - 40, 16, '#ff4081');
    }
  });

})();
