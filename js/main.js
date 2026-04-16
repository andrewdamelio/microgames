// Boot + menu wiring.
(function(){
  const $menu = document.getElementById('menu');
  const $start = document.getElementById('start-btn');
  const $retry = document.getElementById('retry-btn');
  const $gameover = document.getElementById('gameover');
  const $sound = document.getElementById('sound-toggle');
  const $mobile = document.getElementById('mobile-toggle');
  const $controls = document.getElementById('controls-row');
  const $tag = document.getElementById('menu-tag');

  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const savedMobile = localStorage.getItem('microblockies:mobile');
  const defaultMobile = savedMobile !== null ? savedMobile === '1' : isTouch;
  $mobile.checked = defaultMobile;
  window.MicroEngine.setMobile(defaultMobile);

  function refreshTag(){
    const total = window.MicroEngine.totalGames();
    const mobileN = window.MicroEngine.mobileCount();
    const prevBest = +localStorage.getItem('microblockies:best') || 0;
    const n = $mobile.checked ? mobileN : total;
    const bestLine = prevBest > 0 ? `<br>BEST: ${prevBest}` : '';
    $tag.innerHTML = `${n} MICROGAMES &middot; 2 LIVES${bestLine}`;
    // swap control hints for mobile
    if ($mobile.checked){
      $controls.innerHTML = '<span>TAP</span><span>DRAG</span><span>SWIPE</span><span>SURVIVE</span>';
    } else {
      $controls.innerHTML = '<span>CLICK</span><span>TYPE</span><span>DODGE</span><span>SURVIVE</span>';
    }
  }
  refreshTag();

  function begin(){
    SFX.setEnabled($sound.checked);
    window.MicroEngine.setMobile($mobile.checked);
    SFX.click();
    $menu.classList.add('hidden');
    $gameover.classList.add('hidden');
    window.MicroEngine.start();
  }

  $start.addEventListener('click', begin);
  $retry.addEventListener('click', ()=>{
    $gameover.classList.add('hidden');
    window.MicroEngine.setMobile($mobile.checked);
    window.MicroEngine.start();
  });
  $sound.addEventListener('change', ()=> SFX.setEnabled($sound.checked));
  $mobile.addEventListener('change', ()=>{
    localStorage.setItem('microblockies:mobile', $mobile.checked ? '1' : '0');
    window.MicroEngine.setMobile($mobile.checked);
    refreshTag();
  });

  // Keyboard shortcuts (disabled in mobile mode so on-screen kb doesn't pop up)
  window.addEventListener('keydown', (e)=>{
    if (!window.MicroEngine.state.running){
      if (e.key === 'Enter' || e.key === ' '){
        if (!$menu.classList.contains('hidden')){
          begin();
        } else if (!$gameover.classList.contains('hidden')){
          $gameover.classList.add('hidden');
          window.MicroEngine.start();
        }
      }
    }
  });

  console.log(`MicroBlockies ready — ${window.MicroEngine.totalGames()} total, ${window.MicroEngine.mobileCount()} mobile-friendly`);
})();
