/* ============================================================
   খবরের পাতা — article.html?id=...
   পুরো খবর, শেয়ার লিংক ও সম্পর্কিত খবর দেখায়।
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

  /* ভাঙা ছবি: লিংক খুলতে না পারলে ক্যাটাগরির রঙিন বাক্স দেখায়।
     error ইভেন্ট bubble করে না, তাই capture পর্যায়ে একবারই শোনা হয়। */
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (!t || t.tagName !== "IMG" || !t.classList.contains("article-img")) return;
    var holder = document.createElement("div");
    holder.className = "thumb-placeholder thumb-hero";
    var span = document.createElement("span");
    span.textContent = t.getAttribute("data-cat") || "Daily Our Desh";
    holder.appendChild(span);
    var wrap = document.getElementById("article-image");
    if (wrap) {
      wrap.innerHTML = "";
      wrap.appendChild(holder);
    } else if (t.parentNode) {
      t.parentNode.replaceChild(holder, t);
    }
  }, true);

  document.addEventListener("DOMContentLoaded", async function () {
    var id = "";
    try {
      id = new URLSearchParams(window.location.search).get("id") || "";
    } catch (e) { id = ""; }

    var result = await window.loadArticles();
    var article = result.articles.filter(function (a) { return a.id === id; })[0];

    var notFound = document.getElementById("article-not-found");
    var main = document.getElementById("article-main");
    if (!article) {
      if (notFound) notFound.hidden = false;
      if (main) main.hidden = true;
      return;
    }

    document.title = article.title + " | Daily Our Desh";

    var catEl = document.getElementById("article-category");
    if (catEl) catEl.textContent = article.category;
    var titleEl = document.getElementById("article-title");
    if (titleEl) titleEl.textContent = article.title;
    var dateEl = document.getElementById("article-date");
    if (dateEl) dateEl.textContent = formatRelative(article.createdAt) + " · " + formatDate(article.createdAt);

    var tagsEl = document.getElementById("article-tags");
    if (tagsEl) {
      if (article.tags && article.tags.length) {
        tagsEl.innerHTML = article.tags.map(function (t) {
          return '<span class="tag-chip">' + esc(t) + "</span>";
        }).join("");
      } else {
        tagsEl.innerHTML = "";
      }
    }

    var imgWrap = document.getElementById("article-image");
    if (imgWrap) {
      if (article.imageUrl) {
        imgWrap.innerHTML = '<img class="article-img" data-cat="' + esc(article.category || "Daily Our Desh") + '" src="' + esc(article.imageUrl) + '" alt="">';
      } else {
        imgWrap.innerHTML = '<div class="thumb-placeholder thumb-hero"><span>' + esc(article.category || "Daily Our Desh") + "</span></div>";
      }
    }

    var summaryEl = document.getElementById("article-summary");
    if (summaryEl) summaryEl.textContent = article.summary;

    var bodyEl = document.getElementById("article-body");
    if (bodyEl) {
      bodyEl.innerHTML = article.body.map(function (p) {
        return "<p>" + esc(p) + "</p>";
      }).join("");
    }

    /* শেয়ার লিংক — শেয়ার পেজ থাকলে ছবিসহ প্রিভিউ দেখায়।
       শেয়ার পেজ না থাকলে সাধারণ খবরের লিংকই ব্যবহৃত হয়। */
    var pageUrl = window.location.href;
    var sharePageUrl = "";
    if (window.location.origin && window.location.origin.indexOf("http") === 0) {
      sharePageUrl = window.location.origin + "/share/" + encodeURIComponent(id) + ".html";
    }
    var copyBtn = document.getElementById("share-copy");
    function wireShare(url, isSharePage) {
      var shareLinks = {
        "share-fb": "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url),
        "share-x": "https://twitter.com/intent/tweet?text=" + encodeURIComponent(article.title) + "&url=" + encodeURIComponent(url),
        "share-wa": "https://wa.me/?text=" + encodeURIComponent(article.title + " " + url)
      };
      Object.keys(shareLinks).forEach(function (key) {
        var el = document.getElementById(key);
        if (el) el.href = shareLinks[key];
      });
      if (copyBtn) {
        copyBtn.textContent = isSharePage ? "শেয়ার লিংক কপি করুন" : "লিংক কপি করুন";
        copyBtn.onclick = function () {
          var done = function () { copyBtn.textContent = "কপি হয়েছে ✓"; };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(done, done);
          } else {
            done();
          }
        };
      }
    }
    wireShare(pageUrl, false);
    if (sharePageUrl && window.fetch) {
      fetch(sharePageUrl, { method: "HEAD", cache: "no-store" }).then(function (res) {
        if (res.ok) wireShare(sharePageUrl, true);
      }).catch(function () { /* শেয়ার পেজ নেই — সাধারণ লিংকই থাকবে */ });
    }

    /* সম্পর্কিত খবর — একই ক্যাটাগরির অন্য খবর, সর্বোচ্চ ৩টি। */
    var related = result.articles
      .filter(function (a) { return a.id !== article.id && a.category === article.category; })
      .slice(0, 3);
    var relWrap = document.getElementById("related-grid");
    var relSection = document.getElementById("related-section");
    if (relWrap) {
      if (!related.length) {
        if (relSection) relSection.hidden = true;
      } else {
        relWrap.innerHTML = related.map(function (a) {
          return (
            '<article class="news-card">' +
            '<div class="card-body">' +
            '<span class="cat-label">' + esc(a.category) + "</span>" +
            '<h3><a href="' + articleUrl(a) + '">' + esc(a.title) + "</a></h3>" +
            '<time class="card-date">' + esc(formatRelative(a.createdAt)) + "</time>" +
            "</div></article>"
          );
        }).join("");
      }
    }
  });
})();
