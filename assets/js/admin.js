/* ============================================================
   অ্যাডমিন পাতা — খবর প্রকাশ করা
   ------------------------------------------------------------
   - Google সাইন-ইন (Firebase Auth) আবশ্যক।
   - শুধু ADMIN_EMAILS তালিকার ইমেইলগুলোই খবর পোস্ট করতে পারে।
   - Firebase কনফিগার না থাকলে ফরমের বদলে স্পষ্ট নোটিশ
     দেখানো হয়, নীরবে ব্যর্থ হয় না।
   ============================================================ */
(function () {
  "use strict";

  /* অনুমোদিত অ্যাডমিন ইমেইল — প্রয়োজনে এখানে ইমেইল যোগ করুন। */
  var ADMIN_EMAILS = ["muhammadashikmadani08@gmail.com"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function show(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = false;
  }
  function hide(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var configured = false;
    try {
      configured = typeof window.isFirebaseConfigured === "function" && window.isFirebaseConfigured();
    } catch (e) {
      configured = false;
    }

    /* Firebase কনফিগার করা হয়নি — নোটিশ দেখিয়ে থামুন। */
    if (!configured) {
      show("not-configured");
      hide("auth-section");
      hide("post-section");
      return;
    }

    if (typeof firebase === "undefined" || !firebase.auth) {
      var note = document.getElementById("not-configured");
      if (note) {
        note.hidden = false;
        note.textContent = "Firebase লাইব্রেরি লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পাতাটি আবার খুলুন।";
      }
      hide("auth-section");
      hide("post-section");
      return;
    }

    if (firebase.apps.length === 0) {
      firebase.initializeApp(window.FIREBASE_CONFIG);
    }
    var auth = firebase.auth();
    var db = firebase.firestore();

    /* ক্যাটাগরি ড্রপডাউন ভরুন। */
    var catSelect = document.getElementById("f-category");
    if (catSelect) {
      (window.NEWS_CATEGORIES || []).forEach(function (cat) {
        var opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = cat;
        catSelect.appendChild(opt);
      });
    }

    var signinBtn = document.getElementById("signin-btn");
    var signoutBtn = document.getElementById("signout-btn");
    var userInfo = document.getElementById("user-info");

    if (signinBtn) {
      signinBtn.addEventListener("click", function () {
        var provider = new firebase.auth.GoogleAuthProvider();
        auth.signInWithPopup(provider).catch(function (err) {
          var status = document.getElementById("auth-status");
          if (status) status.textContent = "সাইন-ইন করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি");
        });
      });
    }
    if (signoutBtn) {
      signoutBtn.addEventListener("click", function () { auth.signOut(); });
    }

    auth.onAuthStateChanged(function (user) {
      hide("denied");
      hide("post-section");
      if (!user) {
        show("auth-section");
        if (userInfo) userInfo.textContent = "";
        return;
      }
      var email = (user.email || "").toLowerCase();
      var allowed = ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).indexOf(email) !== -1;
      if (userInfo) userInfo.textContent = "সাইন-ইন করা আছে: " + user.email;
      if (allowed) {
        show("post-section");
      } else {
        show("denied");
      }
    });

    /* খবর প্রকাশের ফরম। */
    var form = document.getElementById("post-form");
    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var status = document.getElementById("form-status");
        var title = document.getElementById("f-title").value.trim();
        var category = document.getElementById("f-category").value;
        var summary = document.getElementById("f-summary").value.trim();
        var bodyText = document.getElementById("f-body").value.trim();
        var imageUrl = document.getElementById("f-image").value.trim();

        if (!title || !category || !summary || !bodyText) {
          if (status) status.textContent = "শিরোনাম, ক্যাটাগরি, সারাংশ ও পুরো লেখা — সবগুলো ঘর পূরণ করুন।";
          return;
        }
        var body = bodyText.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
        if (status) status.textContent = "প্রকাশ করা হচ্ছে...";
        try {
          await db.collection("articles").add({
            title: title,
            category: category,
            summary: summary,
            body: body,
            imageUrl: imageUrl,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            published: true
          });
          if (status) status.textContent = "খবরটি প্রকাশ হয়েছে। হোমপেজে দেখতে পাতাটি রিফ্রেশ করুন।";
          form.reset();
        } catch (err) {
          if (status) status.textContent = "প্রকাশ করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি") + " — Firestore নিয়ম (rules) পরীক্ষা করুন।";
        }
      });
    }
  });
})();
