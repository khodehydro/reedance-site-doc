/* چکیدا clone v1 — client interactions */
(function(){
  "use strict";
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => [...el.querySelectorAll(s)];

  /* ---------- helpers ---------- */
  function toast(msg){
    let t = $(".toast");
    if(!t){ t = document.createElement("div"); t.className="toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove("show"), 2600);
  }
  function getFavs(){ try{ return JSON.parse(localStorage.getItem("chekida_favs")||"[]"); }catch(e){ return []; } }
  function setFavs(a){ localStorage.setItem("chekida_favs", JSON.stringify(a)); updateFavBadge(); }
  function updateFavBadge(){
    const b = $(".fav-badge"); if(b) b.textContent = getFavs().length;
  }
  function toggleFav(slug, btn){
    let favs = getFavs();
    const i = favs.indexOf(slug);
    if(i>=0){ favs.splice(i,1); toast("از علاقه‌مندی‌ها حذف شد"); }
    else{ favs.push(slug); toast("به علاقه‌مندی‌ها اضافه شد"); }
    setFavs(favs);
    if(btn){ btn.classList.toggle("active", favs.includes(slug)); btn.textContent = favs.includes(slug) ? "♥ در علاقه‌مندی‌ها" : "♡ علاقه‌مندی‌ها"; }
  }

  /* ---------- search ---------- */
  const searchInput = $("#searchInput");
  const searchResults = $("#searchResults");
  let allBooks = [];
  try{ allBooks = JSON.parse($("#books-data").textContent || "[]"); }catch(e){ allBooks = []; }
  function runSearch(q){
    q = (q||"").trim();
    if(!searchResults) return;
    if(!q){ searchResults.classList.remove("open"); return; }
    const hits = allBooks.filter(b => b.title.includes(q) || b.author.includes(q) || b.tagline.includes(q)).slice(0,8);
    const base = document.body.dataset.base || "";
    let html = `<div class="sr-head">نویسندگان و کتاب‌ها — «${q}»</div>`;
    if(!hits.length){
      html += `<div class="empty">نتیجه‌ای پیدا نشد</div>`;
    } else {
      html += hits.map(b=>`<a href="${base}/summary/${b.slug}/"><span>${b.title}</span><small style="color:var(--muted)">${b.author}</small></a>`).join("");
      html += `<a href="${base}/categories/?q=${encodeURIComponent(q)}" style="color:var(--brand);font-weight:800">نمایش همه نتایج</a>`;
    }
    searchResults.innerHTML = html;
    searchResults.classList.add("open");
  }
  if(searchInput){
    searchInput.addEventListener("input", e=>runSearch(e.target.value));
    searchInput.addEventListener("focus", e=>runSearch(e.target.value));
    document.addEventListener("click", e=>{
      if(searchResults && !e.target.closest(".searchbox")) searchResults.classList.remove("open");
    });
  }

  /* ---------- carousels ---------- */
  $$("[data-rail]").forEach(rail=>{
    const id = rail.dataset.rail;
    const prev = $(`[data-prev="${id}"]`), next = $(`[data-next="${id}"]`);
    const step = ()=> Math.max(rail.clientWidth*0.8, 300);
    if(prev) prev.addEventListener("click", ()=> rail.scrollBy({left: step(), behavior:"smooth"}));
    if(next) next.addEventListener("click", ()=> rail.scrollBy({left: -step(), behavior:"smooth"}));
  });

  /* ---------- favorites ---------- */
  $$("[data-fav]").forEach(btn=>{
    const slug = btn.dataset.fav;
    const active = getFavs().includes(slug);
    if(active){ btn.classList.add("active"); btn.textContent = "♥ در علاقه‌مندی‌ها"; }
    btn.addEventListener("click", ()=>toggleFav(slug, btn));
  });
  updateFavBadge();

  /* ---------- modals ---------- */
  function openModal(id){ const m = $("#"+id); if(m) m.classList.add("open"); }
  function closeModal(m){ m.classList.remove("open"); }
  $$("[data-open-modal]").forEach(b=> b.addEventListener("click", ()=>openModal(b.dataset.openModal)));
  $$(".modal-back").forEach(m=>{
    m.addEventListener("click", e=>{ if(e.target===m) closeModal(m); });
    $$(".close-x", m).forEach(x=> x.addEventListener("click", ()=>closeModal(m)));
    $$("[data-close-modal]", m).forEach(x=> x.addEventListener("click", ()=>closeModal(m)));
  });
  document.addEventListener("keydown", e=>{ if(e.key==="Escape") $$(".modal-back.open").forEach(closeModal); });

  /* suggest-book form */
  const suggestForm = $("#suggestForm");
  if(suggestForm) suggestForm.addEventListener("submit", e=>{
    e.preventDefault();
    const name = $("#suggestName").value.trim(), desc = $("#suggestDesc").value.trim();
    if(!name){ toast("نام کتاب را وارد کن"); return; }
    const list = JSON.parse(localStorage.getItem("chekida_suggestions")||"[]");
    list.push({name, desc, at: Date.now()});
    localStorage.setItem("chekida_suggestions", JSON.stringify(list));
    suggestForm.reset(); toast("پیشنهاد کتاب شما ثبت شد. ممنون!");
    $$(".modal-back.open").forEach(closeModal);
  });

  /* ---------- audio player (mock) ---------- */
  const player = $("#player");
  let audio = { playing:false, t:0, dur:0, timer:null, speed:1 };
  function fmt(s){ s=Math.max(0,Math.floor(s)); const m=Math.floor(s/60), r=s%60; return `${m}:${String(r).padStart(2,"0")}`; }
  function openPlayer(title, author, minutes){
    if(!player) return;
    $("#pTitle").textContent = title;
    $("#pAuthor").textContent = author;
    audio.dur = (minutes||30)*60; audio.t = 0; audio.playing = true;
    player.classList.add("open"); document.body.classList.add("has-player");
    $("#pPlayBtn").textContent = "⏸";
    clearInterval(audio.timer);
    audio.timer = setInterval(()=>{
      if(!audio.playing) return;
      audio.t += audio.speed;
      if(audio.t >= audio.dur){ audio.t = audio.dur; audio.playing=false; $("#pPlayBtn").textContent="▶"; clearInterval(audio.timer); }
      updatePlayerUI();
    }, 1000);
    updatePlayerUI();
  }
  function updatePlayerUI(){
    if(!player) return;
    $("#pCur").textContent = fmt(audio.t);
    $("#pDur").textContent = fmt(audio.dur);
    $("#pFill").style.width = (audio.dur? (audio.t/audio.dur*100):0) + "%";
  }
  if(player){
    $("#pPlayBtn").addEventListener("click", ()=>{
      audio.playing = !audio.playing;
      $("#pPlayBtn").textContent = audio.playing ? "⏸" : "▶";
    });
    $("#pBar").addEventListener("click", e=>{
      const r = e.currentTarget.getBoundingClientRect();
      const ratio = (e.clientX - r.left) / r.width;
      audio.t = Math.min(audio.dur, Math.max(0, ratio * audio.dur));
      updatePlayerUI();
    });
    $("#pSpeed").addEventListener("click", e=>{
      const speeds=[1,1.25,1.5,2]; let i=speeds.indexOf(audio.speed);
      audio.speed = speeds[(i+1)%speeds.length];
      e.currentTarget.textContent = audio.speed + "x";
    });
    $("#pClose").addEventListener("click", ()=>{
      player.classList.remove("open"); document.body.classList.remove("has-player");
      audio.playing=false; clearInterval(audio.timer);
    });
  }
  $$("[data-play]").forEach(b=> b.addEventListener("click", e=>{
    e.preventDefault();
    openPlayer(b.dataset.title||"خلاصه کتاب", b.dataset.author||"", parseInt(b.dataset.minutes||"30",10));
    toast("در حال پخش خلاصه صوتی…");
  }));

  /* ---------- subscription plans ---------- */
  $$(".plan").forEach(p=> p.addEventListener("click", ()=>{
    $$(".plan").forEach(x=>x.classList.remove("selected"));
    p.classList.add("selected");
    const price = $("#planPrice"); if(price) price.textContent = p.dataset.price;
    const title = $("#planTitle"); if(title) title.textContent = p.dataset.title;
  }));
  const payBtn = $("#payBtn");
  if(payBtn) payBtn.addEventListener("click", ()=>{
    const sel = $(".plan.selected");
    if(!sel){ toast("یک پلن انتخاب کن"); return; }
    toast(`درگاه پرداخت برای «${sel.dataset.title}» به‌زودی فعال می‌شود (دمو)`);
  });
  const discountBtn = $("#discountBtn");
  if(discountBtn) discountBtn.addEventListener("click", ()=>{
    const code = $("#discountCode").value.trim();
    if(!code){ toast("کد تخفیف را وارد کن"); return; }
    toast(code === "CHEKIDA10" ? "کد تخفیف اعمال شد: ۱۰٪ تخفیف" : "کد تخفیف معتبر نیست");
  });

  /* ---------- login (mock) ---------- */
  const loginForm = $("#loginForm");
  if(loginForm) loginForm.addEventListener("submit", e=>{
    e.preventDefault();
    const phone = $("#loginPhone").value.trim();
    if(!/^09\d{9}$/.test(phone)){ toast("شماره موبایل معتبر وارد کن (مثل 09123456789)"); return; }
    localStorage.setItem("chekida_user", phone);
    toast("کد تأیید ارسال شد (دمو — وارد شدید)");
    setTimeout(()=>{ window.location.href = (document.body.dataset.base||"") + "/"; }, 900);
  });

  /* ---------- comments (detail page) ---------- */
  const commentForm = $("#commentForm");
  if(commentForm) commentForm.addEventListener("submit", e=>{
    e.preventDefault();
    const name = $("#cName").value.trim(), text = $("#cText").value.trim();
    if(!name || !text){ toast("نام و متن نظر را وارد کن"); return; }
    const slug = document.body.dataset.slug || "page";
    const key = "chekida_comments_" + slug;
    const list = JSON.parse(localStorage.getItem(key)||"[]");
    list.push({name, text, at: Date.now()});
    localStorage.setItem(key, JSON.stringify(list));
    renderComments(slug);
    commentForm.reset(); toast("نظر شما ثبت شد");
  });
  function renderComments(slug){
    const box = $("#commentsList"); if(!box) return;
    const list = JSON.parse(localStorage.getItem("chekida_comments_"+slug)||"[]");
    box.innerHTML = list.length ? list.map(c=>`
      <div class="comment-item">
        <div class="c-head"><b>${c.name}</b><span>${new Date(c.at).toLocaleDateString("fa-IR")}</span></div>
        <p>${c.text}</p>
      </div>`).join("") : `<p style="color:var(--muted);font-size:14px">هنوز نظری ثبت نشده. اولین نفر باش!</p>`;
  }
  if(document.body.dataset.slug) renderComments(document.body.dataset.slug);

  /* ---------- rating stars ---------- */
  $$(".star-btn").forEach(b=> b.addEventListener("click", ()=>{
    const v = b.dataset.value;
    $$(".star-btn").forEach(x=> x.classList.toggle("on", +x.dataset.value <= +v));
    toast(`امتیاز شما: ${v} از ۵ ثبت شد`);
  }));

  /* ---------- share ---------- */
  $$("[data-share]").forEach(b=> b.addEventListener("click", async ()=>{
    const url = location.href;
    try{ await navigator.clipboard.writeText(url); toast("لینک کپی شد"); }
    catch(e){ toast("لینک: " + url); }
  }));

  /* ---------- categories filter (categories page) ---------- */
  const catFilter = $("#catFilter");
  if(catFilter){
    const q = new URLSearchParams(location.search).get("q") || "";
    if(q){ $("#catSearch").value = q; applyCatFilter(); }
    catFilter.addEventListener("input", applyCatFilter);
    function applyCatFilter(){
      const v = $("#catSearch").value.trim();
      $$("#allBooksGrid .book-card").forEach(card=>{
        const hay = card.dataset.search || "";
        card.style.display = (!v || hay.includes(v)) ? "" : "none";
      });
    }
  }

  /* ---------- mobile menu ---------- */
  const burger = $("#burger"), mobileMenu = $("#mobileMenu");
  if(burger && mobileMenu) burger.addEventListener("click", ()=> mobileMenu.classList.toggle("open"));

  /* ---------- favorites page ---------- */
  const favGrid = $("#favGrid");
  if(favGrid){
    const favs = getFavs();
    const base = document.body.dataset.base || "";
    if(!favs.length){ favGrid.innerHTML = `<div class="empty-state"><div class="big">♡</div><p>هنوز کتابی به علاقه‌مندی‌ها اضافه نکردی.</p></div>`; }
    else{
      favGrid.innerHTML = favs.map(slug=>{
        const b = allBooks.find(x=>x.slug===slug);
        if(!b) return "";
        return `<a class="book-card" href="${base}/summary/${b.slug}/">
          <div class="cover"><div class="cover-gen" style="background:${b.color}"><span class="cg-brand">چکیدا</span><span class="cg-title">${b.title}</span><span class="cg-author">${b.author}</span></div></div>
          <h4>${b.title}</h4><div class="tag">${b.tagline}</div><div class="author">${b.author}</div>
          <div class="meta">⏱ ${b.minutesFa} دقیقه</div></a>`;
      }).join("");
    }
  }
})();
