// Character variety: monblockies + emoji + simple shapes + named personalities.
(function(){
  const NAMES = [
    'WAFFLE','CHONK','PIXEL','ZORP','NOODLE','BLORB','SNACK','BUBBA',
    'KIWI','ZAP','GOOP','MOCHI','TOAST','NYX','FUZZ','PEBBLE','PUMPKIN',
    'BANDIT','SNIBB','GLOOP','TACO','PLONK','WOBBLE','SPRITE','YEET',
    'FLARP','SQUISH','ZOINK','RUBY','OPAL','ONYX','CLOUD','MELON'
  ];

  const EMOJI_POOL = [
    '👾','🤖','👽','👻','🎃','🐸','🦄','🐙','🦑','🐞','🌮','🍕','🍩',
    '🌭','🚀','⭐','🌈','🔥','💎','⚡','💀','🎲','🎯','🪐','🌙','☀️',
    '🍄','🧟','🦖','🐧','🦊','🐵','🐶','🐱','🐔','🦀','🐡','🌵','🦴',
    '🧠','👁️','👁️‍🗨️','🎩','👑','🛸','💣','🧃','🍉','🍔','🍟','🪩'
  ];

  function rand(min, max){ return Math.random()*(max-min)+min; }
  function randInt(min, max){ return Math.floor(rand(min, max+1)); }
  function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

  // Pre-generate a roster so game can cache them
  const roster = [];
  function buildRoster(count){
    for (let i=0; i<count; i++){
      const seed = MonBlockies.seedFromIndex(i*7 + 101, 'micro');
      const sprite = MonBlockies.generate(seed);
      roster.push({
        kind:'blockie',
        seed,
        sprite,
        name: pick(NAMES) + (Math.random()<0.2 ? ' '+randInt(2,99) : '')
      });
    }
  }
  buildRoster(40);

  function randomBlockie(size){
    const entry = pick(roster);
    return {
      kind:'blockie',
      sprite: entry.sprite,
      baked: MonBlockies.toBakedCanvas(entry.sprite, size || 64),
      size: size || 64,
      name: entry.name
    };
  }

  function randomEmoji(){
    return { kind:'emoji', glyph: pick(EMOJI_POOL), name: pick(NAMES) };
  }

  function drawEmoji(ctx, glyph, x, y, size){
    ctx.save();
    ctx.font = `${size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, x, y);
    ctx.restore();
  }

  function drawCharacter(ctx, ch, x, y, size){
    if (ch.kind === 'blockie'){
      MonBlockies.drawToCanvas(ctx, ch.sprite, x - size/2, y - size/2, size);
    } else if (ch.kind === 'emoji'){
      drawEmoji(ctx, ch.glyph, x, y, size);
    } else if (ch.kind === 'shape'){
      drawShape(ctx, ch, x, y, size);
    }
  }

  function randomShape(){
    return {
      kind:'shape',
      shape: pick(['circle','square','triangle','star','diamond','heart']),
      color: pick(['#ff4081','#ffd400','#00ffe0','#2eff9a','#ff6a00','#b84dff','#ffffff'])
    };
  }

  function drawShape(ctx, ch, x, y, size){
    const s = size/2;
    ctx.save();
    ctx.fillStyle = ch.color;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    switch(ch.shape){
      case 'circle': ctx.arc(x, y, s, 0, Math.PI*2); break;
      case 'square': ctx.rect(x-s, y-s, size, size); break;
      case 'triangle':
        ctx.moveTo(x, y-s);
        ctx.lineTo(x+s, y+s);
        ctx.lineTo(x-s, y+s); ctx.closePath(); break;
      case 'diamond':
        ctx.moveTo(x, y-s); ctx.lineTo(x+s, y);
        ctx.lineTo(x, y+s); ctx.lineTo(x-s, y); ctx.closePath(); break;
      case 'star': {
        const spikes = 5;
        for (let i=0;i<spikes*2;i++){
          const r = i%2===0 ? s : s*0.45;
          const a = (Math.PI/spikes)*i - Math.PI/2;
          const px = x + Math.cos(a)*r, py = y + Math.sin(a)*r;
          if (i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
        }
        ctx.closePath(); break;
      }
      case 'heart': {
        const t = s;
        ctx.moveTo(x, y + t*0.3);
        ctx.bezierCurveTo(x, y - t*0.3, x - t, y - t*0.3, x - t, y + t*0.1);
        ctx.bezierCurveTo(x - t, y + t*0.5, x, y + t, x, y + t);
        ctx.bezierCurveTo(x, y + t, x + t, y + t*0.5, x + t, y + t*0.1);
        ctx.bezierCurveTo(x + t, y - t*0.3, x, y - t*0.3, x, y + t*0.3);
        break;
      }
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function randomChar(){
    const r = Math.random();
    if (r < 0.55) return randomBlockie(80);
    if (r < 0.85) return randomEmoji();
    return randomShape();
  }

  window.Characters = {
    NAMES, EMOJI_POOL, rand, randInt, pick,
    randomBlockie, randomEmoji, randomShape, randomChar,
    drawCharacter, drawEmoji, drawShape, roster
  };
})();
