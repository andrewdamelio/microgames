// Logic / puzzle / memory microgames.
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

  // 1. MATH - simple add
  reg({
    name:'MATH!', prompt:'SOLVE!', duration:4500,
    setup(g){
      const a = 1 + Math.floor(Math.random()*8);
      const b = 1 + Math.floor(Math.random()*6);
      const op = Math.random()<0.5 ? '+' : '-';
      const answer = op==='+' ? a+b : a-b;
      g.state.q = `${a} ${op} ${b} = ?`;
      g.state.answer = answer;
      const choices = [answer];
      while (choices.length < 4){
        const c = answer + (Math.floor(Math.random()*7) - 3);
        if (!choices.includes(c)) choices.push(c);
      }
      choices.sort(()=> Math.random()-0.5);
      g.state.choices = choices.map((v,i)=> ({
        v, x: 70 + (i%2)*(g.w-140), y: g.h/2 + 50 + Math.floor(i/2)*80, w:110, h:60
      }));
      g.onClick((p)=>{
        for (const c of g.state.choices){
          if (Math.abs(p.x-c.x) < c.w/2 && Math.abs(p.y-c.y) < c.h/2){
            if (c.v === answer) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0428'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, g.state.q, w/2, h/2 - 80, 44, '#ffd400');
      for (const c of g.state.choices){
        ctx.fillStyle = '#2a1070'; ctx.strokeStyle='#ffd400'; ctx.lineWidth=3;
        ctx.fillRect(c.x-c.w/2, c.y-c.h/2, c.w, c.h);
        ctx.strokeRect(c.x-c.w/2, c.y-c.h/2, c.w, c.h);
        drawBigText(ctx, String(c.v), c.x, c.y, 28, '#fff');
      }
    }
  });

  // 2. BIGGER?
  reg({
    name:'BIGGER?', prompt:'PICK BIGGER!', duration:3000,
    setup(g){
      const a = 1 + Math.floor(Math.random()*99);
      let b = 1 + Math.floor(Math.random()*99);
      while (b === a) b = 1 + Math.floor(Math.random()*99);
      g.state.a = a; g.state.b = b;
      g.state.max = Math.max(a,b);
      g.state.leftBox = { x: g.w*0.25, y: g.h/2, w: 140, h: 140, v: a };
      g.state.rightBox = { x: g.w*0.75, y: g.h/2, w: 140, h: 140, v: b };
      g.onClick((p)=>{
        const hit = (box)=> Math.abs(p.x-box.x) < box.w/2 && Math.abs(p.y-box.y) < box.h/2;
        if (hit(g.state.leftBox)){
          if (a > b) g.win(); else g.lose();
        } else if (hit(g.state.rightBox)){
          if (b > a) g.win(); else g.lose();
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#140428'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'BIGGER!', w/2, 60, 28, '#ffd400');
      for (const b of [g.state.leftBox, g.state.rightBox]){
        ctx.fillStyle = '#1a0848'; ctx.strokeStyle='#ffd400'; ctx.lineWidth=4;
        ctx.fillRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        ctx.strokeRect(b.x-b.w/2, b.y-b.h/2, b.w, b.h);
        drawBigText(ctx, String(b.v), b.x, b.y, 46, '#fff');
      }
    }
  });

  // 3. MEMORY - repeat sequence
  reg({
    name:'REPEAT', prompt:'REPEAT IT!', duration:6000,
    setup(g){
      g.state.seq = [];
      const N = 3;
      for (let i=0;i<N;i++) g.state.seq.push(Math.floor(Math.random()*4));
      g.state.phase = 'show'; // show -> input
      g.state.showIdx = 0;
      g.state.showTime = performance.now();
      g.state.inputIdx = 0;
      g.state.flashPad = -1;
      const pads = [
        { x: g.w*0.32, y: g.h*0.38, color:'#ff3344' },
        { x: g.w*0.68, y: g.h*0.38, color:'#2eff9a' },
        { x: g.w*0.32, y: g.h*0.64, color:'#ffd400' },
        { x: g.w*0.68, y: g.h*0.64, color:'#00ffe0' },
      ];
      g.state.pads = pads;
      g.onClick((p)=>{
        if (g.state.phase !== 'input') return;
        for (let i=0;i<pads.length;i++){
          const pad = pads[i];
          if (Math.abs(p.x-pad.x) < 80 && Math.abs(p.y-pad.y) < 80){
            g.state.flashPad = i;
            g.state.flashTime = performance.now();
            SFX.click();
            if (i === g.state.seq[g.state.inputIdx]){
              g.state.inputIdx++;
              if (g.state.inputIdx >= g.state.seq.length) g.win();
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
      ctx.fillStyle = '#060010'; ctx.fillRect(0,0,w,h);
      const t = performance.now();
      // Handle show phase
      if (g.state.phase === 'show'){
        const interval = 500;
        if (t - g.state.showTime > interval){
          g.state.showIdx++;
          g.state.showTime = t;
          if (g.state.showIdx >= g.state.seq.length * 2){
            g.state.phase = 'input';
          }
        }
      }
      // determine which pad is flashing (show phase or recent input)
      let flashIdx = -1;
      if (g.state.phase === 'show'){
        // Flash on even ticks, off on odd
        if (g.state.showIdx % 2 === 0 && g.state.showIdx < g.state.seq.length*2){
          flashIdx = g.state.seq[Math.floor(g.state.showIdx/2)];
        }
      } else {
        if (t - g.state.flashTime < 150) flashIdx = g.state.flashPad;
      }
      drawBigText(ctx, g.state.phase==='show'?'WATCH':'REPEAT', w/2, 60, 24, '#ffd400');

      for (let i=0;i<g.state.pads.length;i++){
        const pad = g.state.pads[i];
        ctx.fillStyle = flashIdx === i ? pad.color : '#000';
        ctx.strokeStyle = pad.color; ctx.lineWidth = 5;
        ctx.fillRect(pad.x-75, pad.y-75, 150, 150);
        ctx.strokeRect(pad.x-75, pad.y-75, 150, 150);
      }
    }
  });

  // 4. ODD NUMBER
  reg({
    name:'EVEN/ODD', prompt:'', duration:3200,
    setup(g){
      const want = Math.random()<0.5 ? 'EVEN' : 'ODD';
      this.prompt = 'PICK ' + want;
      g.state.want = want;
      const nums = [];
      while (nums.length < 4){
        const v = 1 + Math.floor(Math.random()*50);
        const isEven = v%2===0;
        if ((want==='EVEN' && isEven) || (want==='ODD' && !isEven)){
          if (!nums.some(n=>n.v===v && n.correct)) nums.push({v, correct:true});
        } else {
          if (!nums.some(n=>n.v===v && !n.correct)) nums.push({v, correct:false});
        }
      }
      // ensure 1 correct
      if (!nums.some(n=>n.correct)){
        nums[0] = { v: want==='EVEN' ? 2 : 3, correct:true };
      }
      nums.sort(()=> Math.random()-0.5);
      g.state.nums = nums.map((n,i)=>({
        ...n,
        x: 70 + (i%2)*(g.w-140),
        y: g.h/2 + Math.floor(i/2)*80 - 40,
        w: 110, h: 60
      }));
      g.state.wantDisp = want;
      g.onClick((p)=>{
        for (const n of g.state.nums){
          if (Math.abs(p.x-n.x)<n.w/2 && Math.abs(p.y-n.y)<n.h/2){
            if (n.correct) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#28041c'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'PICK ' + g.state.wantDisp, w/2, 70, 28, '#ffd400');
      for (const n of g.state.nums){
        ctx.fillStyle = '#4a0830'; ctx.strokeStyle='#ffd400'; ctx.lineWidth=3;
        ctx.fillRect(n.x-n.w/2, n.y-n.h/2, n.w, n.h);
        ctx.strokeRect(n.x-n.w/2, n.y-n.h/2, n.w, n.h);
        drawBigText(ctx, String(n.v), n.x, n.y, 30, '#fff');
      }
    }
  });

  // 5. ORDER BY SIZE
  reg({
    name:'SMALLEST', prompt:'PICK SMALLEST', duration:3000,
    setup(g){
      const ch = C.randomEmoji();
      const sizes = [40, 60, 80, 100];
      const smallest = Math.min(...sizes);
      const items = [];
      for (let i=0;i<sizes.length;i++){
        items.push({
          x: 80 + i*((g.w-160)/(sizes.length-1)),
          y: g.h/2,
          size: sizes[i],
          isSmallest: sizes[i] === smallest
        });
      }
      items.sort(()=> Math.random()-0.5);
      for (let i=0;i<items.length;i++){
        items[i].x = 80 + i*((g.w-160)/(items.length-1));
      }
      g.state.items = items;
      g.state.ch = ch;
      g.onClick((p)=>{
        for (const it of g.state.items){
          const r = it.size/2;
          if (Math.abs(p.x-it.x) < r && Math.abs(p.y-it.y) < r){
            if (it.isSmallest) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#20030a'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, 'SMALLEST!', w/2, 60, 22, '#ffd400');
      for (const it of g.state.items){
        C.drawCharacter(ctx, g.state.ch, it.x, it.y, it.size);
      }
    }
  });

  // 6. TRUE/FALSE
  reg({
    name:'T or F', prompt:'TRUE OR FALSE', duration:3500,
    setup(g){
      const facts = [
        ['2 + 2 = 4', true],
        ['5 > 10', false],
        ['PIG FLIES', false],
        ['1 + 1 = 2', true],
        ['FIRE IS COLD', false],
        ['SUN IS HOT', true],
        ['FISH FLY', false],
        ['3 < 7', true],
        ['10 * 2 = 22', false],
        ['3 * 3 = 9', true],
      ];
      const f = C.pick(facts);
      g.state.text = f[0];
      g.state.answer = f[1];
      g.state.T = { x: g.w*0.28, y: g.h*0.75, w: 140, h: 80, val: true };
      g.state.F = { x: g.w*0.72, y: g.h*0.75, w: 140, h: 80, val: false };
      g.onClick((p)=>{
        for (const b of [g.state.T, g.state.F]){
          if (Math.abs(p.x-b.x)<b.w/2 && Math.abs(p.y-b.y)<b.h/2){
            if (b.val === g.state.answer) g.win(); else g.lose();
            break;
          }
        }
      });
    },
    tick(g){
      const { ctx, w, h } = g;
      ctx.fillStyle = '#0a0a36'; ctx.fillRect(0,0,w,h);
      drawBigText(ctx, g.state.text, w/2, g.h/2 - 60, 28, '#ffd400');
      ctx.fillStyle = '#2eff9a'; ctx.fillRect(g.state.T.x - 70, g.state.T.y - 40, 140, 80);
      ctx.fillStyle = '#ff3344'; ctx.fillRect(g.state.F.x - 70, g.state.F.y - 40, 140, 80);
      drawBigText(ctx, 'TRUE',  g.state.T.x, g.state.T.y, 26, '#000');
      drawBigText(ctx, 'FALSE', g.state.F.x, g.state.F.y, 26, '#000');
    }
  });

})();
