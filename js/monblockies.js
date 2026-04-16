// MonBlockies — pure-JS port of monblockies.ts (no types, same output).
// Exposes window.MonBlockies with generate() + drawToCanvas() helpers.

(function(){
  const BG=0, OUTLINE=1, BODY=2, HI=3, EYE=4, MARK=5, EYE_SHINE=6;

  const _pN = 'Scarlet Ember Tangerine Inferno Canary Blight Chartreuse Violet Peach Blush Spring Sapphire Honey Depths Frost Abyss Indigo Turquoise Void Maroon Orchid Teal Coral Azure Crimson Fern Forest Wine Rust Iron Dusk Lichen Peat Slate Tallow Jade Foam Olive Lavender Bronze Rose Ash Pitch Obsidian Steel Cobalt Ivory Snow'.split(' ');
  const _pH = '0c0404f04848d01010ff3030a0ffe08008080c0604e07050d03808ff6030a0fff0901c04'
    + '0c0804e8b030c09010f8c82890c0ff7850100c0804e0a048d87000ffb020a0ffff904800'
    + '0c0c04e0e040c8c000f8f020a0c8ff7870000a0a04c8d048889000c8e010a0d8ff505800'
    + '080c0480e83858c01890f048d0a0ff30701008040c9858e06828c0a868f0d8ffa0401080'
    + '0c0806e8a878c87848f8b888a0e8ff8048300c0408e86088c83060f87898a0ffd0802040'
    + '060c0868f89838d87080ffa8ffc0e828a05004040a4090e01068c058a8f0f8c8a0084880'
    + '0c0a04d8b848a88818f0d050a0c8ff68501002060828889808586838a0b0f0b8c8023848'
    + '060a1078c8f840a0e090d8fffff0c02080c00203083048a00c28702040a8d0c8a0041040'
    + '0305104840b82018a03830d0e0f0a0100860040a0a40c8c808a0a050e8e8f8c0a0046060'
    + '06030a6038a03810705828a8c8f0a02008500a0404a85858802828c86868a0f0e0501818'
    + '0a040ad040d0a010a8d030d8c0ffc0600868040c0830d09810a87048e8a8ffa0c0086040'
    + '0c0608f888c0e048a0ffa0d0c0ffd0a8287804080c28a8e00878b840c0f8ffd0a0044068'
    + '080303a03848801020c02838a0e8d0500010080c0498e85070c028b0f860c0a0ff488010'
    + '030804308048185028409858f8c0d80c3018080306904068602040a85078c0f8d8401028'
    + '0a0705c07e598f4114d2692dbef4ec59290d05080a6a98af395a6a668899f4bec7243842'
    + '09060a9c6cac6e467c9a78a5e6f4be4c3055070a0585b861486a2f759d58c2bef42b3f1c'
    + '090608a5739557384d8d5e7dc7f4be32202c05070a6886b131445e5b718ff4c2be1c2736'
    + '0a0906aca26c766d42a19972bee2f44e492c050a0961b89e33715e5ca38ef4bee920463b'
    + '05090968a8a83a787868a0a0f4c8c820484808080aa0a868707840b8c078c8b8f8484820'
    + '08050a8c68b17a53a2a895bbf4f4be5c3e790a0806a08058705030b89068b8e8f0483020'
    + '0a0608c89098986070d8a0a8c0f0d8684048080808989898505050787878e0e0e0303030'
    + '040606708888283838486060a0f0e8141c1c0404106878b81c285838488090b0ff101830'
    + '06080a7090a84a60708aacb8f8d8c030404804040c4878e81850c85890f8f8e0a00c3080'
    + '0c0c0ab0b098c8c8a8e8e8d880c8ff909078080a0cc8d8e8a8c0d8e0f0fff8d8987898b0';

  const _pK = ['bg','outline','body','hi','eye','mark'];
  const PALETTES = new Array(_pN.length);
  for (let i=0,o=0; i<_pN.length; i++, o+=36){
    const p={ name:_pN[i], _rgb:new Array(7) };
    for (let j=0;j<6;j++){
      const h=_pH.substr(o+j*6,6);
      const v=parseInt(h,16);
      p[_pK[j]]='#'+h;
      p._rgb[j]=[(v>>16)&0xff,(v>>8)&0xff,v&0xff];
    }
    p._rgb[6]=[255,255,255];
    PALETTES[i]=p;
  }

  function hashStr(s){
    let h=0xdeadbeef;
    for (let i=0;i<s.length;i++){
      h=Math.imul(h^s.charCodeAt(i),0x9e3779b9);
      h=(h<<13)|(h>>>19);
    }
    return h>>>0;
  }
  function makeRng(addr){
    let s=hashStr(addr);
    return function(){
      s^=s<<13; s^=s>>>17; s^=s<<5;
      return (s>>>0)/0xffffffff;
    };
  }
  function smoothstep(t){ return t*t*(3-2*t); }

  const _cache=new Map();
  const MAX_CACHE=200;

  function generate(addr, paletteIdx){
    const key=addr+':'+(paletteIdx==null?'auto':paletteIdx);
    if (_cache.has(key)) return _cache.get(key);
    const G=16;
    const rng=makeRng(addr);
    const palRng=rng();
    const pal=(paletteIdx!=null)?PALETTES[paletteIdx]:PALETTES[Math.floor(palRng*PALETTES.length)];
    const cx=(G-1)/2, cy=(G-1)/2;
    const PROF=32;
    const base=new Float32Array(PROF);
    for (let k=0;k<PROF;k++) base[k]=rng();
    const smoothed=new Float32Array(PROF);
    for (let k=0;k<PROF;k++){
      smoothed[k]=(base[(k-1+PROF)%PROF]+base[k]*2+base[(k+1)%PROF])/4;
    }
    const spiky=rng()>0.45;
    const numSpikes=spiky?3+Math.floor(rng()*5):0;
    const spikeAmp=0.25+rng()*0.35;
    const spikePhase=rng()*Math.PI*2;
    const baseR=(G/2)*(0.78+rng()*0.16);
    const scaleX=0.75+rng()*0.40;
    const scaleY=0.85+rng()*0.30;
    const offX=(rng()-0.5)*G*0.12;
    const offY=(rng()-0.5)*G*0.10;
    const ASTEPS=256;
    const radiusLut=new Float32Array(ASTEPS);
    for (let a=0;a<ASTEPS;a++){
      const theta=(a/ASTEPS)*2*Math.PI-Math.PI;
      const t=(((theta/(2*Math.PI))%1)+1)%1;
      const fi=t*PROF;
      const i0=Math.floor(fi)%PROF, i1=(i0+1)%PROF;
      const sf=smoothstep(fi-Math.floor(fi));
      const blob=smoothed[i0]*(1-sf)+smoothed[i1]*sf;
      const spike=spiky?Math.pow(Math.max(0,Math.cos(theta*numSpikes/2+spikePhase)),3):0;
      radiusLut[a]=baseR*(0.72+blob*0.28+spike*spikeAmp);
    }
    const NW=5,NH=5;
    const detailGrid=new Float32Array(NW*NH);
    const markGrid=new Float32Array(NW*NH);
    for (let n=0;n<NW*NH;n++){ detailGrid[n]=rng(); markGrid[n]=rng(); }
    const hiThresh=0.58+rng()*0.16;
    const markThresh=0.52+rng()*0.18;
    const hasMarkings=rng()>0.40;
    const gxLut=new Float32Array(G);
    const gyLut=new Float32Array(G);
    for (let lp=0;lp<G;lp++){
      gxLut[lp]=(lp/(G-1))*(NW-1);
      gyLut[lp]=(lp/(G-1))*(NH-1);
    }
    const radiusSqMap=new Float32Array(G*G);
    for (let ry=0; ry<G; ry++){
      for (let rx=0; rx<G; rx++){
        const dx=(rx-cx-offX)/scaleX, dy=(ry-cy-offY)/scaleY;
        const th=Math.atan2(dy,dx);
        const ai=((((th+Math.PI)/(2*Math.PI))*ASTEPS)|0)%ASTEPS;
        radiusSqMap[ry*G+rx]=radiusLut[ai]*radiusLut[ai];
      }
    }
    const raw=new Uint8Array(G*G);
    for (let y=0;y<G;y++){
      const gy=gyLut[y];
      const y0=Math.min(Math.floor(gy),NH-2);
      const fy=smoothstep(gy-y0);
      const y0w=y0*NW, y1w=(y0+1)*NW;
      for (let x=0;x<G;x++){
        const dx=(x-cx-offX)/scaleX, dy=(y-cy-offY)/scaleY;
        const idx=y*G+x;
        if (dx*dx+dy*dy>radiusSqMap[idx]) continue;
        const gx=gxLut[x];
        const x0=Math.min(Math.floor(gx),NW-2);
        const fx=smoothstep(gx-x0);
        const dv=detailGrid[y0w+x0]*(1-fx)*(1-fy)+detailGrid[y0w+x0+1]*fx*(1-fy)
          + detailGrid[y1w+x0]*(1-fx)*fy + detailGrid[y1w+x0+1]*fx*fy;
        if (hasMarkings){
          const mv=markGrid[y0w+x0]*(1-fx)*(1-fy)+markGrid[y0w+x0+1]*fx*(1-fy)
            + markGrid[y1w+x0]*(1-fx)*fy + markGrid[y1w+x0+1]*fx*fy;
          if (mv>markThresh){ raw[idx]=3; continue; }
        }
        if (dv>hiThresh){ raw[idx]=2; continue; }
        raw[idx]=1;
      }
    }
    const pixels=new Uint8Array(G*G);
    for (let cy2=0;cy2<G;cy2++){
      for (let cx2=0;cx2<G;cx2++){
        const idx=cy2*G+cx2;
        if (raw[idx]===0) continue;
        const edge = (cx2>0 && raw[idx-1]===0)
          || (cx2<G-1 && raw[idx+1]===0)
          || (cy2>0 && raw[idx-G]===0)
          || (cy2<G-1 && raw[idx+G]===0);
        if (edge){ pixels[idx]=OUTLINE; continue; }
        if (raw[idx]===3){ pixels[idx]=MARK; continue; }
        if (raw[idx]===2){ pixels[idx]=HI; continue; }
        pixels[idx]=BODY;
      }
    }
    const eyeCount=rng()<0.25?1:2;
    const topCut=Math.floor(G*0.62);
    const rowCounts=new Uint8Array(topCut);
    const rowFirst=new Uint8Array(topCut);
    const rowLast=new Uint8Array(topCut);
    for (let r=0;r<topCut;r++) rowFirst[r]=255;
    for (let ey=1; ey<topCut; ey++){
      for (let ex=1; ex<G-1; ex++){
        const v=pixels[ey*G+ex];
        if (v===BODY||v===HI||v===MARK){
          rowCounts[ey]++;
          if (ex<rowFirst[ey]) rowFirst[ey]=ex;
          if (ex>rowLast[ey]) rowLast[ey]=ex;
        }
      }
    }
    let bestRow=-1, bestCount=0;
    for (let br=1;br<topCut;br++){
      if (rowCounts[br]>bestCount){ bestCount=rowCounts[br]; bestRow=br; }
    }
    if (bestRow>0 && bestCount>=(eyeCount===1?1:3)){
      const span=rowLast[bestRow]-rowFirst[bestRow];
      const eyePxs=eyeCount===1
        ? [rowFirst[bestRow]+Math.floor(span/2)]
        : [rowFirst[bestRow]+Math.floor(span*0.28),
           rowFirst[bestRow]+Math.floor(span*0.72)];
      const yDrift=eyeCount===2?Math.floor(rng()*3)-1:0;
      for (let ei=0; ei<eyePxs.length; ei++){
        const epx=eyePxs[ei];
        const erow=Math.min(G-1,Math.max(0,bestRow+(ei===1?yDrift:0)));
        const eidx=erow*G+epx;
        if (pixels[eidx]>=BODY){
          pixels[eidx]=EYE;
          const s1=(erow>0 && epx<G-1)?(erow-1)*G+(epx+1):-1;
          const s2=(erow>0)?(erow-1)*G+epx:-1;
          if (s1>=0 && pixels[s1]>=BODY) pixels[s1]=EYE_SHINE;
          else if (s2>=0 && pixels[s2]>=BODY) pixels[s2]=EYE_SHINE;
        }
      }
    }
    const result={ pixels, pal, G };
    if (_cache.size>=MAX_CACHE){
      _cache.delete(_cache.keys().next().value);
    }
    _cache.set(key,result);
    return result;
  }

  function seedFromIndex(index, namespace){
    namespace = namespace || 'monblocky';
    return namespace+'-'+index.toString(36).padStart(6,'0');
  }

  /**
   * Draw a monblockie sprite to a canvas context.
   * opts: { bg: boolean (default false - transparent bg) }
   */
  function drawToCanvas(ctx, sprite, px, py, size, opts){
    opts = opts || {};
    const G = sprite.G;
    const pal = sprite.pal;
    const pix = sprite.pixels;
    const cell = size / G;
    if (opts.bg){
      ctx.fillStyle = pal.bg;
      ctx.fillRect(px, py, size, size);
    }
    for (let y=0; y<G; y++){
      for (let x=0; x<G; x++){
        const v = pix[y*G+x];
        if (v === 0) continue;
        let color;
        switch(v){
          case 1: color = pal.outline; break;
          case 2: color = pal.body; break;
          case 3: color = pal.hi; break;
          case 4: color = pal.eye; break;
          case 5: color = pal.mark; break;
          case 6: color = '#ffffff'; break;
          default: continue;
        }
        ctx.fillStyle = color;
        ctx.fillRect(
          Math.floor(px + x*cell),
          Math.floor(py + y*cell),
          Math.ceil(cell)+1,
          Math.ceil(cell)+1
        );
      }
    }
  }

  /** Render to a small pre-baked offscreen canvas (faster to redraw many times). */
  function toBakedCanvas(sprite, size){
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    drawToCanvas(c.getContext('2d'), sprite, 0, 0, size);
    return c;
  }

  window.MonBlockies = {
    PALETTES, generate, seedFromIndex, drawToCanvas, toBakedCanvas
  };
})();
