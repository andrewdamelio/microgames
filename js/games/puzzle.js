// Puzzle microgames.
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

  function shuffle(arr){ return arr.slice().sort(()=> Math.random()-0.5); }

  // 1. UNSCRAMBLE - click letters in order
  reg({
    name:'UNSCRAMBLE', prompt:'SPELL!', duration:5500,
    setup(g){
      const words = ['CAT','DOG','FOX','PIG','SUN','MOON','STAR','FIRE','WAVE','BUG','TACO'];
      const word = C.pick(words);
      g.state.word = word;
      g.state.progress = '';
      const letters = word.split('');
      const scrambled = shuffle(letters);
      const tiles = scrambled.map((l, i)=> ({
        ch: l,
        x: 70 + i*((g.w-140)/(letters.length-1||1)),
        y: g.h - 110,
        used: false
      }));
      g.state.tiles = tiles;
      g.onClick((p)=>{
        for (const t of tiles){
          if (!t.used && Math.abs(p.x-t.x) < 35 && Math.abs(p.y-t.y) < 35){
            const next = word[g.state.progress.length];
            if (t.ch === next){
              t.used = true;
              g.state.progress += t.ch;
              SFX.click();
              if (g.state.progress === word) g.win();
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
      ctx.fillStyle = '#0d0a28'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, g.state.word, w/2, h/3 - 20, 48, '#ffd400');
      drawBigText(ctx, g.state.progress + '_', w/2, h/3 + 50, 32, '#00ffe0');
      for (const t of g.state.tiles){
        ctx.fillStyle = t.used ? '#1a0630' : '#ff4081';
        ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
        ctx.fillRect(t.x-32, t.y-32, 64, 64);
        ctx.strokeRect(t.x-32, t.y-32, 64, 64);
        if (!t.used) drawBigText(ctx, t.ch, t.x, t.y, 36, '#fff');
      }
    }
  });

  // 2. RPS
  reg({
    name:'RPS', prompt:'BEAT THEM!', duration:4000,
    setup(g){
      const opts = ['🪨','📄','✂️'];
      const names = {'🪨':'ROCK','📄':'PAPER','✂️':'SCISSORS'};
      const opp = C.pick(opts);
      g.state.opp = opp;
      // Winning pick: rock->paper, paper->scissors, scissors->rock
      const winMap = { '🪨':'📄', '📄':'✂️', '✂️':'🪨' };
      g.state.winPick = winMap[opp];
      const buttons = opts.map((o,i)=> ({
        emoji: o,
        x: 80 + i*((g.w-160)/2),
        y: g.h - 100,
        w: 96, h: 96
      }));
      g.state.buttons = buttons;
      g.onClick((p)=>{
        for (const b of buttons){
          if (Math.abs(p.x-b.x) < b.w/2 && Math.abs(p.y-b.y) < b.h/2){
            if (b.emoji === g.state.winPick) g.win();
            else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1a0014'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'BEAT THEM!', w/2, 50, 22, '#ffd400');
      // opponent
      C.drawEmoji(ctx, g.state.opp, w/2, h/2 - 40, 120);
      drawBigText(ctx, 'they picked this', w/2, h/2 + 40, 10, '#00ffe0');
      // buttons
      for (const b of g.state.buttons){
        ctx.fillStyle = '#2a0844'; ctx.strokeStyle='#ffd400'; ctx.lineWidth=3;
        ctx.fillRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        ctx.strokeRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        C.drawEmoji(ctx, b.emoji, b.x, b.y, 60);
      }
    }
  });

  // 3. HIGHER/LOWER
  reg({
    name:'HI / LO', prompt:'NEXT CARD?', duration:3500,
    setup(g){
      g.state.current = 2 + Math.floor(Math.random()*9);
      g.state.next = 2 + Math.floor(Math.random()*9);
      while (g.state.next === g.state.current) g.state.next = 2 + Math.floor(Math.random()*9);
      g.state.revealed = false;
      const hi = { x: g.w*0.28, y: g.h - 80, w:140, h:60, dir:'HI' };
      const lo = { x: g.w*0.72, y: g.h - 80, w:140, h:60, dir:'LO' };
      g.state.buttons = [hi, lo];
      g.onClick((p)=>{
        for (const b of g.state.buttons){
          if (Math.abs(p.x-b.x)<b.w/2 && Math.abs(p.y-b.y)<b.h/2){
            g.state.revealed = true;
            const correct = (b.dir === 'HI') ? (g.state.next > g.state.current) : (g.state.next < g.state.current);
            setTimeout(()=>{ if (correct) g.win(); else g.lose(); }, 600);
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#052a00'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'HI OR LO?', w/2, 50, 24, '#ffd400');
      // current card
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth=4;
      ctx.fillRect(w/2-70, 120, 140, 180); ctx.strokeRect(w/2-70, 120, 140, 180);
      drawBigText(ctx, String(g.state.current), w/2, 210, 56, '#ff3344');
      drawBigText(ctx, 'CURRENT', w/2, 320, 12, '#00ffe0');
      // next card (hidden unless revealed)
      const nx = w/2; const ny = 340 + 90;
      if (g.state.revealed){
        ctx.fillStyle = '#fff'; ctx.fillRect(nx-50, ny-60, 100, 120); ctx.strokeRect(nx-50, ny-60, 100, 120);
        drawBigText(ctx, String(g.state.next), nx, ny, 40, '#ff3344');
      }
      // buttons
      for (const b of g.state.buttons){
        ctx.fillStyle = b.dir === 'HI' ? '#2eff9a' : '#ff4081';
        ctx.strokeStyle='#000'; ctx.lineWidth=3;
        ctx.fillRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        ctx.strokeRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        drawBigText(ctx, b.dir, b.x, b.y, 24, '#000');
      }
    }
  });

  // 4. SAFE CRACK - rotate dial to target
  reg({
    name:'SAFE!', prompt:'CRACK IT!', duration:5500,
    setup(g){
      g.state.target = Math.floor(Math.random()*12);
      g.state.pos = 0;
      g.state.dragging = false;
      g.state.lastAngle = null;
      g.state.locked = false;
      g.on(g.canvas, 'pointerdown', (e)=>{
        e.preventDefault();
        g.state.dragging = true;
      });
      g.on(g.canvas, 'pointermove', (e)=>{
        if (!g.state.dragging) return;
        const p = window.MicroEngine._canvasPos(e);
        const cx = g.w/2, cy = g.h/2 + 20;
        const ang = Math.atan2(p.y - cy, p.x - cx);
        if (g.state.lastAngle !== null){
          let d = ang - g.state.lastAngle;
          if (d > Math.PI) d -= Math.PI*2;
          if (d < -Math.PI) d += Math.PI*2;
          g.state.pos = (g.state.pos + d + Math.PI*2) % (Math.PI*2);
        }
        g.state.lastAngle = ang;
      });
      g.on(g.canvas, 'pointerup', ()=>{ g.state.dragging = false; g.state.lastAngle = null; });
      const submit = ()=>{
        if (g.state.locked) return;
        const cur = (g.state.pos / (Math.PI*2) * 12 + 12) % 12;
        const rounded = Math.round(cur) % 12;
        g.state.locked = true;
        if (rounded === g.state.target) g.win(); else g.lose();
      };
      g.onKey(' ', submit);
    },
    onTimeout(g){
      const cur = Math.round(g.state.pos/(Math.PI*2)*12) % 12;
      if (cur === g.state.target) g.win(); else g.lose();
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#050812'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, `DIAL TO ${g.state.target}`, w/2, 50, 20, '#ffd400');
      drawBigText(ctx, '[drag dial, then SPACE]', w/2, h-40, 10, '#00ffe0');
      const cx = w/2, cy = h/2 + 20;
      // dial
      ctx.fillStyle = '#222'; ctx.strokeStyle='#ffd400'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.arc(cx, cy, 130, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      for (let i=0;i<12;i++){
        const a = i/12*Math.PI*2 - Math.PI/2;
        const x = cx + Math.cos(a)*110;
        const y = cy + Math.sin(a)*110;
        ctx.save(); ctx.font='bold 18px Press Start 2P'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillStyle = i === g.state.target ? '#2eff9a' : '#fff';
        ctx.fillText(String(i), x, y);
        ctx.restore();
      }
      // marker
      ctx.strokeStyle='#ff3344'; ctx.lineWidth=5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(g.state.pos)*110, cy - Math.cos(g.state.pos)*110); ctx.stroke();
      ctx.fillStyle = '#ff3344'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI*2); ctx.fill();
    }
  });

  // 5. PIN CODE
  reg({
    name:'PIN CODE', prompt:'ENTER PIN', duration:6000,
    setup(g){
      const pin = [];
      for (let i=0;i<4;i++) pin.push(Math.floor(Math.random()*10));
      g.state.pin = pin;
      g.state.entered = [];
      g.state.phase = 'show';
      g.state.showT = performance.now();
      // buttons 0-9
      const buttons = [];
      for (let n=0;n<10;n++){
        const col = n % 5;
        const row = Math.floor(n/5);
        buttons.push({
          n, x: 65 + col*85, y: g.h - 150 + row*80, w:70, h:70
        });
      }
      g.state.buttons = buttons;
      g.onClick((p)=>{
        if (g.state.phase !== 'input') return;
        for (const b of buttons){
          if (Math.abs(p.x-b.x)<b.w/2 && Math.abs(p.y-b.y)<b.h/2){
            g.state.entered.push(b.n);
            SFX.click();
            const idx = g.state.entered.length-1;
            if (g.state.entered[idx] !== g.state.pin[idx]){ g.lose(); return; }
            if (g.state.entered.length === g.state.pin.length){ g.win(); return; }
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#12112b'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      if (g.state.phase === 'show' && t - g.state.showT > 1800){
        g.state.phase = 'input';
      }
      drawBigText(ctx, g.state.phase==='show'?'REMEMBER':'ENTER CODE', w/2, 40, 16, '#00ffe0');
      // pin display
      for (let i=0;i<g.state.pin.length;i++){
        const x = 80 + i*((w-160)/3);
        const y = 140;
        ctx.fillStyle = '#1a0844'; ctx.strokeStyle='#ffd400'; ctx.lineWidth=3;
        ctx.fillRect(x-32, y-32, 64, 64);
        ctx.strokeRect(x-32, y-32, 64, 64);
        if (g.state.phase === 'show'){
          drawBigText(ctx, String(g.state.pin[i]), x, y, 36, '#ffd400');
        } else {
          const entered = g.state.entered[i];
          drawBigText(ctx, entered !== undefined ? String(entered) : '_', x, y, 36, '#2eff9a');
        }
      }
      // keypad only in input phase
      if (g.state.phase === 'input'){
        for (const b of g.state.buttons){
          ctx.fillStyle = '#2a1066'; ctx.strokeStyle='#fff'; ctx.lineWidth=2;
          ctx.fillRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
          ctx.strokeRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
          drawBigText(ctx, String(b.n), b.x, b.y, 26, '#fff');
        }
      }
    }
  });

  // 6. STROOP - click color of text, not the word
  reg({
    name:'STROOP', prompt:'CLICK COLOR', duration:4000,
    setup(g){
      const colors = [
        { name:'RED', css:'#ff3344' },
        { name:'BLUE', css:'#3b82ff' },
        { name:'GREEN', css:'#2eff9a' },
        { name:'YELLOW', css:'#ffd400' },
      ];
      const textColor = C.pick(colors);
      let wordColor;
      do { wordColor = C.pick(colors); } while (wordColor.name === textColor.name);
      g.state.word = wordColor.name;
      g.state.textColor = textColor;
      const buttons = C.pick([colors, colors]).slice(0).sort(()=> Math.random()-0.5).map((c,i)=>({
        color: c,
        x: 80 + (i%2)*(g.w-160),
        y: g.h - 140 + Math.floor(i/2)*80,
        w: 130, h: 60
      }));
      g.state.buttons = buttons;
      g.onClick((p)=>{
        for (const b of buttons){
          if (Math.abs(p.x-b.x)<b.w/2 && Math.abs(p.y-b.y)<b.h/2){
            if (b.color.name === textColor.name) g.win();
            else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#001f22'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'CLICK THE COLOR', w/2, 50, 14, '#00ffe0');
      drawBigText(ctx, '(not what it says)', w/2, 75, 10, '#777');
      drawBigText(ctx, g.state.word, w/2, g.h/2 - 30, 64, g.state.textColor.css);
      for (const b of g.state.buttons){
        ctx.fillStyle = b.color.css;
        ctx.strokeStyle='#000'; ctx.lineWidth=3;
        ctx.fillRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        ctx.strokeRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
      }
    }
  });

  // 7. ALPHA - click next letter in alphabet
  reg({
    name:'ALPHA', prompt:'NEXT LETTER!', duration:3500,
    setup(g){
      const A = 'BCDEFGHIJKLMNOPQRSTUVWX'.split('');
      const letter = C.pick(A);
      g.state.given = letter;
      const answer = String.fromCharCode(letter.charCodeAt(0)+1);
      g.state.answer = answer;
      const choices = [answer];
      while (choices.length < 4){
        const c = String.fromCharCode(letter.charCodeAt(0) + (Math.floor(Math.random()*7)-3));
        if (!choices.includes(c) && c >= 'A' && c <= 'Z') choices.push(c);
      }
      const buttons = choices.sort(()=> Math.random()-0.5).map((c,i)=>({
        c, x: 80 + (i%2)*(g.w-160), y: g.h - 150 + Math.floor(i/2)*80, w: 130, h: 60
      }));
      g.state.buttons = buttons;
      g.onClick((p)=>{
        for (const b of buttons){
          if (Math.abs(p.x-b.x)<b.w/2 && Math.abs(p.y-b.y)<b.h/2){
            if (b.c === answer) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a001e'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'NEXT LETTER', w/2, 50, 20, '#00ffe0');
      drawBigText(ctx, g.state.given + '  →  ?', w/2, g.h/2 - 30, 52, '#ffd400');
      for (const b of g.state.buttons){
        ctx.fillStyle = '#2a0644'; ctx.strokeStyle='#ffd400'; ctx.lineWidth=3;
        ctx.fillRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        ctx.strokeRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        drawBigText(ctx, b.c, b.x, b.y, 34, '#fff');
      }
    }
  });

  // 8. MIRROR - type reversed word
  reg({
    name:'MIRROR', prompt:'TYPE REVERSED', duration:5000,
    setup(g){
      const words = ['CAT','DOG','BUG','FOX','ZAP','PIE'];
      const word = C.pick(words);
      g.state.given = word;
      g.state.need = word.split('').reverse().join('');
      g.state.typed = '';
      g.onAnyKey((e)=>{
        const k = (e.key||'').toUpperCase();
        if (k.length !== 1) return;
        g.state.typed += k;
        SFX.click();
        const progress = g.state.typed.length;
        if (g.state.typed !== g.state.need.substr(0, progress)){
          g.lose();
        } else if (g.state.typed === g.state.need) g.win();
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0f0a24'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'TYPE IT BACKWARDS', w/2, 50, 14, '#00ffe0');
      drawBigText(ctx, g.state.given, w/2, g.h/2 - 60, 56, '#ff4081');
      ctx.save();
      ctx.translate(w/2, g.h/2 - 60);
      ctx.scale(-1, 1);
      // ghost hint
      ctx.globalAlpha = 0.25;
      ctx.font = `bold 56px Press Start 2P, monospace`;
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(g.state.given, 0, 0);
      ctx.restore();
      drawBigText(ctx, g.state.typed + '_', w/2, g.h/2 + 60, 36, '#2eff9a');
    }
  });

  // 9. SPOT DIFFERENCE - two sprites side by side, click the odd one
  reg({
    name:'ODD CHAR', prompt:'WHICH IS ODD?', duration:3200,
    setup(g){
      const chA = C.randomBlockie(130);
      const chB = C.randomBlockie(130);
      const left = { ch: chA, x: g.w*0.28, y: g.h/2, correct: false };
      const right = { ch: chB, x: g.w*0.72, y: g.h/2, correct: true };
      if (Math.random() < 0.5){
        // Actually either could be "odd" — we'll say left is odd and right is twin-twin
        left.correct = true; right.correct = false;
        right.ch = chA;
      } else {
        left.correct = false; right.correct = true;
        left.ch = chB; // wait - we want only one odd
      }
      // Reset: top shows repeated correct choice twice, below show two, one same as top
      const twin = C.randomBlockie(100);
      const odd = C.randomBlockie(100);
      g.state.twin = twin; g.state.odd = odd;
      const pos = Math.random() < 0.5 ? 'LEFT' : 'RIGHT';
      g.state.oddPos = pos;
      g.onClick((p)=>{
        const leftHit = Math.abs(p.x - g.w*0.28) < 60 && Math.abs(p.y - g.h*0.65) < 60;
        const rightHit = Math.abs(p.x - g.w*0.72) < 60 && Math.abs(p.y - g.h*0.65) < 60;
        if (leftHit){ if (pos==='LEFT') g.win(); else g.lose(); }
        else if (rightHit){ if (pos==='RIGHT') g.win(); else g.lose(); }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#280018'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'FIND THE ODD', w/2, 50, 20, '#ffd400');
      // Top: show twin as reference
      ctx.drawImage(g.state.twin.baked, w/2 - 50, 90, 100, 100);
      drawBigText(ctx, '↑ THIS', w/2, 210, 10, '#00ffe0');
      // Bottom: left & right, one is odd
      const leftCh = g.state.oddPos === 'LEFT' ? g.state.odd : g.state.twin;
      const rightCh = g.state.oddPos === 'RIGHT' ? g.state.odd : g.state.twin;
      ctx.drawImage(leftCh.baked, w*0.28 - 60, h*0.65 - 60, 120, 120);
      ctx.drawImage(rightCh.baked, w*0.72 - 60, h*0.65 - 60, 120, 120);
    }
  });

  // 10. WHICH HAND
  reg({
    name:'WHICH HAND', prompt:'PICK A HAND', duration:3500,
    setup(g){
      g.state.correct = Math.random() < 0.5 ? 'LEFT' : 'RIGHT';
      g.state.revealed = false;
      g.state.pickedCorrect = null;
      g.onClick((p)=>{
        const leftHit = Math.abs(p.x - g.w*0.3) < 70 && Math.abs(p.y - g.h*0.55) < 70;
        const rightHit = Math.abs(p.x - g.w*0.7) < 70 && Math.abs(p.y - g.h*0.55) < 70;
        if (leftHit || rightHit){
          const picked = leftHit ? 'LEFT' : 'RIGHT';
          g.state.revealed = true;
          g.state.pickedCorrect = picked === g.state.correct;
          setTimeout(()=>{ if (g.state.pickedCorrect) g.win(); else g.lose(); }, 500);
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#1a050a'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'WHICH HAND?', w/2, 50, 24, '#ffd400');
      // Face emoji top
      C.drawEmoji(ctx, '🤔', w/2, 150, 90);
      // Left hand
      const showLeft = g.state.revealed && g.state.correct === 'LEFT';
      const showRight = g.state.revealed && g.state.correct === 'RIGHT';
      ctx.fillStyle = '#5b3010'; ctx.strokeStyle='#000'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.arc(w*0.3, h*0.55, 70, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(w*0.7, h*0.55, 70, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      if (showLeft) C.drawEmoji(ctx, '💎', w*0.3, h*0.55, 60);
      if (showRight) C.drawEmoji(ctx, '💎', w*0.7, h*0.55, 60);
      drawBigText(ctx, 'LEFT', w*0.3, h*0.8, 20, '#00ffe0');
      drawBigText(ctx, 'RIGHT', w*0.7, h*0.8, 20, '#00ffe0');
    }
  });

})();
