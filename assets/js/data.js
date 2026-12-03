/* ============================================================
   খবর লোড করা — Firestore (যদি কনফিগার করা থাকে),
   না হলে নমুনা খবর (samples.js)।
   ------------------------------------------------------------
   loadArticles() সবসময় { articles, source } ফেরত দেয়,
   যেখানে source "firestore" অথবা "samples"।
   Firestore থেকে খবর না পাওয়া গেলে (কনফিগার হয়নি,
   নেটওয়ার্ক সমস্যা, বা কোনো প্রকাশিত খবর নেই) পাতা
   খালি না থেকে নমুনা খবর দেখায়।
   ============================================================ */
(function () {
  "use strict";

  function toDate(value) {
    if (!value) return new Date(0);
    if (typeof value.toDate === "function") return value.toDate();
    var d = new Date(value);
    return isNaN(d.getTime()) ? new Date(0) : d;
  }

  function normalize(id, data) {
    var body = data.body;
    if (typeof body === "string") body = [body];
    if (!Array.isArray(body)) body = [];
    var tags = [];
    if (Array.isArray(data.tags)) {
      data.tags.forEach(function (t) {
        if (typeof t === "string") {
          var tag = t.trim();
          if (tag) tags.push(tag);
        }
      });
    }
    return {
      id: id,
      title: data.title || "",
      category: data.category || "",
      summary: data.summary || "",
      body: body,
      imageUrl: data.imageUrl || "",
      tags: tags,
      createdAt: toDate(data.createdAt)
    };
  }

  function sampleArticles() {
    return (window.SAMPLE_ARTICLES || []).map(function (a) {
      return normalize(a.id, a);
    });
  }

  /* সংরক্ষিত খবর (ক্যাশ) — লেখা ছাড়া ছবি ছাড়া, যাতে
     দ্বিতীয়বার পাতা খুললে শিরোনাম সঙ্গে সঙ্গে দেখায়;
     তাজা খবর এলে ছবিসহ আবার বসানো হয়। */
  var CACHE_KEY = "desh_articles_v1";
  window.getCachedArticles = function () {
    try {
      var raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr) || !arr.length) return null;
      return arr.map(function (a) {
        a.createdAt = new Date(a.createdAt);
        if (!Array.isArray(a.body)) a.body = [];
        if (!Array.isArray(a.tags)) a.tags = [];
        return a;
      });
    } catch (e) { return null; }
  };
  window.setCachedArticles = function (list) {
    try {
      var lite = list.map(function (a) {
        return {
          id: a.id, title: a.title, category: a.category,
          summary: a.summary, body: a.body || [], imageUrl: "",
          tags: a.tags || [],
          createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : a.createdAt
        };
      });
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(lite));
    } catch (e) { /* জায়গা না থাকলে ক্যাশ বাদ */ }
  };

  window.loadArticles = async function () {
    var configured = false;
    try {
      configured = typeof window.isFirebaseConfigured === "function" && window.isFirebaseConfigured();
    } catch (e) {
      configured = false;
    }

    /* Firebase কনফিগার করা থাকলে নমুনা খবর কখনো দেখানো
       হয় না — ক্ষণিকের নেটওয়ার্ক/লোড সমস্যায় পাঠক যাতে
       ভুল করে নমুনা খবরকে আসল মনে না করে। */
    if (configured && typeof firebase !== "undefined" && firebase.firestore) {
      var lastErr = null;
      for (var attempt = 0; attempt < 2; attempt++) {
        try {
          if (!firebase.apps || firebase.apps.length === 0) {
            firebase.initializeApp(window.FIREBASE_CONFIG);
          }
          var snap = await firebase
            .firestore()
            .collection("articles")
            .where("published", "==", true)
            .limit(20)
            .get();
          var list = [];
          snap.forEach(function (doc) {
            list.push(normalize(doc.id, doc.data()));
          });
          /* নতুন খবর আগে: createdAt অনুযায়ী নামিয়ে সাজানো।
             orderBy() এখানে ব্যবহার করা হয়নি, কারণ published-এর
             উপর শর্ত + createdAt-এর উপর সাজানো একসাথে করলে
             Firestore-এ আলাদা composite index লাগে; index না
             থাকলে query ব্যর্থ হয়ে নমুনা খবর দেখাতো। */
          list.sort(function (a, b) {
            return b.createdAt.getTime() - a.createdAt.getTime();
          });
          return { articles: list, source: "firestore" };
        } catch (err) {
          lastErr = err;
          /* দ্বিতীয় চেষ্টার আগে একটু থামা — ক্ষণিকের সমস্যা
             নিজে নিজে ঠিক হওয়ার সুযোগ দেওয়া। */
          if (attempt === 0) {
            await new Promise(function (resolve) { setTimeout(resolve, 600); });
          }
        }
      }
      console.warn("Firestore থেকে খবর লোড করা যায়নি।", lastErr);
      return { articles: [], source: "error" };
    }

    return { articles: sampleArticles(), source: "samples" };
  };
})();
