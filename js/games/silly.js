// Silly novelty microgames.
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

  // 1. HONK - mash H key like a goose horn
  reg({
    name:'HONK!', prompt:'HONK HONK!', duration:2600,
    setup(g){
      g.state.honks = 0;
      g.state.target = 6;
      g.state.pulse = 0;
      g.onKey('h', ()=>{
        g.state.honks++;
        g.state.pulse = performance.now();
        SFX.bump();
        if (g.state.honks >= g.state.target) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#112200'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'MASH [H]!', w/2, 50, 26, '#ffd400');
      const p = Math.max(0, 1 - (performance.now() - g.state.pulse)/150);
      const size = 160 + p*40;
      ctx.save();
      ctx.translate(w/2, h/2);
      ctx.rotate((Math.random()-0.5)*0.05*p);
      drawBigText(ctx, 'HONK!', 0, 0, size*0.4, p>0.3?'#ffffff':'#eeeeee');
      ctx.restore();
      drawBigText(ctx, `${g.state.honks} / ${g.state.target}`, w/2, h-40, 22, '#2eff9a');
    }
  });

  // 2. FLOSS - alternate left/right arrows rapidly
  reg({
    name:'FLOSS', prompt:'FLOSS DANCE!', duration:3200,
    setup(g){
      g.state.count = 0;
      g.state.target = 6;
      g.state.last = '';
      g.state.tilt = 0;
      g.onAnyKey((e)=>{
        const k = (e.key||'').toLowerCase();
        let side = null;
        if (['arrowleft','a'].includes(k)) side = 'L';
        else if (['arrowright','d'].includes(k)) side = 'R';
        if (!side) return;
        if (side !== g.state.last){
          g.state.count++;
          g.state.last = side;
          g.state.tilt = side==='L'?-1:1;
          SFX.click();
          if (g.state.count >= g.state.target) g.win();
        }
      });
      g.state.blockie = C.randomBlockie(180);
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#2a0044'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'ALT ← → !', w/2, 50, 26, '#ffd400');
      if (g.state.blockie && g.state.blockie.baked){
        ctx.save();
        ctx.translate(w/2, h/2);
        ctx.rotate(g.state.tilt * 0.3);
        ctx.drawImage(g.state.blockie.baked, -90, -90, 180, 180);
        ctx.restore();
      }
      drawBigText(ctx, `${g.state.count} / ${g.state.target}`, w/2, h-40, 22, '#00ffe0');
    }
  });

  // 3. WIGGLE - shake pointer rapidly back and forth
  reg({
    name:'WIGGLE', prompt:'WIGGLE MOUSE!', duration:2800,
    setup(g){
      g.state.distance = 0;
      g.state.target = 2400;
      g.state.lastX = g.w/2;
      g.state.lastDir = 0;
      g.state.changes = 0;
      g.onMove((p)=>{
        const dx = p.x - g.state.lastX;
        g.state.distance += Math.abs(dx);
        const dir = Math.sign(dx);
        if (dir !== 0 && dir !== g.state.lastDir){
          g.state.changes++;
          g.state.lastDir = dir;
        }
        g.state.lastX = p.x;
        if (g.state.distance >= g.state.target && g.state.changes >= 6) g.win();
      });
      g.state.blockie = C.randomBlockie(140);
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#003344'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'SHAKE MOUSE!', w/2, 50, 22, '#ffd400');
      if (g.state.blockie && g.state.blockie.baked){
        const jitter = Math.min(g.state.distance/g.state.target, 1);
        const jx = (Math.random()-0.5)*jitter*30;
        const jy = (Math.random()-0.5)*jitter*30;
        ctx.drawImage(g.state.blockie.baked, w/2-70+jx, h/2-70+jy, 140, 140);
      }
      const pct = Math.min(1, g.state.distance / g.state.target);
      ctx.fillStyle = '#222'; ctx.fillRect(40, h-80, w-80, 22);
      ctx.fillStyle = '#ffd400'; ctx.fillRect(40, h-80, (w-80)*pct, 22);
    }
  });

  // 4. BLINK - wait for blockie to close eyes, then click FAST
  reg({
    name:'BLINK!', prompt:'CATCH BLINK!', duration:4200,
    setup(g){
      g.state.blinkAt = performance.now() + 800 + Math.random()*1800;
      g.state.blinking = false;
      g.state.blinkEnd = 0;
      g.state.done = false;
      g.state.blockie = C.randomBlockie(200);
      const act = ()=>{
        if (g.state.done) return;
        g.state.done = true;
        if (g.state.blinking) g.win(); else g.lose();
      };
      g.onClick(act); g.onKey(' ', act);
    },
    tick(g){
      const { ctx, w, h } = g;
      const t = performance.now();
      if (!g.state.blinking && t >= g.state.blinkAt){
        g.state.blinking = true;
        g.state.blinkEnd = t + 500;
      }
      if (g.state.blinking && t >= g.state.blinkEnd){
        g.state.blinking = false;
        g.state.blinkAt = t + 800 + Math.random()*1200;
      }
      ctx.fillStyle = g.state.blinking ? '#442200' : '#002244'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TAP WHEN EYES SHUT', w/2, 50, 14, '#ffd400');
      if (g.state.blockie && g.state.blockie.baked){
        ctx.drawImage(g.state.blockie.baked, w/2-100, h/2-100, 200, 200);
      }
      // big eyes overlay
      const eyeY = h/2 - 30;
      ctx.fillStyle = '#fff';
      ctx.fillRect(w/2-70, eyeY, 50, g.state.blinking?6:30);
      ctx.fillRect(w/2+20, eyeY, 50, g.state.blinking?6:30);
      if (!g.state.blinking){
        ctx.fillStyle = '#000';
        ctx.fillRect(w/2-55, eyeY+6, 20, 18);
        ctx.fillRect(w/2+35, eyeY+6, 20, 18);
      }
    }
  });

  // 5. SNEEZE - hold shift to build, release to sneeze at right time
  reg({
    name:'SNEEZE', prompt:'HOLD + RELEASE!', duration:4600,
    setup(g){
      g.state.holding = false;
      g.state.held = 0;
      g.state.target = 1200 + Math.random()*400;
      g.state.released = false;
      g.on(window, 'keydown', (e)=>{
        if (e.key === 'Shift' && !g.state.released){ g.state.holding = true; }
      });
      g.on(window, 'keyup', (e)=>{
        if (e.key === 'Shift' && !g.state.released){
          g.state.released = true;
          SFX.bump();
          const diff = Math.abs(g.state.held - g.state.target);
          if (diff < 250) g.win(); else g.lose();
        }
      });
    },
    onTimeout(g){ if (!g.state.released) g.lose(); },
    tick(g, dt){
      const { ctx, w, h } = g;
      if (g.state.holding && !g.state.released){ g.state.held += dt; }
      ctx.fillStyle = '#1a0033'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HOLD [SHIFT]', w/2, 50, 18, '#ffd400');
      drawBigText(ctx, 'RELEASE AT !!', w/2, 82, 16, '#ff4081');
      const pct = Math.min(1, g.state.held / (g.state.target*1.3));
      // bar with target zone
      const barX=40, barY=h/2-20, barW=w-80, barH=50;
      ctx.fillStyle = '#222'; ctx.fillRect(barX, barY, barW, barH);
      // target zone
      const tStart = g.state.target/(g.state.target*1.3);
      const tEnd = Math.min(1, (g.state.target+250)/(g.state.target*1.3));
      const tStart2 = Math.max(0, (g.state.target-250)/(g.state.target*1.3));
      ctx.fillStyle = '#2eff9a44'; ctx.fillRect(barX + barW*tStart2, barY, barW*(tEnd-tStart2), barH);
      ctx.fillStyle = g.state.released ? '#ff4081' : '#ffd400';
      ctx.fillRect(barX, barY, barW*pct, barH);
      drawBigText(ctx, g.state.holding?'AHH...':(g.state.released?'CHOO!':'HOLD SHIFT!'), w/2, h-60, 22, '#00ffe0');
    }
  });

  // 6. SLEEP - don't touch anything, just wait
  reg({
    name:'SLEEP', prompt:'ZZZ... WAIT!', duration:3400,
    setup(g){
      g.state.awake = false;
      g.state.blockie = C.randomBlockie(160);
      const wake = ()=>{
        if (g.state.awake) return;
        g.state.awake = true;
        g.lose();
      };
      g.onClick(wake);
      g.onAnyKey(wake);
      g.onMove(()=>{}); // no-op, not penalized for mouse move
    },
    onTimeout(g){ if (!g.state.awake) g.win(); },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#000022'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DO NOTHING!', w/2, 50, 22, '#ffd400');
      if (g.state.blockie && g.state.blockie.baked){
        ctx.drawImage(g.state.blockie.baked, w/2-80, h/2-40, 160, 160);
      }
      const t = performance.now()/400;
      for (let i=0;i<3;i++){
        const a = Math.sin(t + i)*10;
        drawBigText(ctx, 'Z', w/2 + 80 + i*22, h/2 - 60 + a - i*18, 28 + i*6, '#aaaaff');
      }
    }
  });

  // 7. SLURP - rapid click on noodle to slurp it up
  reg({
    name:'SLURP!', prompt:'SLURP NOODLE!', duration:3200,
    setup(g){
      g.state.progress = 0;
      g.state.target = 100;
      g.onClick(()=>{
        g.state.progress += 12;
        SFX.click();
        if (g.state.progress >= g.state.target) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#2a1100'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CLICK TO SLURP!', w/2, 50, 20, '#ffd400');
      // bowl
      ctx.fillStyle = '#fff'; ctx.beginPath();
      ctx.ellipse(w/2, h-100, 140, 40, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#cc7722'; ctx.beginPath();
      ctx.ellipse(w/2, h-100, 130, 32, 0, 0, Math.PI*2); ctx.fill();
      // noodle
      const pct = Math.max(0, 1 - g.state.progress/g.state.target);
      const topY = 140 + (1-pct)*200;
      ctx.strokeStyle = '#ffee88'; ctx.lineWidth = 6;
      ctx.beginPath();
      for (let y=topY; y<h-110; y+=8){
        const xo = Math.sin(y/15 + performance.now()/200)*20;
        if (y === topY) ctx.moveTo(w/2+xo, y);
        else ctx.lineTo(w/2+xo, y);
      }
      ctx.stroke();
      drawBigText(ctx, `${g.state.progress}%`, w/2, h-40, 22, '#00ffe0');
    }
  });

  // 8. KISS - press K, K fast (kiss kiss)
  reg({
    name:'KISS!', prompt:'DOUBLE KISS!', duration:2400,
    setup(g){
      g.state.count = 0;
      g.state.last = 0;
      g.onKey('k', ()=>{
        const t = performance.now();
        if (g.state.count === 0 || t - g.state.last < 600){
          g.state.count++;
          g.state.last = t;
          SFX.click();
          if (g.state.count >= 2) g.win();
        } else {
          g.state.count = 1;
          g.state.last = t;
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#330022'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'MASH [K] x2!', w/2, 50, 24, '#ffd400');
      drawBigText(ctx, '💋', w/2-80, h/2, 100, '#ff4081');
      drawBigText(ctx, '💋', w/2+80, h/2, 100, '#ff4081');
      drawBigText(ctx, `${g.state.count} / 2`, w/2, h-40, 22, '#00ffe0');
    }
  });

  // 9. BURP - hold B long enough
  reg({
    name:'BUUURP', prompt:'HOLD [B] LONG!', duration:3600,
    setup(g){
      g.state.held = 0;
      g.state.down = false;
      g.state.target = 1500;
      g.state.released = false;
      g.on(window, 'keydown', (e)=>{
        if ((e.key||'').toLowerCase() === 'b' && !e.repeat) g.state.down = true;
      });
      g.on(window, 'keyup', (e)=>{
        if ((e.key||'').toLowerCase() === 'b' && !g.state.released){
          g.state.released = true;
          if (g.state.held >= g.state.target) g.win(); else g.lose();
        }
      });
    },
    onTimeout(g){ if (!g.state.released) g.lose(); },
    tick(g, dt){
      const { ctx, w, h } = g;
      if (g.state.down && !g.state.released) g.state.held += dt;
      ctx.fillStyle = '#223300'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HOLD [B] 1.5s+', w/2, 50, 20, '#ffd400');
      const pct = Math.min(1, g.state.held/g.state.target);
      const size = 60 + pct*140;
      drawBigText(ctx, 'BUUUUURP', w/2, h/2, size*0.4, '#8aff00');
      ctx.fillStyle='#222'; ctx.fillRect(40, h-70, w-80, 20);
      ctx.fillStyle = pct>=1?'#2eff9a':'#ffd400';
      ctx.fillRect(40, h-70, (w-80)*pct, 20);
    }
  });

  // 10. WAVE - move mouse in a big circle
  reg({
    name:'WAVE', prompt:'CIRCLE MOUSE!', duration:4200,
    setup(g){
      g.state.cx = g.w/2; g.state.cy = g.h/2;
      g.state.lastAng = null;
      g.state.totalAng = 0;
      g.onMove((p)=>{
        const dx = p.x - g.state.cx, dy = p.y - g.state.cy;
        if (Math.hypot(dx,dy) < 40) { g.state.lastAng = null; return; }
        const a = Math.atan2(dy, dx);
        if (g.state.lastAng !== null){
          let d = a - g.state.lastAng;
          while (d > Math.PI) d -= Math.PI*2;
          while (d < -Math.PI) d += Math.PI*2;
          g.state.totalAng += d;
        }
        g.state.lastAng = a;
        if (Math.abs(g.state.totalAng) > Math.PI*2 * 1.5) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#001a33'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'SPIN MOUSE 1.5x!', w/2, 50, 18, '#ffd400');
      // guide circle
      ctx.strokeStyle = '#ffd40088'; ctx.lineWidth = 3;
      ctx.setLineDash([8,8]);
      ctx.beginPath(); ctx.arc(g.state.cx, g.state.cy, 130, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
      // progress
      const pct = Math.min(1, Math.abs(g.state.totalAng) / (Math.PI*3));
      ctx.strokeStyle = '#2eff9a'; ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(g.state.cx, g.state.cy, 130, -Math.PI/2, -Math.PI/2 + pct*Math.PI*2);
      ctx.stroke();
      drawBigText(ctx, `${Math.floor(pct*100)}%`, w/2, h-40, 22, '#00ffe0');
    }
  });

})();
