const img = (path) => `https://chekida.com/media/gallery/${path}`;
const book = (title, desc, author, minutes, cover, slug) => ({title, desc, author, minutes, cover: img(cover), url: `https://chekida.com/summary/${slug}/`});
const freeBooks = [
  book('انسان در جستجوی معنا','معنای زندگی رو فقط از دل رنج‌ها میشه کشف کرد','ویکتور فرانکل','۶۶ دقیقه','2024/product/20250608155921.jpg','men-search-meaning-book-summary'),
  book('هرگز سازش نکنید','کلِ زندگی یک مذاکره‌ست!','کریس واس','۸۱ دقیقه','2025/product/never-split-the-difference-v2-cover.jpg','never-split-difference-book-summary'),
  book('برد','کسب‌و‌کارهای برنده چه ویژگی‌هایی دارن؟','جک ولش','۱۰۹ دقیقه','2024/product/winning-book-cover.jpg','winning-book-summary'),
  book('گره استراتژی','رهبران چطور استراتژیست میشن؟','ریچارد روملت','۷۸ دقیقه','2024/product/the-crux-book-cover.jpg','the-crux-book-summary'),
  book('آنچه در مدرسه به شما یاد نمی دهند','چیزهایی که باید درباره‌ی زندگی می‌دونستیم','آلن دوباتن','۶۴ دقیقه','2024/product/what-they-forget-to-teach-you-in-school-book-cover.jpg','what-they-forget-teach-in-school-book-summary'),
  book('قدرت بی قدرتان','داستان حکومتی که بر پایه‌های دروغ بنا شده','واتسلاو هاول','۳۴ دقیقه','2022/product/power-of-powerless-book-cover.jpg','power-of-powerless-book-summary'),
  book('پادزهر','مثبت‌اندیشی راهکار زندگی شاد نیست!','الیور برکمن','۳۴ دقیقه','2022/product/antidote.jpg','antidote-book-summary'),
  book('دوپامین، مولکولی با خواص شگفت انگیز','مولکولی در مغز که سرنوشتت رو رقم می‌زنه','دنیل لیبرمن','۳۷ دقیقه','2022/product/the-molecule-of-more-book-cover.jpg','molecule-of-more-book-summary'),
  book('چرا ازدواج‌ها شکست می‌خورند یا موفق می‌شوند','رابطه‌ی غلط رو از کجا میشه تشخیص داد؟','جان گاتمن','۳۱ دقیقه','2022/product/why-marriages-succeed-or-fail-book-cover.jpg','why-marriages-fail-book-summary')
];
const latestBooks = [
  book('اثر مرکب','راهکاری برای رشد، ارتقاء و موفقیت','دارن هاردی','۴۹ دقیقه','2026/product/Cover-Guweideline_KbBKXA5.jpg','the-compound-effect-book-summary'),
  book('تاریخ ایران در قرون نخستین اسلامی','بعد از سقوط ساسانیان، ایران چطور دوباره روی پای خودش ایستاد؟','برتولد اشپولر','۶۰ دقیقه','2026/product/Cover-Guhghideline_GZnezTZ.jpg','history-of-iran-in-the-early-islamic-centuries'),
  book('فتوحات اولیه اسلام','از شکست دو امپراتوری تا ساختن حکومتی تازه','فرد دانر','۳۹ دقیقه','2026/product/Coveryty-Guideline.jpg','the-early-islamic-conquests'),
  book('دو قرن سکوت','بعد از فتح ایران، چه بلایی سر ایرانیان اومد؟','عبدالحسین زرین‌کوب','۱۱۷ دقیقه','2026/product/Cover-Guideline_Y5myzEs.jpg','two-ceturies-silence'),
  book('مادری که کم داشتم','به کودک تنهای درونمون یه آغوش امن هدیه بدیم','جاسمین لی کوری','۴۷ دقیقه','2024/product/20260728005558.jpg','the-emotionally-absent-mother-summary'),
  book('مرزها و رابطه‌ها','چطور آرامش و احترام رو به رابطه‌هامون برگردونیم؟','ملیسا اربن','۷۵ دقیقه','2024/product/20260728003815.jpg','the-book-of-boundaries-summary'),
  book('شاهنشاهی ساسانی','روایتی از شکوه تا سقوط ایران در دوران ساسانی','تورج دریایی','۴۶ دقیقه','2024/product/20260712121814.jpg','sasanian-persia-book-summary'),
  book('قدرت لحظات','مهندسی لحظه‌های اثرگذار در زندگی و کسب‌و‌کار','چیپ هیث','۴۵ دقیقه','2024/product/20260615232109.jpg','the-power-of-moments-book-summary'),
  book('کتابخانه نیمه شب','اگه حسرت‌هامون رو زندگی می‌کردیم، چی میشد؟','مت هیگ','۶۳ دقیقه','2024/product/20260613142510.jpg','the-midnight-library-book-summary')
];
const philosophy = [
  book('تسلی‌بخشی‌های فلسفه','درمان دردهای رایج زندگی از دریچه‌ی فلسفه','آلن دوباتن','۸۷ دقیقه','2024/product/20260330210814.jpg','consolations-of-philosophy-book-summary'),
  book('نامه‌های یک رواقی','درس‌هایی برای ساختن یک ذهن استوار','سنکا','۴۴ دقیقه','2024/product/20250616133658.jpg','letter-from-a-stoic-book-summary'),
  book('خودشناسی','راهنمایی مختصر برای درک خویشتن','آلن دوباتن','۴۳ دقیقه','2024/product/20251005174008.jpg','self-knowledge-alain-de-botton-book-summary'),
  book('درباره معنی زندگی','چطور زندگی رضایتمندانه‌تری رو تجربه کنیم؟','ویل دورانت','۷۳ دقیقه','2024/product/on-the-meaning-of-life-book-cover.jpg','on-meaning-of-life-book-summary'),
  book('قلب آموزه‌های بودا','درد اجتناب‌ناپذیره اما رنج یه انتخابه','تیک نات هان','۴۵ دقیقه','2023/product/the-heart-of-the-buddha-teachings-book-cover-reedit.jpg','heart-buddha-teaching-book-summary'),
  book('فراسوی نیک و بد','ارزش‌های فعلیِ خودت رو به چالش بکش!','فریدریش نیچه','۱۵ دقیقه','2021/product/beyond-good-and-evil.jpg','beyond-good-bad-book-summary'),
  book('افسانه سیزیف','دنیا همه هیچ و اهل دنیا همه هیچ','آلبر کامو','۲۳ دقیقه','2021/product/the--myth-of-sisyphus-book-cover.jpg','myth-of-sisyphus-book-summary'),
  book('در باب حکمت زندگی','شادی و سعادت واقعی یعنی چی؟','آرتور شوپنهاور','۲۴ دقیقه','2021/product/wisdom-of-life-book-cover.jpg','wisdom-of-life-book-summary'),
  book('کافه‌ای به نام چرا','داستانی درباره‌ی معنای زندگی','جان استرلکی','۲۴ دقیقه','2021/product/why-cafe.jpg','why-cafe-book-summary')
];
const history = [
  book('سقوط اصفهان به روایت کروسینسکی','سقوط صفویه چطور فاجعه‌ای بزرگ رو رقم زد؟','جواد طباطبایی','۸۳ دقیقه','2024/product/20260406170537.jpg','fall-of-isfahan-by-krusinski-book-summary'),
  book('سیاحت‌نامه ابراهیم بیک','داستانی از اوضاع جامعه ایران در دوران قاجار','زین‌العابدین مراغه‌ای','۷۵ دقیقه','2024/product/siyahat-name-ebrahim-beyk-book-cover.jpg','travel-diary-ebrahim-beg-book-summary'),
  book('انسان خردمند','خلاصه‌ای مختصر از تاریخ بشر','یووال نوح هراری','۲۹ دقیقه','2021/sapiens.jpg','sapiens-book-summary'),
  book('صلحی که همه‌ی صلح‌ها را بر باد داد','سقوط عثمانی و شکل‌گیری خاورمیانه‌ی جدید','دیوید فرامکین','۱۹ دقیقه','2021/product/peace-to-end-all-peaces.jpg','a-peace-to-end-all-peace'),
  ...latestBooks.slice(3,4), ...latestBooks.slice(6,8),
  book('وقتی زنان حاکمان دنیا بودند','داستان ۶ ملکه در مصر که به پادشاهی رسیدن','کارا کُنی','۱۵ دقیقه','2022/product/when-women-ruled-the-world-book-cover.jpg','when-women-ruled-world-book-summary')
];
const business = [
  book('قلاب','چطور محصولاتی عادت‌ساز و اعتیادآور بسازیم؟','نیر ایال','۳۷ دقیقه','2021/product/hooked.jpg','hooked-book-summary'),
  book('استراتژی اقیانوس آبی','عبور از رقابت و تسخیر بازارهای جدید','چان کیم','۱۶ دقیقه','2021/blue-ocean-shift.jpg','blue-ocean-strategy-book-summary'),
  book('قانون بی‌قانونی','داستان فرهنگ سازمانی نوآورانه‌ی نتفلیکس','رید هستینگ','۳۰ دقیقه','2021/product/cover-guideline.jpg','no-rules-rule'),
  book('استراتژی خوب استراتژی بد','استراتژی چی هست و چی نیست؟','ریچارد روملت','۱۵ دقیقه','2021/good-strategy-bad-startegy.jpg','good-strategy-bad-strategy-book-summary'),
  book('از صفر به یک','استارتاپ‌ها برای موفقیت چه نگرشی می‌خوان؟','پیتر تیل','۱۶ دقیقه','2021/product/zero-to-one.jpg','zero-to-one-book-summary'),
  book('صراحت تمام‌عیار','چطور در عین انسانیت، مدیر قاطعی باشیم؟','کیم اسکات','۳۲ دقیقه','2022/product/radical-condor.jpg','radical-condor-book-summary'),
  book('تغییرآفرین','راهی متفاوت برای تغییر نظر افراد','جونا برگر','۴۸ دقیقه','2023/product/the-catalyst-book-cover.jpg','the-catalyst-book-summary'),
  book('مقیاس‌افزایی برق‌آسا','روشی پرشتاب برای ساخت کسب‌و‌کارهای پرارزش','رید هافمن','۴۸ دقیقه','2025/product/blitzscaling-book-cover.jpg','blitzscaling-book-summary'),
  freeBooks[2]
];
const marketing = [
  book('ایده عالی مستدام','چطور ایده‌ها ماندگار و مستدام می‌شن؟','چیپ هیث','۲۸ دقیقه','2021/made-to-stick.jpg','made-to-stick-book-summary'),
  latestBooks[7], book('ساخت برند داستانی','پیشتاز عرصه‌ی خودت باش!','دونالد میلر','۱۴ دقیقه','2022/product/building-storybrand-book-cover.jpg','building-storybrand-book-summary'),
  book('کارخانه محتوا','راه‌های جذب مشتری بیش‌تر با تولید محتوا','جو پولیتزی','۱۲ دقیقه','2021/product/content-inc-book-cover-2.jpg','content-inc'),
  book('چشمک','تأثیر قضاوت‌های سطحی در کار و زندگی','مالکوم گلدول','۲۳ دقیقه','2022/product/blink-book-cover.jpg','blink-book-summary-malcolm-gladwell'),
  book('دانش چراها','چطور یه مشتری به خرید ترغیب میشه؟','دیوید فوربس','۲۵ دقیقه','2022/product/science-of-why-book-cover.jpg','science-of-why-book-summary'),
  book('نقطه عطف','چطور نقاط کوچیک، اپیدمی‌های بزرگ می‌سازن؟','مالکوم گلدول','۱۴ دقیقه','2021/product/tipping-point.jpg','tipping-point-book-summary'),
  book('عصر پروپاگاندا','چطور ذهن‌ها رو از اصل دور می‌کنن؟','آنتونی پراتکانیس','۱۶ دقیقه','2021/product/age-of-propaganda_1.jpg','age-of-propaganda-book-summary'),
  book('اعترافات یک تبلیغاتچی','برای جذب مشتری حریص نباش','دیوید اگیلوی','۱۵ دقیقه','2022/product/confession-of-an-advertising-man-book-cover.jpg','confessions-advertising-man-book-summary')
];
const sections = [
  {id:'free',title:'خلاصه کتاب‌های رایگان',desc:'با خلاصه‌های منتخب، کتاب‌خوانی رو شروع کن',more:'https://chekida.com/more/free-books/',data:freeBooks},
  {id:'newest',title:'تازه‌ترین خلاصه‌ها',desc:'جدیدترین کتاب‌هایی که چکیدا برات خلاصه کرده',more:'https://chekida.com/more/newest/',data:latestBooks},
  {id:'audio',title:'صوتی‌ها',desc:'به خلاصه‌های کتاب گوش کن، هرجا که هستی',more:'https://chekida.com/more/audio-books/',data:latestBooks},
  {id:'philosophy',title:'فلسفی',desc:'ایده‌های بزرگ برای نگاه عمیق‌تر به زندگی',more:'https://chekida.com/category/philosophy',data:philosophy},
  {id:'history',title:'تاریخی',desc:'روایت‌هایی از گذشته برای فهم بهتر امروز',more:'https://chekida.com/category/historical',data:history},
  {id:'business',title:'کسب و کار',desc:'ایده‌هایی برای ساختن و رشد دادن کسب‌وکار',more:'https://chekida.com/category/business',data:business},
  {id:'marketing',title:'بازاریابی',desc:'کتاب‌هایی درباره‌ی برند، مشتری و ایده‌های ماندگار',more:'https://chekida.com/categories/',data:marketing}
];
function renderBookCard(item){return `<a class="book-card" href="${item.url}" aria-label="${item.title}"><div class="book-cover"><img loading="lazy" src="${item.cover}" alt="${item.title}" onerror="this.style.visibility='hidden'"><span class="book-time">◷ ${item.minutes}</span></div><strong class="book-title">${item.title}</strong><span class="book-desc">${item.desc}</span><small class="book-author">${item.author}</small></a>`}
const catalog=document.querySelector('#catalog');
sections.forEach((section,index)=>{
 const bannerAfter=index===1||index===4;
 catalog.insertAdjacentHTML('beforeend',`<section class="catalog-section" id="${section.id}"><div class="shell"><div class="section-heading"><div>${section.desc?`<p>${section.desc}</p>`:''}<h2>${section.title}</h2></div><div class="catalog-controls"><button class="catalog-control prev" aria-label="قبلی">‹</button><button class="catalog-control next" aria-label="بعدی">›</button></div><a class="text-link" href="${section.more}">بیشتر <span>←</span></a></div><div class="book-row">${section.data.map(renderBookCard).join('')}</div></div></section>${bannerAfter?`<a class="banner-card shell" href="https://chekida.com/subscription/"><div class="banner-inner"><span class="eyebrow">پیشنهاد چکیدا</span><h2>${index===1?'خلاصه کتاب مثبت‌نگری سمی':'خلاصه کتاب در پوست میش'}</h2><p>${index===1?'تظاهر به خوشحالی نکن':'راهنمای مواجهه با آدمای دغل‌باز'}</p><span class="button">مطالعه خلاصه کتاب <b>←</b></span></div><span class="banner-book"><img loading="lazy" src="${img(index===1?'2022/product/toxic-positivity-book-cover.jpg':'2023/product/in-sheep-clothing-book-cover.jpg')}" alt=""></span></a>`:''}`);
});
const editors=[
 ['انسان خداگونه','بشری که دیگه خدا رو بنده نیست','یووال نوح هراری','2021/product/homo-deus-book-cover.jpg','homo-deus-book-summary'],['جنبه مثبت بی‌منطق بودن','مزیت غیرمنتظره‌ی غیرمنطقی‌بودن','دن آریلی','2022/product/upside-of-irrationality-book-cover.jpg','upside-of-irrationality'],['پایانی بر استرس','اپیدمی جدیدی به نام استرس','دان جوزف گوی','2022/product/end-stress-book-cover.jpg','end-of-stress-book-summary'],['حضور کامل','علم، هنر و تمرینات ذهن‌آگاهی','دایانا وینستون','2022/product/fully-present-book-cover.jpg','fully-present-book-summary'],['افسانه کاریزما','جاذبه‌ی شخصیتت رو بالا ببر','اولیویا فاکس کابان','2022/product/the-chaisma-myth-book-cover.jpg','the-charisma-myth-book-summary'],['هنر شفاف اندیشیدن','چطور تفکری دور از تعصب داشته باشیم؟','رولف دوبلی','2022/product/art-of-thinking-clearly-book-cover.jpg','art-thinking-clearly-book-summary']
];
document.querySelector('#editor-grid').innerHTML=editors.map(e=>`<a class="editor-card" href="https://chekida.com/summary/${e[4]}/"><img loading="lazy" src="${img(e[3])}" alt="${e[0]}" onerror="this.style.visibility='hidden'"><span><strong>${e[0]}</strong><small>${e[2]}</small></span></a>`).join('');
const insta=[freeBooks[0],philosophy[8],latestBooks[4],business[3],freeBooks[7],marketing[2],philosophy[1],latestBooks[6]];
document.querySelector('#insta-grid').innerHTML=insta.map(e=>`<a href="${e.url}"><img loading="lazy" src="${e.cover}" alt="${e.title}" onerror="this.style.visibility='hidden'"></a>`).join('');
const magazines=[
 ['موسیقی، سینما و هنر چرا در عصر مدرن به قهقرا رفته؟','پاورقی','چرا دیگه آهنگ‌ها و فیلم‌های قدیمی بیشتر لذت‌بخشن؟','2026/banner/ruined-art-chekida-mag_NTqEOqM.jpg','why-art-is-ruined-in-modern-age'],
 ['راهنمای کامل هدف‌گذاری که احتمالا جایی نخوندی','توسعه فردی','چرا بیشتر هدف‌هایی که برای خودمون تعیین می‌کنیم فراموش میشن؟','2026/banner/dart-map_iTpJvRU.jpg','ultimate-guide-goal-setting'],
 ['کمونیسم چیه و کمونیست کیه؟','تاریخی','طوفان سرخی که زمانی دنیا رو درنوردید و جنگ سرد رو به‌وجود آورد.','2026/banner/soviet-union-symbol-blog-cover_FpQgPdi.jpg','what-is-communism']
];
document.querySelector('#mag-grid').innerHTML=magazines.map(m=>`<a class="mag-card" href="https://chekida.com/mag/post/${m[4]}/"><img loading="lazy" src="${img(m[3])}" alt="${m[0]}" onerror="this.style.visibility='hidden'"><span class="mag-card-copy"><small>${m[1]}</small><strong>${m[0]}</strong><span>${m[2]}</span></span></a>`).join('');
// Horizontal row controls on touch and desktop.
document.querySelectorAll('.catalog-section').forEach(section=>{
 const row=section.querySelector('.book-row');
 section.querySelector('.next')?.addEventListener('click',()=>row.scrollBy({left:-row.clientWidth*.72,behavior:'smooth'}));
 section.querySelector('.prev')?.addEventListener('click',()=>row.scrollBy({left:row.clientWidth*.72,behavior:'smooth'}));
});
const menuToggle=document.querySelector('.mobile-menu-toggle'),nav=document.querySelector('.main-nav');
menuToggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false')}));
const dialog=document.querySelector('.search-dialog');
document.querySelector('.search-trigger').addEventListener('click',()=>dialog.showModal());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const q=dialog.querySelector('input').value.trim();if(!q)return;window.location.href=`https://chekida.com/search/?q=${encodeURIComponent(q)}`});
