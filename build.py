#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
چکیدا clone v1 — static site generator.
Reads data/books.json and generates the full site into site/,
mirroring chekida.com structure (homepage sections, summary pages,
subscription, categories, mag, login, download, collections, authors).

Rebrand later: change data/books.json brand + CSS variables in
assets/css/style.css, then re-run:  python3 build.py
"""
import json, os, shutil, html

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(ROOT, "data", "books.json"), encoding="utf-8"))
BOOKS = DATA["books"]
CATS = {c["slug"]: c["title"] for c in DATA["categories"]}
BRAND = DATA["brand"]

FA = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
def fa(n): return str(n).translate(FA)

PALETTE = [
    "#00C853", "#FF2E88", "#FFB300", "#2979FF", "#7C4DFF",
    "#00B8D4", "#76FF03", "#FF6D00", "#651FFF", "#00BFA5",
    "#F50057", "#6200EA", "#304FFE", "#00E676", "#FF9100",
]
def color_for(slug): return PALETTE[sum(ord(c) for c in slug) % len(PALETTE)]

for b in BOOKS:
    b["color"] = color_for(b["slug"])
    b["minutesFa"] = fa(b["minutes"])
    b["catTitles"] = " و ".join(CATS.get(c, c) for c in b["categories"])

BY_SLUG = {b["slug"]: b for b in BOOKS}
def by_cat(cat): return [b for b in BOOKS if cat in b["categories"]]
def free_books(): return [b for b in BOOKS if b.get("free")]
def newest(): return BOOKS[9:18]

# ---------- templates ----------

def cover(b, cls=""):
    free = '<span class="cg-free">رایگان</span>' if b.get("free") else ""
    return f'''<div class="cover-gen {cls}" style="background:{b["color"]}">
      {free}<span class="cg-brand">{BRAND}</span>
      <span class="cg-title">{html.escape(b["title"])}</span>
      <span class="cg-author">{html.escape(b["author"])}</span>
    </div>'''

def book_card(b, base):
    return f'''<a class="book-card" href="{base}/summary/{b["slug"]}/" data-search="{html.escape(b["title"]+" "+b["author"]+" "+b["tagline"])}">
      <div class="cover">{cover(b)}</div>
      <h4>{html.escape(b["title"])}</h4>
      <div class="tag">{html.escape(b["tagline"])}</div>
      <div class="author">{html.escape(b["author"])}</div>
      <div class="meta">⏱ {b["minutesFa"]} دقیقه</div>
    </a>'''

def pick_row(b, base):
    return f'''<a class="pick" href="{base}/summary/{b["slug"]}/">
      <div class="p-cover">{cover(b)}</div>
      <div><h4>{html.escape(b["title"])}</h4><div class="tag">{html.escape(b["tagline"])}</div>
      <div class="author">{html.escape(b["author"])}</div></div>
      <div class="meta">⏱ {b["minutesFa"]} دقیقه</div>
    </a>'''

def section(title, sub, more_href, rail_id, books, base, style="rail"):
    more = f'<a class="more" href="{more_href}">بیشتر ←</a>' if more_href else ""
    arrows = ""
    if style == "rail" and rail_id:
        arrows = f'''<div class="nav-arrows">
          <button data-prev="{rail_id}" aria-label="قبلی">›</button>
          <button data-next="{rail_id}" aria-label="بعدی">‹</button></div>'''
    sub_html = f'<span class="sub">{sub}</span>' if sub else ""
    if style == "rail":
        body = f'<div class="rail" data-rail="{rail_id}">' + "".join(book_card(b, base) for b in books) + "</div>"
    elif style == "grid":
        body = f'<div class="grid">' + "".join(book_card(b, base) for b in books) + "</div>"
    else:
        body = f'<div class="pick-list">' + "".join(pick_row(b, base) for b in books) + "</div>"
    return f'''<section class="section"><div class="container">
      <div class="section-head"><h2>{title}</h2>{sub_html}{more}{arrows}</div>{body}
    </div></section>'''

def featured(b, base, kicker="پیشنهاد چکیدا"):
    return f'''<section><div class="container"><div class="featured">
      <div class="f-cover"><div class="cover">{cover(b)}</div></div>
      <div class="f-body">
        <div class="kicker">{kicker}</div>
        <h3>خلاصه کتاب {html.escape(b["title"])}</h3>
        <p>{html.escape(b["tagline"])}</p>
        <a class="btn btn-primary" href="{base}/summary/{b["slug"]}/">مطالعه خلاصه کتاب</a>
      </div>
    </div></div></section>'''

def header(base):
    return f'''<div class="topbar-mini"><div class="container">
      <div class="tm-left">
        <a href="{base}/account/log-in/" class="tm-link">ورود / ثبت‌نام</a>
        <span class="tm-sep">|</span>
        <a class="tm-buy" href="{base}/subscription/">خرید اشتراک</a>
      </div>
      <div class="spacer"></div>
      <a class="logo-mini" href="{base}/">{BRAND}<span class="dot"></span> <span style="font-size:12px;font-weight:400;opacity:.85">chekida.com</span></a>
    </div></div>
    <header class="topbar"><div class="container">
      <a class="logo" href="{base}/">{BRAND}<span class="dot"></span></a>
      <div class="searchbox">
        <span class="sicon">⌕</span>
        <input id="searchInput" type="text" placeholder="کتاب یا نویسنده ی موردنظرت رو جستجو کن" autocomplete="off">
        <div class="search-results" id="searchResults"></div>
      </div>
      <div class="nav-chips">
        <a href="{base}/categories/">همه دسته‌ها</a><span class="sep">|</span>
        <a href="{base}/categories/">به صفحه کتاب‌ها</a><span class="sep">|</span>
        <a href="{base}/more/free-books/">صدت‌های رایگان</a><span class="sep">|</span>
        <a href="{base}/categories/">کسب و کار</a><span class="sep">|</span>
        <a href="{base}/categories/">تاریخی</a><span class="sep">|</span>
        <a href="{base}/categories/">توسعه فردی</a><span class="sep">|</span>
        <a href="{base}/categories/">روانشناسی</a><span class="sep">|</span>
        <a href="{base}/categories/">سیاسی</a><span class="sep">|</span>
        <a href="{base}/categories/">فلسفی</a>
      </div>
      <div class="header-actions">
        <a class="icon-btn" href="{base}/favorites/" aria-label="علاقه‌مندی‌ها">♡<span class="badge fav-badge">۰</span></a>
        <a class="icon-btn" href="{base}/download/" aria-label="دانلود">⬇</a>
        <a class="icon-btn" href="{base}/subscription/" aria-label="اشتراک">💎</a>
        <a class="icon-btn" href="{base}/account/log-in/" aria-label="ورود">👤</a>
        <a class="btn btn-pink" href="{base}/subscription/"><span>اشتراک {BRAND}</span></a>
      </div>
    </div></header>
    <nav id="mobileMenu" style="display:none;border-bottom:1px solid var(--line);background:#fff;padding:10px 20px">
      <a href="{base}/categories/" style="display:block;padding:8px 0">دسته‌بندی‌ها</a>
      <a href="{base}/mag/" style="display:block;padding:8px 0">مجله‌ی {BRAND}</a>
      <a href="{base}/download/" style="display:block;padding:8px 0">دانلود اپلیکیشن</a>
      <a href="{base}/favorites/" style="display:block;padding:8px 0">علاقه‌مندی‌ها</a>
    </nav>'''

def footer(base):
    return f'''<footer><div class="container">
      <div class="footer-grid">
        <div>
          <a class="logo" href="{base}/" style="color:#fff">{BRAND}<span class="dot"></span></a>
          <p style="font-size:14px;opacity:.8;margin-top:10px;line-height:1.9">وبسایت و اپلیکیشن خلاصه کتاب‌ها؛ کتاب‌ها رو به‌جای تو مطالعه می‌کنیم، نکات کلیدی‌شون رو استخراج می‌کنیم و در قالبی خلاصه و محاوره‌ای ارائه می‌دیم.</p>
        </div>
        <div><h5>دسترسی سریع</h5>
          <a href="{base}/categories/">همه دسته‌ها</a>
          <a href="{base}/more/free-books/">خلاصه کتاب‌های رایگان</a>
          <a href="{base}/more/newest/">تازه‌ترین خلاصه‌ها</a>
          <a href="{base}/more/audio-books/">صوتی‌ها</a>
        </div>
        <div><h5>خدمات</h5>
          <a href="{base}/subscription/">خرید اشتراک</a>
          <a href="{base}/download/">دانلود اپلیکیشن</a>
          <a href="{base}/mag/">مجله‌ی {BRAND}</a>
          <a href="{base}/account/log-in/">ورود / ثبت‌نام</a>
        </div>
        <div><h5>دسته‌بندی‌ها</h5>
          {"".join(f'<a href="{base}/category/{s}/">{t}</a>' for s, t in list(CATS.items())[:5])}
        </div>
      </div>
      <div class="footer-bottom">
        <span>© {fa(1404)} {BRAND} — تمامی حقوق محفوظ است.</span>
        <span>نسخه‌ی v1 — کپی ساختاری برای مرجع داخلی؛ قبل از انتشار عمومی، محتوا و برند بازنویسی می‌شود.</span>
      </div>
    </div></footer>'''

def player_bar():
    return '''<div class="player" id="player">
      <div class="p-cover"><div class="cover-gen" style="background:linear-gradient(150deg,#0e7c66,#0a4d40)"><span class="cg-title" style="font-size:10px">چکیدا</span></div></div>
      <div><div class="p-title" id="pTitle">خلاصه کتاب</div><div class="p-sub" id="pAuthor"></div></div>
      <button class="p-btn" id="pPlayBtn">⏸</button>
      <div class="p-track"><span id="pCur">0:00</span><div class="p-bar" id="pBar"><div class="p-fill" id="pFill"></div></div><span id="pDur">0:00</span></div>
      <button class="p-speed" id="pSpeed">1x</button>
      <button class="p-speed" id="pClose" aria-label="بستن">✕</button>
    </div>'''

def modals(base):
    return f'''<div class="modal-back" id="subModal"><div class="modal">
      <button class="close-x">✕</button>
      <h3>خلاصه کتاب — نسخه کامل رو بشنو!</h3>
      <p>اگه قبلاً اشتراک گرفتی، وارد حسابت شو.</p>
      <ul>
        <li>✓ دسترسی نامحدود به همه خلاصه‌ها</li>
        <li>✓ خلاصه صوتی و متنی همه کتاب‌ها</li>
        <li>✓ پشتیبانی از تمام دستگاه‌ها</li>
      </ul>
      <div class="m-actions">
        <a class="btn btn-primary btn-block" href="{base}/subscription/">خرید اشتراک</a>
        <a class="btn btn-ghost btn-block" href="{base}/account/log-in/">توی {BRAND} اکانت دارم</a>
        <button class="btn btn-ghost btn-block" data-close-modal>بعداً</button>
      </div>
    </div></div>
    <div class="modal-back" id="commentModal"><div class="modal">
      <button class="close-x">✕</button>
      <h3>نظرت رو بنویس</h3><p>برای ثبت نظر، ابتدا وارد شو.</p>
      <div class="m-actions">
        <a class="btn btn-primary btn-block" href="{base}/account/log-in/">ورود / ثبت‌نام</a>
        <button class="btn btn-ghost btn-block" data-close-modal>بعداً</button>
      </div>
    </div></div>
    <div class="modal-back" id="suggestModal"><div class="modal">
      <button class="close-x">✕</button>
      <h3>پیشنهاد کتاب</h3><p>کتابی مدنظرت هست که خلاصه‌ش رو توی {BRAND} ببینی؟ بهمون بگو.</p>
      <form id="suggestForm" style="margin-top:14px">
        <input id="suggestName" placeholder="نام کتاب" required>
        <textarea id="suggestDesc" rows="3" placeholder="توضیح درباره کتاب"></textarea>
        <button class="btn btn-primary btn-block" type="submit">ثبت پیشنهاد</button>
      </form>
    </div></div>
    <div class="modal-back" id="iosModal"><div class="modal">
      <button class="close-x">✕</button>
      <h3>{BRAND} رو به صفحه اصلی اضافه کن</h3>
      <ol class="steps" style="list-style:none;margin-top:10px">
        <li><span class="s-num">۱</span><span>در مرورگر <b>Safari</b> این صفحه را باز کن (در Chrome کار نمی‌کند)</span></li>
        <li><span class="s-num">۲</span><span>دکمه‌ی <b>Share</b> را در پایین صفحه بزن</span></li>
        <li><span class="s-num">۳</span><span>گزینه‌ی <b>Add to Home Screen</b> را انتخاب کن</span></li>
      </ol>
      <p style="margin-top:10px">در مرحله بعد روی <b>Add</b> بزن — تمام! آیکون {BRAND} روی صفحه اصلیت ظاهر می‌شه.</p>
      <div class="m-actions"><button class="btn btn-primary btn-block" data-close-modal>متوجه شدم</button></div>
    </div></div>'''

def page(title, body, base, slug=""):
    books_json = json.dumps(
        [{"slug": b["slug"], "title": b["title"], "author": b["author"],
          "tagline": b["tagline"], "minutesFa": b["minutesFa"], "color": b["color"]} for b in BOOKS],
        ensure_ascii=False)
    return f'''<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | {BRAND}</title>
<meta name="description" content="خلاصه کتاب‌های {BRAND} — صوتی و متنی، با روایت محاوره‌ای">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{base}/assets/css/style.css">
</head>
<body data-base="{base}" data-slug="{html.escape(slug)}">
<script id="books-data" type="application/json">{books_json}</script>
{header(base)}
<main>{body}</main>
{footer(base)}
{player_bar()}
{modals(base)}
<div class="toast"></div>
<script src="{base}/assets/js/app.js"></script>
</body>
</html>'''

def write(relpath, content):
    path = os.path.join(ROOT, "site", relpath)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)

# ---------- HOME ----------
def home():
    base = ""
    free = free_books()
    new = newest()
    editors = [BY_SLUG[s] for s in [
        "homo-deus-book-summary","upside-of-irrationality","end-of-stress-book-summary",
        "fully-present-book-summary","the-charisma-myth-book-summary",
        "art-thinking-clearly-book-summary","interpretation-of-dreams-book-summary","scarcity-book-summary"]]
    phil = by_cat("philosophy")[:9]
    hist = by_cat("historical")[:9]
    biz = by_cat("business")[:9]
    mkt = by_cat("marketing")[:9]
    insta_slugs = ["shortness-life-seneca-book-summary","why-cafe-book-summary",
        "coddling-american-mind-book-summary","conflicted-book-summary",
        "personal-values-by-mark-manson-book-summary","men-search-meaning-book-summary",
        "finding-your-element-book-summary","meaning-imperfect-world-book-summary",
        "molecule-of-more-book-summary","in-praise-love-book-summary"]
    insta = [BY_SLUG[s] for s in insta_slugs]

    chips = [("همه‌ی دسته‌ها", f"{base}/categories/"), ("صوتی‌ها", f"{base}/more/audio-books/"),
             ("رایگان‌ها", f"{base}/more/free-books/")]
    chips += [(t, f"{base}/category/{s}/") for s, t in list(CATS.items())[:6]]

    collections_html = "".join(
        f'<a class="collection-card" style="background:{PALETTE[i % len(PALETTE)]}" href="{base}/collection/{c["slug"]}/"><h4>{html.escape(c["title"])}</h4><span>مشاهده لیست مطالعاتی ←</span></a>'
        for i, c in enumerate(DATA["collections"]))

    mag_html = "".join(f'''<a class="mag-card" href="{base}/mag/post/{m["slug"]}/">
        <div class="m-cover"><div class="cover-gen" style="background:{PALETTE[i % len(PALETTE)]}"><span class="cg-brand">مجله‌ی {BRAND}</span><span class="cg-title" style="font-size:14px">{html.escape(m["title"])}</span></div></div>
        <div class="m-body"><span class="m-cat">{html.escape(m["cat"])}</span><h4>{html.escape(m["title"])}</h4>
        <p>{html.escape(m["excerpt"])}</p><div class="m-date">ادامه مطلب » {html.escape(m["date"])}</div></div></a>'''
        for i, m in enumerate(DATA["mag"]))

    seo_sections = [
        ("خلاصه کتاب های روانشناسی", "psychology",
         "یکی از پرطرفدارترین موضوعات برای کتاب‌خوانی، موضوع روانشناسی هست. چکیدا سعی کرده تا بهترین کتاب های روانشناسی رو خلاصه کنه و نکات کلیدی اون‌ها رو در مدت‌زمانِ کوتاهی بهت ارائه کنه. تا جای ممکن سعی شده از روانشناسی زرد فاصله گرفته بشه و کتاب‌هایی انتخاب بشه که اولا حرف جدیدی رو ارائه میدن و ثانیا ارزش مطالعه‌ی بالایی دارن."),
        ("خلاصه کتاب های فلسفی", "philosophy",
         "وقتی به کتاب های فلسفی فکر می‌کنیم، عمدتا ذهنمون به‌سمت کتاب‌های قطور، سنگین و سخت‌فهمی میره. بینش کتاب های فلسفی و تغییری که این کتاب‌ها در نگرش ایجاد می‌کنن، چیزی نیست که بشه جای دیگه پیداشون کرد. چکیدا با ارائه‌ی چکیده بهترین کتاب های فلسفی، سعی کرده این مفاهیم سنگین اما مهم رو در ساده‌ترین شکلِ ممکن و خودمونی‌ترین لحن ارائه بده."),
        ("خلاصه کتاب های انگیزشی و موفقیت", "success",
         "مقوله‌ی موفقیت موضوع جذابی برای اکثر افراد هست؛ اما رسیدن به موفقیت بدون داشتن انگیزه‌ی صحیح امکان‌پذیر نیست. انگیزه مثل سوختی می‌مونه که موتور موفقیت رو به حرکت وامی‌داره. کتاب های انگیزشی و موفقیت بهت نشون میدن که قدم‌گذاشتن در مسیرهای جدید تصمیم مهمی هست که باید از پسش بربیای."),
        ("خلاصه کتاب های تاریخی", "historical",
         "«ملتی که تاریخ نمی‌خونه، محکوم به تکرار تاریخ هست.» تاریخ پر از داستان‌های جذاب و عبرت‌آموزی هست که دونستنِ اون‌ها کمک به‌سزایی به ملت‌ها می‌کنه. چکیدا با خلاصه کردن بهترین کتاب های تاریخی بهت کمک می‌کنه تا توی سریع‌ترین و مختصرترین حالتِ ممکن به جواب سوالاتت برسی."),
        ("خلاصه کتاب های کسب و کار", "business",
         "راه‌اندازی کسب و کار درکنار شجاعت، نیاز به دانش داره. به‌عنوان یک مدیر، باید درباره‌ی تیم‌سازی، مدیریت و رهبری، فرهنگ سازمانی و مدیریت منابع اطلاعات درستی داشته باشی. چکیدا با خلاصه کردن بهترین کتاب های کسب و کار به تو کمک می‌کنه تا کسب و کار موفقِ خودت رو بسازی."),
        ("خلاصه کتاب های توسعه فردی", "self-development",
         "رشد و توسعه‌ی مهارت‌های فردی یکی‌از مهم‌ترین عوامل موفقیتِ افراد هست. اینکه بدونی چطور تمرکز بهتری داشته باشی، چطوری بهره‌وری بهتری داشته باشی و چطوری اهمال‌کاری رو کنار بذاری، بهت کمک می‌کنه تا روزبه‌روز پیشرفت کنی."),
        ("خلاصه کتاب های مدیریت و رهبری", "business",
         "رئیس اون کسی هست که دستور میده، مدیر کسی هست که دستور میده و روند رو زیر نظر می‌گیره؛ اما رهبر کسی هست که دستور میده و خودش به‌عنوان اولین‌نفر، آستین‌ها رو برای انجام‌دادنِ کارها بالا می‌زنه. اگه کسب‌و‌کاری داری، خوندن کتاب های مدیریت و رهبری جزو واجباته."),
    ]
    seo_html = "".join(
        f'<h3><a href="{base}/category/{s}/">{t}</a></h3><p>{p}</p>' for t, s, p in seo_sections)

    body = f'''
<div class="container">
  <div class="promo">
    <div class="p-icon">🎁</div>
    <div><h3>۷ روز {BRAND} زندگی، مهمون چکیدایی</h3>
    <p>با اولین ورودت به {BRAND} زندگی، ۷ روز رایگان هدیه بگیر.</p></div>
    <a class="btn btn-amber" href="{base}/download/">فعال‌سازی هدیه</a>
  </div>
</div>

{featured(BY_SLUG["what-they-forget-teach-in-school-book-summary"], base, kicker="پیشنهاد ویژه — خلاصه کتاب رایگان هفته")}

<section class="section"><div class="container">
  <div class="section-head"><h2>دسته‌بندی‌ها</h2><a class="more" href="{base}/categories/">همه‌ی دسته‌ها ←</a></div>
  <div class="chips">{"".join(f'<a class="chip" href="{h}">{t}</a>' for t, h in chips)}</div>
</div></section>

{section("خلاصه کتاب‌های رایگان", "", f"{base}/more/free-books/", "free", free, base)}
{section("تازه‌ترین خلاصه‌ها", "جدیدترین کتاب‌هایی که چکیدا برات خلاصه کرده", f"{base}/more/newest/", "newest", new, base)}
{featured(BY_SLUG["toxic-positivity-book-summary"], base)}
{section("منتخب سردبیر", "انتخاب‌های ویژه‌ی تیم چکیدا", "", "", editors, base, style="list")}
<section class="section"><div class="container">
  <div class="section-head"><h2>لیست مطالعاتی</h2></div>
  <div class="collections">{collections_html}</div>
</div></section>
{section("صوتی‌ها", "", f"{base}/more/audio-books/", "audio", new, base)}
{section("فلسفی", "", f"{base}/categories/", "phil", phil, base)}
{featured(BY_SLUG["in-sheep-clothing-book-summary"], base)}
<section class="section"><div class="container">
  <div class="section-head"><h2>از اینستاگرام {BRAND}</h2><a class="more" href="https://instagram.com/chekida_com" target="_blank" rel="noopener">{BRAND} رو دنبال کن ←</a></div>
  <div class="insta-grid">{"".join(f'<a href="{base}/summary/{b["slug"]}/"><div class="cover">{cover(b)}</div></a>' for b in insta)}</div>
</div></section>
{section("تاریخی", "", f"{base}/categories/", "hist", hist, base)}
{featured(BY_SLUG["the-optimism-bias-book-summary"], base)}
{section("کسب و کار", "", f"{base}/categories/", "biz", biz, base)}
{section("بازاریابی", "", f"{base}/categories/", "mkt", mkt, base)}
<section class="section"><div class="container">
  <div class="section-head"><h2>از مجله‌ی {BRAND}</h2><a class="more" href="{base}/mag/">ورود به مجله‌ی {BRAND} ←</a></div>
  <div class="mag-grid">{mag_html}</div>
</div></section>

<div class="container">
  <div class="banner telegram">
    <div style="font-size:34px">✈️</div>
    <div><h3>کانال تلگرام {BRAND}</h3><p>خلاصه‌های جدید، لیست‌های مطالعاتی و پیشنهادهای سردبیر — هر روز در تلگرام.</p></div>
    <a class="btn" style="background:#fff;color:#1b7fb8" href="https://t.me/chekida_com" target="_blank" rel="noopener">عضویت در کانال</a>
  </div>
  <div class="banner app">
    <div style="font-size:34px">📱</div>
    <div><h3>دانلود اپلیکیشن {BRAND}</h3><p>همه‌چیز ساده‌تر و راحت‌تر + قابلیت دانلود آفلاین</p>
      <div class="store-row">
        <a class="store-btn" href="{base}/download/">🌐 وب‌اپلیکیشن<small>برای کاربران آیفون</small></a>
        <a class="store-btn" href="{base}/download/">🛍 کافه‌بازار<small>برای کاربران اندروید</small></a>
        <a class="store-btn" href="{base}/download/">📦 مایکت<small>برای کاربران اندروید</small></a>
        <a class="store-btn" href="{base}/download/">⬇ دانلود مستقیم<small>فایل APK اندروید</small></a>
      </div>
    </div>
    <button class="btn btn-amber" data-open-modal="iosModal">نصب روی آیفون</button>
  </div>
</div>

<section class="seo"><div class="container">
  <h1>وبسایت و اپلیکیشن خلاصه کتاب</h1>
  <p>{BRAND} وبسایت و اپلیکیشن خلاصه کتاب ها هست. برای خیلی‌از ما که زمان، آرامش فکری یا حتی حوصله‌ی کتاب‌خوندن رو نداریم، خوندن خلاصه کتاب ها بهترین راهکار برای استفاده از مفاهیم غنی کتاب‌ها و رشد و توسعه فردی هست. {BRAND} مثل یک رفیق کتاب‌باز، کتاب‌ها رو به جای تو مطالعه می‌کنه، نکات کلیدی و مهمشون رو استخراج می‌کنه و اون‌ها را در یک قالب خلاصه‌شده بهت ارائه میده تا توی مدت‌زمان کوتاهی بتونی از مفاهیم غنی کتاب‌ها مطلع بشی و از اون‌ها برای رشد و موفقیت در زندگی استفاده کنی.</p>
  <p>نکته‌ی مهم درباره‌ی خلاصه کتاب های {BRAND} اینه که تمام کتاب‌ها با لحن محاوره‌ای روایت میشن؛ درست همون لحنی که ما برای مکالمه‌ی روزمره ازش استفاده می‌کنیم. این اتفاق نه‌تنها باعث میشه تا محتوا رنگ‌و‌بوی جدیدی برای مخاطب داشته باشه و خیلی راحت‌تر باهاش ارتباط برقرار کنه، بلکه انتقال مفهوم رو هم ساده‌تر می‌کنه.</p>
  {seo_html}
</div></section>

<div class="container" style="display:flex;gap:10px;flex-wrap:wrap;padding-bottom:10px">
  <button class="btn btn-ghost" data-open-modal="suggestModal">📚 پیشنهاد کتاب</button>
  <button class="btn btn-ghost" data-open-modal="commentModal">💬 نظرت رو بنویس</button>
</div>
'''
    write("index.html", page("خلاصه کتاب | وبسایت و اپلیکیشن چکیده کتاب ها", body, base))

# ---------- SUMMARY DETAIL ----------
MEN_LEARN = [
    "چطور در شرایط سخت، بعضی‌ها می‌شکنن و به فروپاشی می‌رسن و بعضی‌های دیگه قوی‌تر از قبل میشن؟",
    "چرا داشتن یه دلیل یا معنای مشخص برای زندگی، می‌تونه از هر شرایط سختی مهم‌تر باشه؟",
    "چطور با یافتن معنا در رنج‌های خودت، عبور از اون‌ها رو برای خودت ساده‌تر کنی؟",
    "چرا زندگی در شرایط عدم قطعیت، بدترین رنج برای انسانه و چطور میشه با این شرایط کنار اومد؟",
]
MEN_ABOUT = [
    "اگه دو برادر همسان رو به‌مدت ۳سال به بدترین شکل ممکن شکنجه کنی و به اولی بگی شکنجه‌ش بخشی‌ از یه تمرین ورزشی هست و به دومی هیچ دلیلی برای شکنجه‌کردنش ارائه ندی، برادر اول بعد از ۳ سال به ورزشکاری قوی و با اعتماد به نفس بالا و برادر دوم به انسانی حقیر و سرشار از عقده‌ها و کینه‌ها تبدیل میشه.",
    "شکنجه و رنج برای هر دو یکسان بوده؛ اما چرا انقدر تفاوت در خروجی وجود داشته؟ دکتر فرانکل، نویسنده کتاب انسان در جستجوی معنا باور داره تفاوت در معنایی هست که به رنج می‌بخشیم.",
    "همونطور که در خلاصه کتاب انسان در جستجوی معنا می‌خونیم، اینکه چطور با سختی‌ها و مشقت‌های زندگی کنار بیایم و به اون‌ها واکنش نشون بدی، نهایتا محصول یه «تصمیم شخصی» هست.",
    "این نویسنده و روانشناس یهودی درطول جنگ جهانی دوم صرفا به‌دلیل عقیده توسط رژیم آلمان نازی بازداشت شد و به کار در اردوگاه کار اجباری محکوم شد. پدر، مادر و همسرش توسط آلمانی‌ها کشته شدن و خودش هم هر روز جان‌سپردن انسان‌های بی‌گناه رو در جلوی خودش می‌دید.",
    "توی خلاصه کتاب انسان در جستجوی معنا، نویسنده نشون می‌ده که چطور آدما در دل بدترین شرایط، امید و معنای زندگی رو پیدا می‌کنن و به زندگی‌کردن ادامه می‌دن و موضوع کتاب انسان در جستجوی معنا هم رسیدن به همین معنا و مفهوم در زندگی هست.",
    "زندگی بالا و پایین‌های بسیاری رو داره. هیچ انسانی نیست که روزی رنج رو در زندگی تجربه نکنه؛ اما چیزی که مهمه، خود رنج نیست بلکه نحوه‌ی مواجهه‌ی ما با رنجه. این کتاب کمکت می‌کنه تا با عینک تازه‌ای به سختی‌های زندگی نگاه کنی.",
]
MEN_QUOTES = [
    "میان اتفاق و واکنش یک فضای خالی وجود دارد، در آن فضا قدرت ما برای انتخاب واکنش صحیح نهفته است.",
    "وقتی قادر به تغییردادن وضعیتی نباشید، باید خودتان را تغییر دهید.",
    "معنای زندگی از فرد به فرد، روز به روز، ساعت به ساعت در تغییر است. از این رو آنچه مهم است معنای زندگی به طور اعم نیست، بلکه هر فرد می‌بایست معنی و هدف زندگی خود را در لحظات مختلف دریابد.",
]
MEN_TOC = [
    "موضوع کتاب درباره‌ی چیه؟ یاد می‌گیری که چطور می‌تونی معنای منحصربه‌فرد زندگیت رو خودت کشف کنی",
    "زندگی در اردوگاه آشویتس چه شرایطی داشت و چقدر وحشتناک بود؟",
    "لوگوتراپی چیه و چطور می‌تونه به یافتن معنا کمک کنه؟",
    "سه‌گانه‌ی تراژیک: درد، گناه و مرگ",
    "انسان تحت هر شرایطی، آزادیش رو از دست نمی‌ده",
    "عشق، والاترین معنایی هست که یه‌نفر می‌تونه بهش دست پیدا کنه",
    "خلأ وجودی چیه و چطور زندگی و هر تلاشی رو پوچ و بی‌معنی می‌کنه؟",
    "یافتن معنا از طریق عمل، عشق و رنج",
    "جوهره‌ی لوگوتراپی",
    "آیا فناپذیری و گذرابودنِ زندگی به‌معنی پوچ و بی‌ارزشیِ زندگیه؟",
    "جوهره‌ی وجود",
    "حرف اصلی کتاب",
]
MEN_SIMILAR = ["Bloodlands","fate-of-rome-book-summary","idea-factory-book-summary",
    "volunteer-witold-pilecki-book-summary","the-diary-young-girl-book-summary",
    "agent-sonya-book-summary","nothing-to-envy-book-summary","gulag-archipelago-book-summary"]

def detail(b):
    base = "../.."
    is_men = b["slug"] == "men-search-meaning-book-summary"
    learn = MEN_LEARN if is_men else [
        f"ایده‌ی مرکزی کتاب «{b['title']}» و اینکه چرا برای زندگی امروزت مهمه",
        f"مهم‌ترین درس‌های عملی کتاب از نگاه {b['author']}",
        "چطور این ایده‌ها رو در کار و زندگی روزمره‌ت پیاده کنی",
        "جمع‌بندی نهایی: حرف اصلی کتاب در یک جمله",
    ]
    about = MEN_ABOUT if is_men else [
        f"کتاب «{b['title']}» نوشته‌ی {b['author']} یکی از اون کتاب‌هایی هست که بعد از خوندنش، نگاهت به زندگی و کار عوض می‌شه. توی این خلاصه، مهم‌ترین ایده‌های کتاب رو با لحن محاوره‌ای و ساده برات باز می‌کنیم.",
        f"«{b['tagline']}» — این جمله، خلاصه‌ی حرف اصلی کتابه. توی ادامه‌ی خلاصه، قدم‌به‌قدم جلو می‌ریم و می‌بینیم که نویسنده چطور این ایده رو با مثال‌های واقعی و تجربه‌های شخصی خودش توضیح می‌ده.",
        "این خلاصه برای کسایی نوشته شده که وقت خوندن کتاب کامل رو ندارن، اما می‌خوان از مهم‌ترین درس‌های اون استفاده کنن. در انتهای خلاصه هم یه جمع‌بندی عملی پیدا می‌کنی که می‌تونی از همون روز اول اجراش کنی.",
    ]
    quotes = MEN_QUOTES if is_men else [
        f"حرف اصلی «{b['title']}» اینه: {b['tagline']}",
        "تغییر از جایی شروع می‌شه که تصمیم بگیری عادت‌های قدیمی رو کنار بذاری.",
    ]
    toc = MEN_TOC if is_men else [
        f"موضوع کتاب «{b['title']}» درباره‌ی چیه؟",
        "ایده‌ی مرکزی کتاب و چرا مهمه",
        "مهم‌ترین درس‌های کتاب، قدم‌به‌قدم",
        "مثال‌های واقعی نویسنده",
        "چطور این ایده‌ها رو در زندگی پیاده کنیم؟",
        "جمع‌بندی و حرف اصلی کتاب",
    ]
    if is_men:
        similar_books = []
        for s in MEN_SIMILAR:
            if s in BY_SLUG: similar_books.append(BY_SLUG[s])
        similar_books = (similar_books + by_cat("historical"))[:8]
    else:
        similar_books = [x for x in by_cat(b["categories"][0]) if x["slug"] != b["slug"]][:8]
        if len(similar_books) < 4: similar_books += [x for x in BOOKS if x["slug"] != b["slug"]][:4]

    stars = "★★★★★"[:round(b["rating"])]
    learn_html = "".join(f'<div class="learn-item"><span class="num">{fa(i+1)}</span><p>{html.escape(t)}</p></div>' for i, t in enumerate(learn))
    about_html = "".join(f"<p>{html.escape(p)}</p>" for p in about)
    quotes_html = "".join(f"<blockquote>{html.escape(q)}</blockquote>" for q in quotes)
    toc_html = "".join(f'<li><span class="t-num">{fa(i+1).zfill(2) if len(fa(i+1))<2 else fa(i+1)}</span><span>{html.escape(t)}</span></li>' for i, t in enumerate(toc))
    similar_html = "".join(book_card(x, base) for x in similar_books)

    body = f'''
<div class="container">
  <div class="detail-hero">
    <div class="d-cover"><div class="cover">{cover(b)}</div></div>
    <div class="detail-info">
      <h1>خلاصه کتاب {html.escape(b["title"])}</h1>
      <p class="tagline">{html.escape(b["tagline"])}</p>
      <div class="d-meta">
        <span>زمان مطالعه <b>{b["minutesFa"]} دقیقه</b></span>
        <span>نویسنده <a href="{base}/author/{b["author_en"]}/" style="color:var(--brand);font-weight:800">{html.escape(b["author"])}</a></span>
        <span>دسته‌بندی <a href="{base}/category/{b["categories"][0]}/" style="color:var(--brand);font-weight:800">{html.escape(b["catTitles"])}</a></span>
      </div>
      <div class="d-stats">
        <div class="stat"><b>{b["readers"]} نفر</b>این خلاصه رو خوندن</div>
        <div class="stat"><b>{fa(str(b["rating"]).replace(".", "٫"))} از ۵</b><span class="stars">{stars}</span> ({fa(b["votes"])} نظر)</div>
        <div class="stat"><b>{fa(len(learn))}</b>ایده‌ی کلیدی</div>
      </div>
      <div class="d-actions">
        <button class="btn btn-primary" data-play data-title="{html.escape(b["title"])}" data-author="{html.escape(b["author"])}" data-minutes="{b["minutes"]}">▶ شنیدن</button>
        <a class="btn btn-ghost" href="{base}/subscription/" data-open-modal="subModal">📖 خوندن</a>
        <button class="btn btn-ghost" data-fav="{b["slug"]}">♡ علاقه‌مندی‌ها</button>
        <button class="btn btn-ghost" data-share>↗ اشتراک‌گذاری</button>
      </div>
      {"<p style='font-size:13px;color:var(--muted)'>کتاب رایگان — مطالعه‌ی رایگان</p>" if b.get("free") else "<p style='font-size:13px;color:var(--muted)'>برای مطالعه‌ی این کتاب کافیه ثبت‌نام کنی یا وارد حساب شوی. <a href='"+base+"/account/log-in/' style='color:var(--brand);font-weight:800'>ورود / ثبت‌نام</a></p>"}
      <div style="margin-top:14px">
        <span style="font-size:13px;color:var(--muted)">امتیازت رو ثبت کن: </span>
        {"".join(f'<button class="star-btn" data-value="{i}" style="font-size:20px;color:var(--amber)">★</button>' for i in range(1, 6))}
      </div>
    </div>
  </div>

  <div class="learn-box">
    <h3>از این کتاب چی یاد می‌گیری؟</h3>
    <p style="font-size:14px;color:var(--muted);margin-bottom:10px">{fa(len(learn))} ایده‌ی کلیدی که این خلاصه برات باز می‌کنه!</p>
    {learn_html}
  </div>

  <div class="prose">
    <h2 style="font-size:22px;font-weight:900;margin:24px 0 12px">درباره کتاب {html.escape(b["title"])}</h2>
    {about_html}
    <h3 style="font-size:18px;font-weight:900;margin:20px 0 8px">جملات کتاب {html.escape(b["title"])}</h3>
    {quotes_html}
    <h3 style="font-size:18px;font-weight:900;margin:20px 0 8px">در چه صورت از این کتاب لذت می‌بری</h3>
    <ul style="padding-right:20px;font-size:15px;line-height:2">
      <li>اگه دنبال یه نگاه تازه به زندگی و کار هستی</li>
      <li>اگه وقت خوندن کتاب کامل رو نداری اما می‌خوای درس‌های اصلیش رو یاد بگیری</li>
      <li>اگه می‌خوای ایده‌های این کتاب رو در زندگی روزمره‌ت پیاده کنی</li>
    </ul>
  </div>

  <h2 style="font-size:22px;font-weight:900;margin:30px 0 10px">فهرست مطالب</h2>
  <ol class="toc">{toc_html}</ol>

  <div class="banner telegram" style="margin-top:30px">
    <div style="font-size:30px">✈️</div>
    <div><h3>کانال تلگرام {BRAND}</h3><p>خلاصه‌های جدید و پیشنهادهای سردبیر در تلگرام.</p></div>
    <a class="btn" style="background:#fff;color:#1b7fb8" href="https://t.me/chekida_com" target="_blank" rel="noopener">عضویت</a>
  </div>

  <h2 style="font-size:22px;font-weight:900;margin:26px 0 14px">کتاب‌های مشابه</h2>
  <div class="rail" data-rail="similar">{similar_html}</div>

  <h2 style="font-size:22px;font-weight:900;margin:26px 0 6px">ثبت نظر</h2>
  <form class="comment-form" id="commentForm">
    <input id="cName" placeholder="نام شما">
    <textarea id="cText" rows="3" placeholder="نظرت درباره‌ی این خلاصه چیه؟"></textarea>
    <button class="btn btn-primary" type="submit" style="justify-self:start">ثبت نظر</button>
  </form>
  <div id="commentsList"></div>
</div>'''
    write(f"summary/{b['slug']}/index.html",
          page(f"خلاصه کتاب {b['title']}", body, base, slug=b["slug"]))

# ---------- SUBSCRIPTION ----------
def subscription():
    base = ".."
    plans = [
        ("۱ ماهه", "۱۹۰,۰۰۰", None, None),
        ("۶ ماهه", "۸۹۰,۰۰۰", "۱,۱۴۰,۰۰۰", "۲۱٪"),
        ("۱۲ ماهه", "۹۹۰,۰۰۰", "۲,۲۸۰,۰۰۰", "۵۶٪"),
    ]
    plans_html = "".join(f'''<div class="plan {"selected" if i == 2 else ""}" data-title="{t}" data-price="{p}">
      {off and f'<span class="p-off">{off} تخفیف</span>' or ""}
      <h4>{t}</h4>
      {old and f'<div class="old">{old} تومان</div>' or ""}
      <div class="price">{p}<small> تومان</small></div>
    </div>''' for i, (t, p, old, off) in enumerate(plans))
    body = f'''
<div class="container">
  <div class="page-head" style="text-align:center">
    <h1>مشترک {BRAND} شو</h1>
    <p>دسترسی نامحدود به تمام خلاصه کتاب‌های {BRAND}</p>
  </div>
  <div class="plans">{plans_html}</div>
  <div style="display:flex;gap:10px;max-width:520px;margin:0 auto 8px">
    <input id="discountCode" placeholder="کد تخفیف (امتحان کن: CHEKIDA10)" style="flex:1;border:1px solid var(--line);border-radius:12px;padding:12px 14px">
    <button class="btn btn-ghost" id="discountBtn">اعمال</button>
  </div>
  <div style="max-width:520px;margin:0 auto">
    <button class="btn btn-primary btn-block" id="payBtn">پرداخت — <span id="planTitle">۱۲ ماهه</span>: <span id="planPrice">۹۹۰,۰۰۰</span> تومان</button>
    <p style="text-align:center;font-size:13px;color:var(--muted);margin-top:10px">🔒 پرداخت امن • قابل تمدید • لغو آسان</p>
    <p style="text-align:center;font-size:13px;color:var(--muted)">پرداخت خارج از ایران: برای خرید اشتراک با پرداخت ارزی (دلار) به آیدی تلگرام <a href="https://t.me/chekidasupport" style="color:var(--brand);font-weight:800">@chekidasupport</a> پیام بدید.</p>
  </div>

  <h2 style="font-size:24px;font-weight:900;margin:36px 0 6px;text-align:center">اشتراک {BRAND} چی بهت میده؟</h2>
  <p style="text-align:center;color:var(--muted)">تبدیل لحظات مرده به دقایق زنده برای رشد و یادگیری</p>
  <div class="perks">
    <div class="perk"><h4>📚 بیش از ۵۰۰ خلاصه کتاب</h4><p>صوتی و متنی با موضوعات متنوع</p></div>
    <div class="perk"><h4>⬇ دانلود کتاب‌ها</h4><p>مطالعه حتی وقتایی که نت نیست</p></div>
    <div class="perk"><h4>⏱ صرفه‌جویی در زمان و تمرکز</h4><p>کتاب‌ها رو خلاصه‌شده بخون</p></div>
    <div class="perk"><h4>🎧 روایت محاوره‌ای صوتی</h4><p>تجربه‌ای نو در شنیدن کتاب‌ها</p></div>
  </div>

  <h2 style="font-size:24px;font-weight:900;margin:30px 0 6px;text-align:center">تغییرات ملموس در زندگی مشترکین {BRAND}</h2>
  <p style="text-align:center;color:var(--muted)">براساس آخرین نظرسنجی داخلی</p>
  <div class="stats-row">
    <div class="stat-card"><div class="big">۹۱٪</div><p>به‌طور مشهودی <b>بیشتر از قبل</b> مطالعه می‌کنن.</p></div>
    <div class="stat-card"><div class="big">۷۴٪</div><p>عادت‌های بد رو با <b>عادت‌های خوب</b> جایگزین کردن.</p></div>
    <div class="stat-card"><div class="big">۸۶٪</div><p><b>تغییرات مثبت</b> در افکار و زندگیشون حس کردن.</p></div>
  </div>

  <h2 style="font-size:24px;font-weight:900;margin:30px 0 14px;text-align:center">با {BRAND} ذهنت رو تغذیه کن</h2>
  <div class="chips" style="justify-content:center">
    <span class="chip">وقتی رانندگی می‌کنی</span><span class="chip">وقتی سوار مترو یا اتوبوس هستی</span>
    <span class="chip">وقتی پیاده‌روی می‌کنی</span><span class="chip">وقتی کارهای خونه رو انجام میدی</span>
    <span class="chip">وقتی داری می‌خوابی</span>
  </div>

  <h2 style="font-size:24px;font-weight:900;margin:36px 0 6px;text-align:center">کاربرا درباره {BRAND} چی میگن</h2>
  <p style="text-align:center;color:var(--muted)">۴.۹ از ۵ — بیش از ۱۵۰ هزار نظر</p>
  <div class="testi-grid" style="margin-top:16px">
    <div class="testi"><div class="t-ava">ج</div><p>{BRAND} از اون تجربه‌های جدیدیه که وقتی ازش استفاده می‌کنی، با خودت میگی چرا زودتر همچین چیزی رو پیدا نکردم؟ کتابا انقدر ساده و جذاب تعریف میشن که بعضا متوجه نشدم وقت چطوری گذشته.</p><div class="t-name">جواد امیری</div></div>
    <div class="testi"><div class="t-ava">ن</div><p>من یه زن خانه‌دار هستم. وقتی مشغول کارهای خونه هستم به خلاصه‌های صوتی {BRAND} گوش میدم. هم به کارام می‌رسم هم چیز جدید یاد می‌گیرم. یه‌روز ۶تا خلاصه کتاب گوش کردم!</p><div class="t-name">نادیا طاهرخانی</div></div>
    <div class="testi"><div class="t-ava">ن</div><p>تازه کسب‌وکارم رو راه انداختم. پیداکردن {BRAND} برام مثل یه هدیه آسمونی بود. به‌لطف {BRAND} کلی کتاب خوب خوندم و نگاهم به بیزینس تغییر کرده.</p><div class="t-name">نگار جاجرودی</div></div>
  </div>

  <h2 style="font-size:24px;font-weight:900;margin:36px 0 14px">سوالات متداول</h2>
  <div class="faq">
    <details open><summary>بعد از تهیه‌ی اشتراک به همه‌ی کتاب‌ها دسترسی دارم؟</summary><p>{BRAND} تا امروز بیش‌از ۴۰۰ خلاصه کتاب صوتی و متنی تهیه کرده. وقتی اشتراک تهیه می‌کنی، در طول دوران اشتراکت به تمام خلاصه‌ها دسترسی بی‌قیدوشرط داری.</p></details>
    <details><summary>آیا با تهیه‌ی اشتراک برای همیشه به خلاصه‌ها دسترسی دارم؟</summary><p>خیر. دسترسی صرفاً محدود به مدت‌زمان اشتراکت هست و بعد از پایان آن، برای ادامه‌ی دسترسی نیاز به تمدید اشتراک وجود داره.</p></details>
    <details><summary>کتابی که در دوران اشتراک دانلود کردم، بعد از اتمام اشتراک باز می‌شه؟</summary><p>خیر. بعد از پایان اشتراک، حتی کتاب‌های دانلودشده هم موقتاً غیرقابل‌پخش میشن تا اشتراک رو تمدید کنی.</p></details>
    <details><summary>اگه روی اشتراک فعلیم اشتراک جدیدی بخرم چی میشه؟</summary><p>هیچ اتفاقی برای اشتراک فعلیت نمیفته و اشتراک جدید به اشتراک فعلیت اضافه میشه.</p></details>
    <details><summary>می‌تونم اطلاعات حسابم رو به دیگری بدم تا از اشتراکم استفاده کنه؟</summary><p>فقط دو دستگاه به‌صورت همزمان می‌تونن از یه اشتراک استفاده کنن؛ یکی از طریق وبسایت و یکی از طریق اپلیکیشن.</p></details>
    <details><summary>برای خرید اشتراک از خارج از کشور چطور اقدام کنم؟</summary><p>برای تهیه‌ی اشتراک از خارج، لطفاً به بخش پشتیبانی {BRAND} پیام بده تا راهنمایی بشی. پرداخت از طریق پی‌پال و رمزارز امکان‌پذیر هست.</p></details>
  </div>

  <div class="featured" style="margin-top:30px">
    <div class="f-body" style="text-align:center;flex:1">
      <h3>این دوستی رو امروز شروع کن</h3>
      <p>آغازِ این دوستی، بهترین هدیه‌ایه که می‌تونی به خودت بدی</p>
      <a class="btn btn-primary" href="{base}/subscription/">خرید اشتراک {BRAND}</a>
    </div>
  </div>
</div>'''
    write("subscription/index.html", page("خرید اشتراک", body, base))

# ---------- LISTINGS ----------
def listing(title, books, base, note=""):
    cards = "".join(book_card(b, base) for b in books)
    body = f'''
<div class="container">
  <div class="page-head"><h1>{title}</h1>{note}</div>
  <div class="grid" id="allBooksGrid">{cards}</div>
  <div class="pagination"><span class="active">۱</span><a href="?page=2">۲</a><span>…</span><a href="?page=51">۵۱</a></div>
</div>'''
    return body

def categories_page():
    base = ".."
    cards = "".join(book_card(b, base) for b in BOOKS)
    body = f'''
<div class="container">
  <div class="page-head"><h1>دسته‌بندی</h1><p>همه کتاب‌ها — {fa(len(BOOKS))} خلاصه کتاب</p></div>
  <div style="margin-bottom:18px"><input id="catSearch" placeholder="جستجو در همه کتاب‌ها…" style="width:100%;max-width:480px;border:1px solid var(--line);border-radius:999px;padding:12px 18px;outline:none"></div>
  <div class="chips" style="margin-bottom:22px">
    <a class="chip active" href="{base}/categories/">همه</a>
    {"".join(f'<a class="chip" href="{base}/category/{s}/">{t}</a>' for s, t in CATS.items())}
  </div>
  <div class="grid" id="allBooksGrid">{cards}</div>
  <div class="pagination"><span class="active">۱</span><a href="?page=2">۲</a><span>…</span><a href="?page=51">۵۱</a></div>
</div>'''
    write("categories/index.html", page("دسته‌بندی‌ها", body, base))

def category_page(slug):
    base = "../.."
    books = by_cat(slug)
    title = CATS.get(slug, slug)
    body = listing(f"خلاصه کتاب های {title}", books, base,
                   f'<p style="color:var(--muted)">{fa(len(books))} خلاصه کتاب در دسته‌ی {title}</p>')
    write(f"category/{slug}/index.html", page(f"خلاصه کتاب های {title}", body, base))

def more_page(slug):
    base = "../.."
    if slug == "free-books":
        books, title = free_books(), "خلاصه کتاب‌های رایگان"
    elif slug == "newest":
        books, title = newest(), "تازه‌ترین خلاصه‌ها"
    else:
        books, title = newest(), "صوتی‌ها"
    body = listing(title, books, base)
    write(f"more/{slug}/index.html", page(title, body, base))

# ---------- MAG ----------
def mag_pages():
    base = ".."
    cards = "".join(f'''<a class="mag-card" href="{base}/mag/post/{m["slug"]}/">
      <div class="m-cover"><div class="cover-gen" style="background:{PALETTE[i % len(PALETTE)]}"><span class="cg-brand">مجله‌ی {BRAND}</span><span class="cg-title" style="font-size:14px">{html.escape(m["title"])}</span></div></div>
      <div class="m-body"><span class="m-cat">{html.escape(m["cat"])}</span><h4>{html.escape(m["title"])}</h4>
      <p>{html.escape(m["excerpt"])}</p><div class="m-date">ادامه مطلب » {html.escape(m["date"])}</div></div></a>'''
      for i, m in enumerate(DATA["mag"]))
    body = f'''<div class="container"><div class="page-head"><h1>مجله‌ی {BRAND}</h1><p>مقاله‌ها و راهنماهای {BRAND}</p></div>
    <div class="mag-grid">{cards}</div></div>'''
    write("mag/index.html", page("مجله‌ی چکیدا", body, base))
    for m in DATA["mag"]:
        b2 = "../.."
        body = f'''<div class="container" style="max-width:820px">
          <div class="page-head"><span style="color:var(--brand);font-weight:800;font-size:13px">{html.escape(m["cat"])} • {html.escape(m["date"])}</span>
          <h1 style="font-size:28px;line-height:1.6">{html.escape(m["title"])}</h1></div>
          <div class="prose"><p>{html.escape(m["excerpt"])}</p>
          <p>این مقاله از مجله‌ی {BRAND} منتشر شده و در نسخه‌ی کامل، راهنمای قدم‌به‌قدم و مثال‌های عملی هم دارد. برای خواندن خلاصه‌های مرتبط، به بخش دسته‌بندی‌ها سر بزنید.</p>
          <p>اگر این موضوع برایتان جذاب است، پیشنهاد می‌کنیم خلاصه کتاب‌های مرتبط را هم بخوانید؛ چون {BRAND} کتاب‌ها را با لحن محاوره‌ای و در زمانی کوتاه روایت می‌کند.</p></div>
          <a class="btn btn-primary" href="{b2}/categories/">مشاهده خلاصه کتاب‌ها</a>
        </div>'''
        write(f"mag/post/{m['slug']}/index.html", page(m["title"], body, b2))

# ---------- LOGIN / DOWNLOAD / COLLECTION / AUTHOR / FAVORITES ----------
def misc_pages():
    base = ".."
    login_body = f'''<div class="container"><div class="login-wrap">
      <h1>ورود / ثبت‌نام</h1>
      <p>با شماره موبایل وارد شو؛ کد تأیید برات پیامک می‌شه.</p>
      <form id="loginForm">
        <input id="loginPhone" inputmode="numeric" placeholder="09xxxxxxxxx" maxlength="11">
        <button class="btn btn-primary btn-block" type="submit">دریافت کد تأیید</button>
      </form>
      <div class="divider">یا</div>
      <a class="btn btn-ghost btn-block" href="{base}/subscription/">خرید اشتراک {BRAND}</a>
      <p style="font-size:12px;color:var(--muted);margin-top:14px;text-align:center">با ورود، قوانین و حریم خصوصی {BRAND} را می‌پذیرید. (نسخه‌ی دمو — داده‌ای به سرور ارسال نمی‌شود)</p>
    </div></div>'''
    write("account/log-in/index.html", page("ورود / ثبت‌نام", login_body, base))

    dl_body = f'''<div class="container"><div class="page-head" style="text-align:center">
      <h1>دانلود اپلیکیشن {BRAND}</h1><p>همه‌چیز ساده‌تر و راحت‌تر + قابلیت دانلود آفلاین</p></div>
      <div class="perks" style="max-width:900px;margin:20px auto">
        <div class="perk"><h4>🌐 وب‌اپلیکیشن</h4><p>برای کاربران آیفون — بدون نیاز به نصب</p><a class="btn btn-primary" style="margin-top:10px" href="{base}/">باز کردن وب‌اپ</a></div>
        <div class="perk"><h4>🛍 کافه‌بازار</h4><p>برای کاربران اندروید</p><a class="btn btn-ghost" style="margin-top:10px" href="{base}/download/">دانلود از بازار</a></div>
        <div class="perk"><h4>📦 مایکت</h4><p>برای کاربران اندروید</p><a class="btn btn-ghost" style="margin-top:10px" href="{base}/download/">دانلود از مایکت</a></div>
        <div class="perk"><h4>⬇ دانلود مستقیم</h4><p>فایل APK اندروید</p><a class="btn btn-ghost" style="margin-top:10px" href="{base}/download/">دانلود APK</a></div>
      </div>
      <div style="text-align:center"><button class="btn btn-amber" data-open-modal="iosModal">راهنمای نصب روی آیفون</button></div>
    </div>'''
    write("download/index.html", page("دانلود اپلیکیشن چکیدا", dl_body, base))

    for c in DATA["collections"]:
        b2 = "../.."
        books = by_cat("philosophy")[:6] if "رواقی" in c["title"] else by_cat("historical")[:6] if "ایران" in c["title"] else by_cat("self-development")[:6]
        body = f'''<div class="container"><div class="page-head"><h1>{html.escape(c["title"])}</h1><p>لیست مطالعاتی {BRAND}</p></div>
        <div class="grid">{"".join(book_card(b, b2) for b in books)}</div></div>'''
        write(f"collection/{c['slug']}/index.html", page(c["title"], body, b2))

    authors = {}
    for b in BOOKS: authors.setdefault(b["author_en"], (b["author"], []))[1].append(b)
    for a_en, (a_fa, books) in authors.items():
        b2 = "../.."
        body = f'''<div class="container"><div class="page-head"><h1>خلاصه کتاب‌های {html.escape(a_fa)}</h1><p>{fa(len(books))} خلاصه کتاب از این نویسنده</p></div>
        <div class="grid">{"".join(book_card(b, b2) for b in books)}</div></div>'''
        write(f"author/{a_en}/index.html", page(f"خلاصه کتاب‌های {a_fa}", body, b2))

    fav_body = f'''<div class="container"><div class="page-head"><h1>علاقه‌مندی‌ها</h1><p>کتاب‌هایی که نشان کردی</p></div>
    <div class="grid" id="favGrid"></div></div>'''
    write("favorites/index.html", page("علاقه‌مندی‌ها", fav_body, base))

# ---------- build ----------
def main():
    site = os.path.join(ROOT, "site")
    if os.path.exists(site): shutil.rmtree(site)
    os.makedirs(site)
    shutil.copytree(os.path.join(ROOT, "assets"), os.path.join(site, "assets"))
    home()
    for b in BOOKS: detail(b)
    subscription()
    categories_page()
    for slug in CATS: category_page(slug)
    for slug in ["free-books", "newest", "audio-books"]: more_page(slug)
    mag_pages()
    misc_pages()
    n = sum(len(files) for _, _, files in os.walk(site))
    print(f"OK — generated {n} files into site/")

if __name__ == "__main__":
    main()
