/* ============================================================
   হোমপেজ — ব্রেকিং টিকার, হিরো খবর, ক্যাটাগরি ব্লক,
   সেরা ৫ ছবিসহ কার্ড, সর্বশেষ সংবাদের গ্রিড ও ক্যাটাগরি ফিল্টার।
   ============================================================ */
(function () {
  "use strict";

  var BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  var BN_MONTHS = [
    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"
  ];

  function toBn(n) {
    return String(n).replace(/[0-9]/g, function (d) { return BN_DIGITS[+d]; });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function formatDate(date) {
    return toBn(date.getDate()) + " " + BN_MONTHS[date.getMonth()] + ", " + toBn(date.getFullYear());
  }

  function formatRelative(date) {
    var diff = Date.now() - date.getTime();
    if (diff < 60 * 1000) return "এখনই";
    var m = Math.floor(diff / (60 * 1000));
    if (m < 60) return toBn(m) + " মিনিট আগে";
    var h = Math.floor(m / 60);
    if (h < 24) return toBn(h) + " ঘণ্টা আগে";
    var d = Math.floor(h / 24);
    if (d < 7) return toBn(d) + " দিন আগে";
    return formatDate(date);
  }

  function articleUrl(a) {
    return "article.html?id=" + encodeURIComponent(a.id);
  }

  function thumbHTML(a, sizeClass) {
    if (a.imageUrl) {
      return '<img class="thumb-img ' + sizeClass + '" src="' + esc(a.imageUrl) + '" alt="" loading="lazy" data-cat="' + esc(a.category || "Daily Our Desh") + '">';
    }
    return '<div class="thumb-placeholder ' + sizeClass + '"><span>' + esc(a.category || "Daily Our Desh") + "</span></div>";
  }

  /* ভাঙা ছবি: লিংক খুলতে না পারলে একই ক্যাটাগরির রঙিন বাক্স দেখায়।
     error ইভেন্ট bubble করে না, তাই capture পর্যায়ে একবারই শোনা হয়। */
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (!t || t.tagName !== "IMG" || !t.classList.contains("thumb-img")) return;
    var sizeClass = "";
    ["thumb-hero", "thumb-card", "thumb-small", "thumb-top5"].forEach(function (c) {
      if (t.classList.contains(c)) sizeClass = c;
    });
    var holder = document.createElement("div");
    holder.className = "thumb-placeholder " + sizeClass;
    var span = document.createElement("span");
    span.textContent = t.getAttribute("data-cat") || "Daily Our Desh";
    holder.appendChild(span);
    if (t.parentNode) t.parentNode.replaceChild(holder, t);
  }, true);

  function cardHTML(a) {
    return (
      '<article class="news-card">' +
      '<a href="' + articleUrl(a) + '">' + thumbHTML(a, "thumb-card") + "</a>" +
      '<div class="card-body">' +
      '<span class="cat-label">' + esc(a.category) + "</span>" +
      '<h3><a href="' + articleUrl(a) + '">' + esc(a.title) + "</a></h3>" +
      '<p class="card-summary">' + esc(a.summary) + "</p>" +
      '<time class="card-date">' + esc(formatRelative(a.createdAt)) + "</time>" +
      "</div></article>"
    );
  }

  function renderTicker(articles) {
    var track = document.getElementById("ticker-track");
    if (!track) return;
    var latest = articles.slice(0, 5);
    var items = latest.map(function (a) {
      return '<a class="ticker-item" href="' + articleUrl(a) + '">' + esc(a.title) + "</a>";
    }).join('<span class="ticker-dot">•</span>');
    /* নিরবচ্ছিন্ন স্ক্রলের জন্য একই কনটেন্ট দুইবার বসানো হয়। */
    track.innerHTML = '<div class="ticker-set">' + items + '</div><div class="ticker-set" aria-hidden="true">' + items + "</div>";
  }

  function renderHero(a) {
    var el = document.getElementById("hero");
    if (!el || !a) return;
    el.innerHTML =
      '<article class="hero-card">' +
      '<a href="' + articleUrl(a) + '">' + thumbHTML(a, "thumb-hero") + "</a>" +
      '<div class="hero-body">' +
      '<span class="cat-label">প্রধান খবর · ' + esc(a.category) + "</span>" +
      '<h2><a href="' + articleUrl(a) + '">' + esc(a.title) + "</a></h2>" +
      '<p class="hero-summary">' + esc(a.summary) + "</p>" +
      '<time class="card-date">' + esc(formatRelative(a.createdAt)) + " · " + esc(formatDate(a.createdAt)) + "</time>" +
      "</div></article>";
  }

  function renderTop5(articles) {
    var el = document.getElementById("top5-list");
    if (!el) return;
    el.innerHTML = articles.slice(0, 4).map(function (a) {
      return (
        '<article class="top5-card">' +
        '<a href="' + articleUrl(a) + '">' + thumbHTML(a, "thumb-top5") + "</a>" +
        '<div class="top5-card-body">' +
        '<span class="cat-label">' + esc(a.category) + "</span>" +
        '<h3><a href="' + articleUrl(a) + '">' + esc(a.title) + "</a></h3>" +
        '<time class="card-date">' + esc(formatRelative(a.createdAt)) + "</time>" +
        "</div></article>"
      );
    }).join("");
  }

  function renderCategoryBlocks(articles) {
    var wrap = document.getElementById("category-blocks");
    if (!wrap) return;
    var featured = ["জাতীয়", "রাজনীতি", "খেলা", "শিক্ষা"];
    var html = "";
    featured.forEach(function (cat) {
      var items = articles.filter(function (a) { return a.category === cat; }).slice(0, 3);
      if (!items.length) return;
      html +=
        '<section class="cat-block"><h2 class="section-title"><a href="index.html?cat=' +
        encodeURIComponent(cat) + '">' + esc(cat) + "</a></h2>" +
        items.map(function (a) {
          return (
            '<article class="block-item">' +
            '<a href="' + articleUrl(a) + '">' + thumbHTML(a, "thumb-small") + "</a>" +
            '<div><h3><a href="' + articleUrl(a) + '">' + esc(a.title) + "</a></h3>" +
            '<time class="card-date">' + esc(formatRelative(a.createdAt)) + "</time></div>" +
            "</article>"
          );
        }).join("") + "</section>";
    });
    wrap.innerHTML = html;
  }

  var allArticles = [];
  var activeCat = "সবগুলো";
  var searchQuery = "";

  function matchesSearch(a) {
    if (!searchQuery) return true;
    var q = searchQuery.toLowerCase();
    return (a.title + " " + a.summary + " " + a.category).toLowerCase().indexOf(q) !== -1;
  }

  function renderGrid() {
    var grid = document.getElementById("news-grid");
    if (!grid) return;
    var list = allArticles.filter(function (a) {
      return (activeCat === "সবগুলো" || a.category === activeCat) && matchesSearch(a);
    });
    if (list.length) {
      grid.innerHTML = list.map(cardHTML).join("");
    } else if (searchQuery) {
      grid.innerHTML = '<p class="empty-note">“' + esc(searchQuery) + '” লিখে কোনো খবর পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজে দেখুন।</p>';
    } else if (activeCat !== "সবগুলো") {
      grid.innerHTML = '<p class="empty-note">এই ক্যাটাগরিতে এখন কোনো খবর নেই।</p>';
    } else {
      grid.innerHTML = '<p class="empty-note">এখনো কোনো খবর প্রকাশ হয়নি।</p>';
    }
    var chips = document.querySelectorAll(".filter-chip");
    chips.forEach(function (chip) {
      chip.classList.toggle("active", chip.getAttribute("data-cat") === activeCat);
      chip.setAttribute("aria-pressed", chip.getAttribute("data-cat") === activeCat ? "true" : "false");
    });
  }

  function renderChips() {
    var wrap = document.getElementById("filter-chips");
    if (!wrap) return;
    var cats = ["সবগুলো"].concat(window.NEWS_CATEGORIES || []);
    wrap.innerHTML = cats.map(function (cat) {
      return '<button type="button" class="filter-chip" data-cat="' + esc(cat) + '">' + esc(cat) + "</button>";
    }).join("");
    wrap.addEventListener("click", function (e) {
      var chip = e.target.closest(".filter-chip");
      if (!chip) return;
      activeCat = chip.getAttribute("data-cat");
      renderGrid();
    });
  }

  function renderNav() {
    var nav = document.getElementById("main-nav");
    if (!nav) return;
    var cats = window.NEWS_CATEGORIES || [];
    nav.innerHTML = '<a href="index.html">প্রচ্ছদ</a>' + cats.map(function (cat) {
      return '<a href="index.html?cat=' + encodeURIComponent(cat) + '">' + esc(cat) + "</a>";
    }).join("");
  }

  function readCatParam() {
    try {
      var params = new URLSearchParams(window.location.search);
      var cat = params.get("cat");
      if (cat && (window.NEWS_CATEGORIES || []).indexOf(cat) !== -1) activeCat = cat;
      searchQuery = (params.get("q") || "").trim();
    } catch (e) { /* প্যারামিটার না থাকলে সবগুলো দেখাবে */ }
  }

  document.addEventListener("DOMContentLoaded", async function () {
    var dateEl = document.getElementById("today-date");
    if (dateEl) {
      var now = new Date();
      var days = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
      dateEl.textContent = days[now.getDay()] + ", " + formatDate(now);
    }

    renderNav();
    renderChips();
    readCatParam();

    /* লোড হওয়ার সময় খালি না দেখিয়ে বার্তা দেখানো। */
    var gridEl = document.getElementById("news-grid");
    if (gridEl) gridEl.innerHTML = '<p class="empty-note">খবর লোড হচ্ছে...</p>';

    /* ক্যাশে থাকা খবর আগে দেখানো, তারপর তাজা খবর এনে মেলানো। */
    function showResult(result) {
      /* খবর লোড ব্যর্থ হলে নমুনা খবর দেখানো হয় না — ভুল বার্তা। */
      if (result.source === "error") {
        var titleEl = document.getElementById("latest-title");
        if (titleEl) titleEl.textContent = "খবর লোড করা যায়নি";
        var heroEl = document.getElementById("hero");
        if (heroEl) heroEl.innerHTML = "";
        var top5El = document.getElementById("top5-section");
        if (top5El) top5El.hidden = true;
        var blocksEl = document.getElementById("category-blocks");
        if (blocksEl) blocksEl.innerHTML = "";
        if (gridEl) {
          gridEl.innerHTML = '<p class="empty-note">খবর লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে পাতাটি <a href="index.html">আবার লোড করুন</a>।</p>';
        }
        return;
      }

      allArticles = result.articles;

      var notice = document.getElementById("sample-notice");
      if (notice && result.source === "samples") notice.hidden = false;

      renderTicker(allArticles);
      renderHero(allArticles[0]);
      renderTop5(allArticles);
      renderCategoryBlocks(allArticles);
      renderGrid();

      /* অনুসন্ধান মোড: রেন্ডারের পরে হিরো/সেরা ৫/ক্যাটাগরি
         ব্লক লুকিয়ে শুধু মিলে যাওয়া খবর দেখানো হয়। */
      if (searchQuery) {
        var heroSection = document.getElementById("hero");
        if (heroSection) heroSection.innerHTML = "";
        var top5Section = document.getElementById("top5-section");
        if (top5Section) top5Section.hidden = true;
        var catBlocks = document.getElementById("category-blocks");
        if (catBlocks) catBlocks.innerHTML = "";
        var latestTitle = document.getElementById("latest-title");
        if (latestTitle) latestTitle.textContent = "অনুসন্ধানের ফলাফল";
      }
    }

    function signature(list) {
      return list.map(function (a) { return a.id + ":" + (a.imageUrl ? "1" : "0"); }).join("|");
    }

    var cachedList = null;
    try { cachedList = window.getCachedArticles ? window.getCachedArticles() : null; } catch (e) { cachedList = null; }
    var shownCached = false;
    if (cachedList && cachedList.length) {
      showResult({ articles: cachedList, source: "firestore" });
      shownCached = true;
    }

    var result = await window.loadArticles();

    if (result.source === "error") {
      if (!shownCached) showResult(result);
      return;
    }

    if (window.setCachedArticles) window.setCachedArticles(result.articles);
    /* ক্যাশের সঙ্গে তাজা তালিকা একই হলে আবার বসানোর দরকার নেই। */
    if (shownCached && signature(cachedList) === signature(result.articles)) return;
    showResult(result);
  });
})();
