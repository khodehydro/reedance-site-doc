/* ============================================================
   Lunio — client interactions
   ============================================================ */
(function(){
  'use strict';

  // ---------- Bottom player state ----------
  const pPlayBtn  = document.getElementById('pPlayBtn');
  const pTitle    = document.getElementById('pTitle');
  const pAuthor   = document.getElementById('pAuthor');
  const pCur      = document.getElementById('pCur');
  const pDur      = document.getElementById('pDur');
  const pFill     = document.getElementById('pFill');
  const pBar      = document.getElementById('pBar');
  const body      = document.body;

  let playing = false;
  let curSeconds = 0;
  const durSeconds = 192; // 3:12

  function fmt(s){
    s = Math.max(0, Math.floor(s));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + String(r).padStart(2,'0');
  }

  function tick(){
    curSeconds += 0.5;
    if(curSeconds > durSeconds) curSeconds = durSeconds;
    pCur.textContent = fmt(curSeconds);
    const pct = (curSeconds / durSeconds) * 100;
    pFill.style.width = pct + '%';
  }
  let tickTimer = null;

  function togglePlay(){
    playing = !playing;
    pPlayBtn.innerHTML = playing ? '⏸' : '▶';
    if(playing){
      pPlayBtn.classList.add('playing');
      tickTimer = setInterval(tick, 500);
      body.classList.add('has-player');
    } else {
      pPlayBtn.classList.remove('playing');
      clearInterval(tickTimer);
    }
  }
  if(pPlayBtn) pPlayBtn.addEventListener('click', togglePlay);

  // progress bar click
  if(pBar){
    pBar.addEventListener('click', function(e){
      const rect = pBar.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
      pFill.style.width = pct + '%';
      curSeconds = (pct / 100) * durSeconds;
      pCur.textContent = fmt(curSeconds);
    });
  }



  // ---------- Album cards: play on click ----------
  document.querySelectorAll('.album-card').forEach(function(card){
    card.addEventListener('click', function(e){
      e.preventDefault();
      const title = card.querySelector('.album-title').textContent;
      const artist = card.querySelector('.album-artist').textContent;
      if(pTitle) pTitle.textContent = title;
      if(pAuthor) pAuthor.textContent = artist;
      curSeconds = 0;
      pCur.textContent = '0:00';
      pFill.style.width = '0%';
      if(!playing) togglePlay();
      body.classList.add('has-player');
    });
  });

  // ---------- Search ----------
  const searchInput = document.querySelector('.search input');
  if(searchInput){
    searchInput.addEventListener('focus', function(){
      searchInput.parentElement.classList.add('focused');
    });
    searchInput.addEventListener('blur', function(){
      searchInput.parentElement.classList.remove('focused');
    });
  }

  // ---------- Sidebar active state ----------
  document.querySelectorAll('.sidebar .nav-item').forEach(function(item){
    item.addEventListener('click', function(e){
      // only prevent default for non-logout demo items
      document.querySelectorAll('.sidebar .nav-item.active').forEach(function(a){
        a.classList.remove('active');
      });
      item.classList.add('active');
    });
  });

  // ---------- Like buttons ----------
  document.querySelectorAll('.ctrl-btn.liked, .ctrl-btn[aria-label="Like"]').forEach(function(btn){
    btn.addEventListener('click', function(){
      btn.classList.toggle('liked-active');
      const svg = btn.querySelector('svg');
      if(btn.classList.contains('liked-active')){
        svg.setAttribute('stroke','#ff1a1a');
      } else {
        svg.setAttribute('stroke','#1f2937');
      }
    });
  });

})();
