/* ============================================================
   ফুটার — সম্পাদক/অফিস/ফোন/ইমেইল ও বিভাগসমূহ।
   ডিফল্ট তথ্য নিচে লেখা; অ্যাডমিন Firestore-এ
   settings/site ডকুমেন্টে বদলালে সেটাই দেখাবে।
   Firebase না থাকলে বা পড়তে না পারলে ডিফল্টই থাকে,
   তাই পাতা কখনো খালি ফুটার দেখায় না।
   ============================================================ */
(function () {
  "use strict";

  var DEFAULTS = {
    editorName: "মুহাম্মদ আশিক মাদানী",
    office: "দৌলতখান, ভোলা, বাংলাদেশ",
    phone: "+8801613715797",
    email: "info@dailyourbhola.com"
  };

  var FALLBACK_CATEGORIES = [
    "জাতীয়", "রাজনীতি", "আন্তর্জাতিক", "খেলা",
    "শিক্ষা", "স্বাস্থ্য", "ধর্ম", "প্রবাস", "চাকরি"
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function applySettings(s) {
    var nameEl = document.getElementById("footer-editor-name");
    if (nameEl && s.editorName) nameEl.textContent = s.editorName;
    var officeEl = document.getElementById("footer-office");
    if (officeEl && s.office) officeEl.textContent = s.office;
    var phoneEl = document.getElementById("footer-phone");
    if (phoneEl && s.phone) {
      phoneEl.textContent = s.phone;
      phoneEl.setAttribute("href", "tel:" + s.phone.replace(/[\s-]/g, ""));
    }
    var emailEl = document.getElementById("footer-email");
    if (emailEl && s.email) {
      emailEl.textContent = s.email;
      emailEl.setAttribute("href", "mailto:" + s.email);
    }
  }

  function renderCategories() {
    var wrap = document.getElementById("category-chips");
    if (!wrap) return;
    var cats = window.NEWS_CATEGORIES || FALLBACK_CATEGORIES;
    wrap.innerHTML = cats.map(function (cat) {
      return '<a class="category-chip" href="index.html?cat=' +
        encodeURIComponent(cat) + '">' + esc(cat) + "</a>";
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var yearEl = document.getElementById("footer-year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    applySettings(DEFAULTS);
    renderCategories();

    /* Firestore-এ সংরক্ষিত ফুটার তথ্য থাকলে সেটা দেখাও। */
    try {
      var configured = typeof window.isFirebaseConfigured === "function" && window.isFirebaseConfigured();
      if (!configured || typeof firebase === "undefined" || !firebase.firestore) return;
      if (!firebase.apps || firebase.apps.length === 0) {
        firebase.initializeApp(window.FIREBASE_CONFIG);
      }
      firebase.firestore().collection("settings").doc("site").get()
        .then(function (doc) {
          if (!doc.exists) return;
          var d = doc.data() || {};
          applySettings({
            editorName: d.editorName || DEFAULTS.editorName,
            office: d.office || DEFAULTS.office,
            phone: d.phone || DEFAULTS.phone,
            email: d.email || DEFAULTS.email
          });
        })
        .catch(function () { /* ডিফল্টই থাকবে */ });
    } catch (e) { /* ডিফল্টই থাকবে */ }
  });
})();
