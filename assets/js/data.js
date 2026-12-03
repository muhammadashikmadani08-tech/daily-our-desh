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
            .limit(40)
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
            await new Promise(function (resolve) { setTimeout(resolve, 1200); });
          }
        }
      }
      console.warn("Firestore থেকে খবর লোড করা যায়নি।", lastErr);
      return { articles: [], source: "error" };
    }

    return { articles: sampleArticles(), source: "samples" };
  };
})();
