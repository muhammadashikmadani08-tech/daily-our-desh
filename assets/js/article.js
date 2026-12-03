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

    /* ক্যাশে থাকা খবর দিয়ে লেখাটা সঙ্গে সঙ্গে দেখানো — ছবি
       তাজা খবর এলে বসবে। */
    try {
      var cachedList = window.getCachedArticles ? window.getCachedArticles() : null;
      var cached = cachedList ? cachedList.filter(function (a) { return a.id === id; })[0] : null;
      if (cached) {
        document.title = cached.title + " | Daily Our Desh";
        var cCat = document.getElementById("article-category");
        if (cCat) cCat.textContent = cached.category;
        var cTitle = document.getElementById("article-title");
        if (cTitle) cTitle.textContent = cached.title;
        var cDate = document.getElementById("article-date");
        if (cDate) cDate.textContent = formatRelative(cached.createdAt) + " · " + formatDate(cached.createdAt);
        var cSummary = document.getElementById("article-summary");
        if (cSummary) cSummary.textContent = cached.summary;
        var cBody = document.getElementById("article-body");
        if (cBody && cached.body) {
          cBody.innerHTML = cached.body.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
        }
      }
    } catch (e) { /* ক্যাশ না থাকলে তাজা খবরের অপেক্ষা */ }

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

    /* ভিউ গণনা, লাইক ও মন্তব্য — শুধু Firestore থেকে আসা আসল
       খবর হলে। নমুনা খবরে এই অংশ দেখানো হয় না। */
    var likeRow = document.getElementById("like-row");
    var commentsSection = document.getElementById("comments-section");
    var isLive = result.source === "firestore" && typeof firebase !== "undefined" && !!firebase.firestore;
    if (!isLive) {
      if (likeRow) likeRow.hidden = true;
      if (commentsSection) commentsSection.hidden = true;
    } else {
      var db = firebase.firestore();
      var articleRef = db.collection("articles").doc(id);

      /* ভিউ গণনা — প্রতি ব্রাউজারে একবার। */
      try {
        var viewedKey = "viewed_" + id;
        if (!window.localStorage.getItem(viewedKey)) {
          window.localStorage.setItem(viewedKey, "1");
          db.collection("stats").doc(id).set(
            { views: firebase.firestore.FieldValue.increment(1) },
            { merge: true }
          ).catch(function () { /* গণনা ব্যর্থ হলে চুপচাপ উপেক্ষা */ });
        }
      } catch (e) { /* localStorage না থাকলে গণনা বাদ */ }

      /* লাইক/মন্তব্যের পরিচয়: বেনামি সাইন-ইন। কেউ সাইন-ইন করা
         থাকলে (যেমন অ্যাডমিন) তাঁর সেশন বদলানো হয় না। */
      function ensureUser() {
        return new Promise(function (resolve, reject) {
          try {
            var auth = firebase.auth();
            if (auth.currentUser) { resolve(auth.currentUser); return; }
            var done = false;
            var off = auth.onAuthStateChanged(function (user) {
              if (user && !done) { done = true; off(); resolve(user); }
            });
            auth.signInAnonymously().catch(function (err) {
              if (!done) { done = true; off(); reject(err); }
            });
          } catch (err) { reject(err); }
        });
      }

      function toMs(value) {
        if (!value) return 0;
        if (typeof value.toDate === "function") return value.toDate().getTime();
        var d = new Date(value);
        return isNaN(d.getTime()) ? 0 : d.getTime();
      }

      /* লাইক */
      var likeBtn = document.getElementById("like-btn");
      var likeCountEl = document.getElementById("like-count");
      var likesRef = articleRef.collection("likes");
      var liked = false;
      var likeBusy = false;

      function paintLikeBtn() {
        if (!likeBtn) return;
        likeBtn.textContent = liked ? "👍 লাইক দিয়েছেন ✓" : "👍 লাইক করুন";
        if (liked) likeBtn.classList.add("liked");
        else likeBtn.classList.remove("liked");
      }
      function refreshLikeCount() {
        var done = function (n) {
          if (likeCountEl) likeCountEl.textContent = n + "টি লাইক";
        };
        try {
          likesRef.count().get().then(function (snap) {
            done(snap.data().count);
          }).catch(function () {
            likesRef.get().then(function (snap) { done(snap.size); }).catch(function () { done(0); });
          });
        } catch (e) {
          likesRef.get().then(function (snap) { done(snap.size); }).catch(function () { done(0); });
        }
      }
      function refreshLikedState(user) {
        if (!user) return;
        likesRef.doc(user.uid).get().then(function (doc) {
          liked = doc.exists;
          paintLikeBtn();
        }).catch(function () { /* উপেক্ষা */ });
      }
      if (likeBtn) {
        likeBtn.addEventListener("click", function () {
          if (likeBusy) return;
          likeBusy = true;
          ensureUser().then(function (user) {
            var docRef = likesRef.doc(user.uid);
            var op = liked
              ? docRef.delete()
              : docRef.set({ createdAt: firebase.firestore.FieldValue.serverTimestamp() });
            return op.then(function () { liked = !liked; });
          }).then(function () {
            paintLikeBtn();
            refreshLikeCount();
          }).catch(function () {
            var st = document.getElementById("comment-status");
            if (st) st.textContent = "লাইক দেওয়া যায়নি। আবার চেষ্টা করুন।";
          }).then(function () { likeBusy = false; });
        });
      }
      refreshLikeCount();
      try {
        var authNow = firebase.auth();
        if (authNow.currentUser) refreshLikedState(authNow.currentUser);
        else authNow.onAuthStateChanged(function (u) { if (u) refreshLikedState(u); });
      } catch (e) { /* উপেক্ষা */ }

      /* মন্তব্য */
      var commentForm = document.getElementById("comment-form");
      var commentList = document.getElementById("comment-list");
      var commentStatus = document.getElementById("comment-status");

      function commentDate(value) {
        var ms = toMs(value);
        if (!ms) return "";
        var d = new Date(ms);
        return formatRelative(d) + " · " + formatDate(d);
      }
      function loadComments() {
        if (!commentList) return;
        articleRef.collection("comments").where("approved", "==", true).get().then(function (snap) {
          var list = [];
          snap.forEach(function (doc) {
            var d = doc.data() || {};
            list.push({ name: d.name || "", text: d.text || "", createdAt: d.createdAt });
          });
          /* নতুন মন্তব্য আগে — ক্লায়েন্ট-পক্ষে সাজানো, orderBy() নয়। */
          list.sort(function (a, b) { return toMs(b.createdAt) - toMs(a.createdAt); });
          if (!list.length) {
            commentList.innerHTML = '<p class="comment-empty">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্য করুন।</p>';
            return;
          }
          commentList.innerHTML = list.map(function (c) {
            return '<div class="comment-item"><strong>' + esc(c.name) + "</strong>" +
              '<span class="comment-meta">' + esc(commentDate(c.createdAt)) + "</span>" +
              '<p class="comment-text">' + esc(c.text) + "</p></div>";
          }).join("");
        }).catch(function () {
          if (commentList) commentList.innerHTML = "";
        });
      }
      if (commentForm) {
        commentForm.addEventListener("submit", function (e) {
          e.preventDefault();
          var nameEl = document.getElementById("c-name");
          var textEl = document.getElementById("c-text");
          var name = nameEl.value.trim();
          var text = textEl.value.trim();
          if (!name || !text) {
            if (commentStatus) commentStatus.textContent = "নাম ও মন্তব্য — দুটোই লিখুন।";
            return;
          }
          if (commentStatus) commentStatus.textContent = "পাঠানো হচ্ছে...";
          ensureUser().then(function (user) {
            return articleRef.collection("comments").add({
              name: name.slice(0, 50),
              text: text.slice(0, 500),
              approved: false,
              uid: user.uid,
              createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
          }).then(function () {
            if (commentStatus) commentStatus.textContent = "মন্তব্য জমা হয়েছে। অনুমোদনের পর দেখাবে।";
            commentForm.reset();
          }).catch(function (err) {
            if (commentStatus) commentStatus.textContent = "মন্তব্য পাঠানো যায়নি: " + (err && err.message ? err.message : "আবার চেষ্টা করুন।");
          });
        });
      }
      loadComments();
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
          var thumb = a.imageUrl
            ? '<a href="' + articleUrl(a) + '"><img class="thumb-img thumb-card" src="' + esc(a.imageUrl) + '" alt="" loading="lazy"></a>'
            : '<div class="thumb-placeholder thumb-card"><span>' + esc(a.category || "Daily Our Desh") + "</span></div>";
          return (
            '<article class="news-card">' +
            thumb +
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
