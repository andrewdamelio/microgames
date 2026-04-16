// Trick / simon-says / misdirection microgames.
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

  // 1. SIMON SAYS - only follow if prompt starts with "SIMON SAYS"
  reg({
    name:'SIMON', prompt:'LISTEN...', duration:3800,
    setup(g){
      const actions = [
        { word:'JUMP', keys:[' ','arrowup','w'] },
        { word:'DUCK', keys:['arrowdown','s'] },
        { word:'LEFT', keys:['arrowleft','a'] },
        { word:'RIGHT',keys:['arrowright','d'] },
      ];
      const a = C.pick(actions);
      const says = Math.random() < 0.5;
      g.state.action = a;
      g.state.says = says;
      this.prompt = says ? `SIMON SAYS ${a.word}!` : `${a.word}!`;
      let acted = false;
      g.onAnyKey((e)=>{
        if (acted) return;
        const k = (e.key||'').toLowerCase();
        const pressed = a.keys.includes(k) || k === ' ';
        if (pressed){
          acted = true;
          if (says) g.win(); else g.lose();
        }
      });
      g.state.acted = ()=>acted;
    },
    onTimeout(g){ if (g.state.says) g.lose(); else g.win(); },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1b0045'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, g.state.says?'SIMON SAYS':'(no simon)', w/2, h/2-50, 18, g.state.says?'#2eff9a':'#888');
      drawBigText(ctx, g.state.action.word + '!', w/2, h/2+20, 38, '#ffd400');
      drawBigText(ctx, 'OBEY or IGNORE?', w/2, h-40, 14, '#ff4081');
    }
  });

  // 2. OPPOSITE - arrow shown, press the OPPOSITE one
  reg({
    name:'OPPOSITE', prompt:'PRESS OPPOSITE!', duration:3000,
    setup(g){
      const arrows = [
        { show:'↑', opp:['arrowdown','s'] },
        { show:'↓', opp:['arrowup','w'] },
        { show:'←', opp:['arrowright','d'] },
        { show:'→', opp:['arrowleft','a'] },
      ];
      const a = C.pick(arrows);
      g.state.arrow = a;
      g.onAnyKey((e)=>{
        const k = (e.key||'').toLowerCase();
        if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)){
          if (a.opp.includes(k)) g.win(); else g.lose();
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#003355'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'DO OPPOSITE', w/2, 60, 22, '#ffd400');
      ctx.save();
      ctx.font = 'bold 220px sans-serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#ff4081';
      ctx.fillText(g.state.arrow.show, w/2, h/2);
      ctx.restore();
    }
  });

  // 3. LIAR - text says a color, click the button whose COLOR matches the WORD
  // But the text is colored differently (stroop trap)
  reg({
    name:'LIAR', prompt:'TRUST WORD!', duration:3600,
    setup(g){
      const colors = [
        { name:'RED',   hex:'#ff3050' },
        { name:'BLUE',  hex:'#4080ff' },
        { name:'GREEN', hex:'#2eff9a' },
        { name:'YELLOW',hex:'#ffd400' },
      ];
      const word = C.pick(colors);
      let inkColor = C.pick(colors);
      while (inkColor.name === word.name) inkColor = C.pick(colors);
      g.state.word = word; g.state.ink = inkColor;
      // Make 4 buttons, one for each color
      const buttons = colors.map((c, i)=>({
        x: 60 + (i%2)*200, y: g.h-240 + Math.floor(i/2)*120,
        color: c
      }));
      g.state.buttons = buttons;
      g.onClick((p)=>{
        for (const b of buttons){
          if (p.x>=b.x && p.x<=b.x+160 && p.y>=b.y && p.y<=b.y+100){
            if (b.color.name === word.name) g.win(); else g.lose();
            return;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#140033'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'READ THE WORD!', w/2, 50, 16, '#ffd400');
      // show word in wrong color
      ctx.save();
      ctx.font = `bold 54px 'Press Start 2P', monospace`;
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle = g.state.ink.hex;
      ctx.strokeStyle='#000'; ctx.lineWidth=6;
      ctx.strokeText(g.state.word.name, w/2, 180);
      ctx.fillText(g.state.word.name, w/2, 180);
      ctx.restore();
      for (const b of g.state.buttons){
        ctx.fillStyle = b.color.hex;
        ctx.fillRect(b.x, b.y, 160, 100);
        ctx.strokeStyle='#000'; ctx.lineWidth=3;
        ctx.strokeRect(b.x, b.y, 160, 100);
      }
    }
  });

  // 4. FAKE - a countdown prompt "READY... GO!" — BUT sometimes it's "READY... NO!"
  reg({
    name:'FAKE GO', prompt:'GO ON GREEN!', duration:4200,
    setup(g){
      const good = Math.random() < 0.5;
      g.state.good = good;
      g.state.showAt = performance.now() + 1400 + Math.random()*900;
      g.state.showing = false;
      g.state.clicked = false;
      const act = ()=>{
        if (g.state.clicked) return;
        g.state.clicked = true;
        if (!g.state.showing){ g.lose(); return; }
        if (good) g.win(); else g.lose();
      };
      g.onClick(act); g.onKey(' ', act);
    },
    onTimeout(g){
      if (!g.state.clicked){
        if (g.state.good) g.lose(); else g.win();
      }
    },
    tick(g){
      const { ctx, w, h } = g;
      const t = performance.now();
      if (!g.state.showing && t >= g.state.showAt){ g.state.showing = true; SFX.prompt(); }
      ctx.fillStyle = g.state.showing ? (g.state.good?'#005522':'#661122') : '#222';
      ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TAP ONLY ON GREEN', w/2, 60, 16, '#ffd400');
      if (!g.state.showing){
        drawBigText(ctx, '...', w/2, h/2, 64, '#888');
      } else {
        drawBigText(ctx, g.state.good?'GO!':'NO!', w/2, h/2, 100, g.state.good?'#2eff9a':'#ff3050');
      }
    }
  });

  // 5. MIMIC - a blockie does a dance (arrows sequence), then you repeat it
  reg({
    name:'MIMIC', prompt:'COPY DANCE!', duration:8000,
    setup(g){
      const dirs = [
        { sym:'←', keys:['arrowleft','a'] },
        { sym:'→', keys:['arrowright','d'] },
        { sym:'↑', keys:['arrowup','w'] },
        { sym:'↓', keys:['arrowdown','s'] },
      ];
      const seq = [];
      const N = 3;
      for (let i=0;i<N;i++) seq.push(C.pick(dirs));
      g.state.seq = seq;
      g.state.phase = 'show';
      g.state.showIdx = 0;
      g.state.showT = performance.now() + 500;
      g.state.inputIdx = 0;
      g.state.blockie = C.randomBlockie(140);
      g.onAnyKey((e)=>{
        if (g.state.phase !== 'input') return;
        const k = (e.key||'').toLowerCase();
        const expected = seq[g.state.inputIdx];
        if (!['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(k)) return;
        if (expected.keys.includes(k)){
          g.state.inputIdx++;
          SFX.click();
          if (g.state.inputIdx >= seq.length) g.win();
        } else {
          g.lose();
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#110033'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      if (g.state.phase === 'show' && t >= g.state.showT){
        g.state.showIdx++;
        g.state.showT = t + 700;
        if (g.state.showIdx >= g.state.seq.length + 1){
          g.state.phase = 'input';
        }
      }
      const showingIdx = g.state.phase==='show' ? g.state.showIdx - 1 : -1;
      drawBigText(ctx, g.state.phase==='show'?'WATCH':'COPY!', w/2, 50, 22, '#ffd400');
      // blockie
      if (g.state.blockie && g.state.blockie.baked){
        let ox = 0, oy = 0;
        if (showingIdx >= 0 && showingIdx < g.state.seq.length){
          const sym = g.state.seq[showingIdx].sym;
          if (sym === '←') ox = -25;
          else if (sym === '→') ox = 25;
          else if (sym === '↑') oy = -25;
          else if (sym === '↓') oy = 25;
        }
        ctx.drawImage(g.state.blockie.baked, w/2 - 70 + ox, h/2 - 100 + oy, 140, 140);
      }
      // show arrow during "show" phase
      if (showingIdx >= 0 && showingIdx < g.state.seq.length){
        drawBigText(ctx, g.state.seq[showingIdx].sym, w/2, h/2 + 100, 80, '#ff4081');
      }
      // progress dots during input
      if (g.state.phase === 'input'){
        drawBigText(ctx, `${g.state.inputIdx} / ${g.state.seq.length}`, w/2, h-50, 18, '#00ffe0');
      }
    }
  });

  // 6. DON'T BLINK - stare at eye, don't tap; if it closes (red) you CAN tap, else you lose
  // Simpler: "OBEY SIGN" — sign toggles TAP / NO TAP every beat; must tap only during TAP
  reg({
    name:'OBEY', prompt:'OBEY SIGN', duration:4200,
    setup(g){
      g.state.start = performance.now();
      g.state.ended = false;
      g.state.interval = 600;
      g.state.target = 3;
      g.state.hits = 0;
      const act = ()=>{
        if (g.state.ended) return;
        const phase = Math.floor((performance.now() - g.state.start)/g.state.interval);
        const tapping = phase % 2 === 1;
        if (tapping){
          g.state.hits++;
          SFX.click();
          if (g.state.hits >= g.state.target){ g.state.ended=true; g.win(); }
          // move to next phase (prevent instant re-hit)
          g.state.start -= g.state.interval;
        } else {
          g.state.ended = true;
          g.lose();
        }
      };
      g.onClick(act); g.onKey(' ', act);
    },
    tick(g){
      const { ctx, w, h } = g;
      const t = performance.now();
      const phase = Math.floor((t - g.state.start)/g.state.interval);
      const tapping = phase % 2 === 1;
      ctx.fillStyle = tapping ? '#003322' : '#330011'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, tapping ? 'TAP!' : 'STOP!', w/2, h/2, 80, tapping ? '#2eff9a' : '#ff3050');
      drawBigText(ctx, `${g.state.hits} / ${g.state.target}`, w/2, h-40, 22, '#ffd400');
    }
  });

  // 7. DECOY - 3 blockies dance, one is the real leader, copy its direction
  reg({
    name:'DECOY', prompt:'FOLLOW LEADER!', duration:4400,
    setup(g){
      const dirs = [
        { sym:'←', keys:['arrowleft','a'] },
        { sym:'→', keys:['arrowright','d'] },
        { sym:'↑', keys:['arrowup','w'] },
        { sym:'↓', keys:['arrowdown','s'] },
      ];
      const leaderIdx = Math.floor(Math.random()*3);
      const leaderDir = C.pick(dirs);
      const trio = [];
      for (let i=0;i<3;i++){
        trio.push({
          blockie: C.randomBlockie(110),
          dir: i === leaderIdx ? leaderDir : C.pick(dirs),
          crown: i === leaderIdx,
        });
      }
      g.state.trio = trio;
      g.state.leaderDir = leaderDir;
      g.onAnyKey((e)=>{
        const k = (e.key||'').toLowerCase();
        if (!['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(k)) return;
        if (leaderDir.keys.includes(k)) g.win(); else g.lose();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#231a00'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'COPY THE CROWN', w/2, 50, 16, '#ffd400');
      for (let i=0;i<3;i++){
        const t = g.state.trio[i];
        const x = 60 + i*130;
        const y = h/2 - 30;
        if (t.blockie && t.blockie.baked){
          ctx.drawImage(t.blockie.baked, x, y, 110, 110);
        }
        if (t.crown){
          drawBigText(ctx, '♛', x+55, y-20, 40, '#ffd400');
        }
        drawBigText(ctx, t.dir.sym, x+55, y+135, 38, t.crown?'#2eff9a':'#888');
      }
    }
  });

  // 8. TRAP - "DON'T PRESS ANY KEY" (just wait) — sometimes asks for one key
  reg({
    name:'TRAP', prompt:'READ CAREFUL!', duration:3200,
    setup(g){
      const press = Math.random() < 0.4;
      const key = C.pick(['A','B','C','X','Y','Z']);
      g.state.press = press;
      g.state.key = key;
      this.prompt = press ? `PRESS ${key}!` : `DON'T PRESS!`;
      let done = false;
      g.onAnyKey((e)=>{
        if (done) return;
        done = true;
        const k = (e.key||'').toLowerCase();
        if (press && k === key.toLowerCase()) g.win();
        else g.lose();
      });
      g.state.wasDone = ()=>done;
    },
    onTimeout(g){ if (g.state.press) g.lose(); else g.win(); },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = g.state.press ? '#002244' : '#220033'; ctx.fillRect(0,0,w,h);
      if (g.state.press){
        drawBigText(ctx, `PRESS`, w/2, h/2-40, 32, '#ffd400');
        drawBigText(ctx, g.state.key, w/2, h/2+40, 100, '#2eff9a');
      } else {
        drawBigText(ctx, 'DON\'T', w/2, h/2-40, 38, '#ff3050');
        drawBigText(ctx, 'PRESS', w/2, h/2+20, 38, '#ff3050');
        drawBigText(ctx, 'ANYTHING', w/2, h/2+80, 22, '#ff3050');
      }
    }
  });

})();
