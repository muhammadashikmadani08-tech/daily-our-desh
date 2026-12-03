/* ============================================================
   অ্যাডমিন পাতা — খবর প্রকাশ, এডিট ও ডিলিট করা
   ------------------------------------------------------------
   - Google সাইন-ইন (Firebase Auth) আবশ্যক।
   - শুধু ADMIN_EMAILS তালিকার ইমেইলগুলোই খবর পোস্ট করতে পারে।
   - Firebase কনফিগার না থাকলে ফরমের বদলে স্পষ্ট নোটিশ
     দেখানো হয়, নীরবে ব্যর্থ হয় না।
   - প্রকাশিত খবরের তালিকা থেকে এডিট/ডিলিট করা যায়।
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

  /* কমা দিয়ে আলাদা করা ট্যাগ লেখা থেকে সর্বোচ্চ ১০টি আলাদা ট্যাগ বানায়। */
  function parseTags(str) {
    var seen = {};
    var tags = [];
    String(str || "").split(",").forEach(function (part) {
      var tag = part.trim();
      if (tag && !seen[tag]) {
        seen[tag] = true;
        tags.push(tag);
      }
    });
    return tags.slice(0, 10);
  }

  function toDate(value) {
    if (!value) return new Date(0);
    if (typeof value.toDate === "function") return value.toDate();
    var d = new Date(value);
    return isNaN(d.getTime()) ? new Date(0) : d;
  }

  function formatListDate(value) {
    var d = toDate(value);
    if (!d || d.getTime() === 0) return "";
    try {
      return d.toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" });
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  /* ছবি ছোট করে JPEG data URL বানায়। লম্বা দিক maxSide পিক্সেলের বেশি
     হলে অনুপাত ঠিক রেখে ছোট করা হয়। */
  function drawCompressed(img, maxSide, quality) {
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    var scale = 1;
    var longSide = Math.max(w, h);
    if (longSide > maxSide) scale = maxSide / longSide;
    var canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    var ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  }

  /* ফোনের ছবি পড়ে ছোট JPEG data URL ফেরত দেয়। Firestore-এর ১ MiB
     সীমার মধ্যে রাখতে data URL ৭০০,০০০ অক্ষরের বেশি হলে আরও ছোট
     করে চেষ্টা করা হয়; তাতেও না হলে ছোট ছবি চাওয়া হয়। */
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = null;
      try {
        url = URL.createObjectURL(file);
      } catch (e) {
        reject(new Error("ছবিটি পড়া যায়নি। অন্য ছবি বেছে নিন।"));
        return;
      }
      var img = new Image();
      img.onload = function () {
        var result = null;
        try {
          result = drawCompressed(img, 1200, 0.82);
          if (result.length > 700000) {
            result = drawCompressed(img, 800, 0.7);
          }
          if (result.length > 700000) {
            throw new Error("ছবিটি অনেক বড়। আরও ছোট ছবি বেছে নিন।");
          }
        } catch (e) {
          if (url) URL.revokeObjectURL(url);
          reject(e instanceof Error ? e : new Error("ছবিটি ছোট করা যায়নি। অন্য ছবি বেছে নিন।"));
          return;
        }
        if (url) URL.revokeObjectURL(url);
        resolve(result);
      };
      img.onerror = function () {
        if (url) URL.revokeObjectURL(url);
        reject(new Error("ছবিটি খোলা যায়নি। অন্য ছবি বেছে নিন।"));
      };
      img.src = url;
    });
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

    /* এডিট অবস্থা: খালি থাকলে নতুন খবর, আইডি থাকলে ওই খবর আপডেট হবে। */
    var editingId = "";
    var form = document.getElementById("post-form");
    var submitBtn = document.getElementById("submit-btn");
    var cancelBtn = document.getElementById("cancel-edit");
    var fileInput = document.getElementById("f-image-file");
    var previewImg = document.getElementById("f-image-preview");
    var previewUrl = "";

    /* বেছে নেওয়া ছবির ফাইল ও প্রিভিউ মুছে ফেলে। */
    function clearImageFile() {
      if (fileInput) fileInput.value = "";
      if (previewImg) {
        previewImg.hidden = true;
        previewImg.removeAttribute("src");
      }
      if (previewUrl) {
        try { URL.revokeObjectURL(previewUrl); } catch (e) { /* উপেক্ষা করুন */ }
        previewUrl = "";
      }
    }

    /* ফোন থেকে ছবি বেছে নিলে প্রিভিউ দেখায়; ছবি না হলে জানিয়ে দেয়। */
    if (fileInput) {
      fileInput.addEventListener("change", function () {
        var file = fileInput.files && fileInput.files[0];
        var status = document.getElementById("form-status");
        if (previewUrl) {
          try { URL.revokeObjectURL(previewUrl); } catch (e) { /* উপেক্ষা করুন */ }
          previewUrl = "";
        }
        if (!file) {
          if (previewImg) {
            previewImg.hidden = true;
            previewImg.removeAttribute("src");
          }
          return;
        }
        if (!file.type || file.type.indexOf("image/") !== 0) {
          if (status) status.textContent = "শুধু ছবির ফাইল বেছে নিন (JPG, PNG ইত্যাদি)।";
          fileInput.value = "";
          if (previewImg) {
            previewImg.hidden = true;
            previewImg.removeAttribute("src");
          }
          return;
        }
        previewUrl = URL.createObjectURL(file);
        if (previewImg) {
          previewImg.src = previewUrl;
          previewImg.hidden = false;
        }
      });
    }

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

    function exitEditMode() {
      editingId = "";
      if (form) form.reset();
      clearImageFile();
      if (submitBtn) submitBtn.textContent = "প্রকাশ করুন";
      if (cancelBtn) cancelBtn.hidden = true;
    }

    function startEdit(article) {
      editingId = article.id;
      clearImageFile();
      var titleEl = document.getElementById("f-title");
      if (titleEl) titleEl.value = article.title || "";
      if (catSelect) catSelect.value = article.category || "";
      var summaryEl = document.getElementById("f-summary");
      if (summaryEl) summaryEl.value = article.summary || "";
      var bodyEl = document.getElementById("f-body");
      if (bodyEl) bodyEl.value = (article.body || []).join("\n\n");
      var imageEl = document.getElementById("f-image");
      /* আগের ছবি data URL হলে (আপলোড করা ছবি) লিংকের ঘরে দেখানো হয় না —
         ছবিটি ইতিমধ্যে সংরক্ষিত আছে; নতুন ছবি বেছে নিলে সেটি বদলে যাবে। */
      if (imageEl) imageEl.value = (article.imageUrl && article.imageUrl.indexOf("data:") !== 0) ? article.imageUrl : "";
      var tagsEl = document.getElementById("f-tags");
      if (tagsEl) tagsEl.value = (article.tags || []).join(", ");
      if (submitBtn) submitBtn.textContent = "আপডেট করুন";
      if (cancelBtn) cancelBtn.hidden = false;
      var status = document.getElementById("form-status");
      if (status) status.textContent = "";
      if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    /* সংখ্যা বাংলা অঙ্কে দেখায় (না পারলে যেমন আছে তেমন)। */
    function formatCount(n) {
      try { return Number(n).toLocaleString("bn-BD"); } catch (e) { return String(n); }
    }

    /* অনুমোদনের অপেক্ষায় থাকা মন্তব্য — সব খবর থেকে এক জায়গায়। */
    function loadPendingComments(articles) {
      var wrap = document.getElementById("pending-comments");
      var status = document.getElementById("comment-status");
      if (!wrap) return;
      if (status) status.textContent = "মন্তব্য লোড হচ্ছে...";
      var titles = {};
      articles.forEach(function (a) { titles[a.id] = a.title; });
      var jobs = articles.map(function (a) {
        return db.collection("articles").doc(a.id).collection("comments").where("approved", "==", false).get().then(function (snap) {
          var out = [];
          snap.forEach(function (doc) {
            var d = doc.data() || {};
            out.push({ articleId: a.id, id: doc.id, name: d.name || "", text: d.text || "", createdAt: d.createdAt });
          });
          return out;
        }).catch(function () { return []; });
      });
      Promise.all(jobs).then(function (groups) {
        var pending = [];
        groups.forEach(function (g) { g.forEach(function (c) { pending.push(c); }); });
        /* পুরনো মন্তব্য আগে — ক্লায়েন্ট-পক্ষে সাজানো, orderBy() নয়। */
        pending.sort(function (a, b) { return toDate(a.createdAt).getTime() - toDate(b.createdAt).getTime(); });
        if (!pending.length) {
          wrap.innerHTML = "";
          if (status) status.textContent = "যাচাইয়ের অপেক্ষায় কোনো মন্তব্য নেই।";
          return;
        }
        if (status) status.textContent = "";
        wrap.innerHTML = pending.map(function (c) {
          return '<div class="comment-review">' +
            "<strong>" + esc(c.name) + "</strong>" +
            '<span class="comment-meta">' + esc(titles[c.articleId] || "") + (formatListDate(c.createdAt) ? " · " + esc(formatListDate(c.createdAt)) : "") + "</span>" +
            '<p class="comment-text">' + esc(c.text) + "</p>" +
            '<div class="manage-actions">' +
            '<button type="button" class="btn-small" data-approve="' + esc(c.articleId) + ":" + esc(c.id) + '">অনুমোদন করুন</button>' +
            '<button type="button" class="btn-small btn-danger" data-remove-comment="' + esc(c.articleId) + ":" + esc(c.id) + '">মুছুন</button>' +
            "</div></div>";
        }).join("");
        wrap.querySelectorAll("[data-approve]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var parts = btn.getAttribute("data-approve").split(":");
            db.collection("articles").doc(parts[0]).collection("comments").doc(parts[1]).update({ approved: true }).then(function () {
              loadArticleList();
            }).catch(function (err) {
              if (status) status.textContent = "অনুমোদন করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি");
            });
          });
        });
        wrap.querySelectorAll("[data-remove-comment]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (btn.getAttribute("data-confirm") !== "1") {
              btn.setAttribute("data-confirm", "1");
              btn.textContent = "নিশ্চিত মুছুন?";
              setTimeout(function () { btn.removeAttribute("data-confirm"); btn.textContent = "মুছুন"; }, 4000);
              return;
            }
            var parts = btn.getAttribute("data-remove-comment").split(":");
            db.collection("articles").doc(parts[0]).collection("comments").doc(parts[1]).delete().then(function () {
              loadArticleList();
            }).catch(function (err) {
              if (status) status.textContent = "মোছা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি");
            });
          });
        });
      });
      /* প্রকাশিত মন্তব্য — অ্যাডমিন চাইলে মুছে ফেলতে পারে। */
      var approvedWrap = document.getElementById("approved-comments");
      if (approvedWrap) {
        var jobs2 = articles.map(function (a) {
          return db.collection("articles").doc(a.id).collection("comments").where("approved", "==", true).get().then(function (snap) {
            var out = [];
            snap.forEach(function (doc) {
              var d = doc.data() || {};
              out.push({ articleId: a.id, id: doc.id, name: d.name || "", text: d.text || "", createdAt: d.createdAt });
            });
            return out;
          }).catch(function () { return []; });
        });
        Promise.all(jobs2).then(function (groups) {
          var list = [];
          groups.forEach(function (g) { g.forEach(function (c) { list.push(c); }); });
          list.sort(function (a, b) { return toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime(); });
          if (!list.length) {
            approvedWrap.innerHTML = '<p class="comment-empty">কোনো প্রকাশিত মন্তব্য নেই।</p>';
            return;
          }
          approvedWrap.innerHTML = list.map(function (c) {
            return '<div class="comment-review">' +
              "<strong>" + esc(c.name) + "</strong>" +
              '<span class="comment-meta">' + esc(titles[c.articleId] || "") + (formatListDate(c.createdAt) ? " · " + esc(formatListDate(c.createdAt)) : "") + "</span>" +
              '<p class="comment-text">' + esc(c.text) + "</p>" +
              '<div class="manage-actions">' +
              '<button type="button" class="btn-small btn-danger" data-remove-approved="' + esc(c.articleId) + ":" + esc(c.id) + '">মুছুন</button>' +
              "</div></div>";
          }).join("");
          approvedWrap.querySelectorAll("[data-remove-approved]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              if (btn.getAttribute("data-confirm") !== "1") {
                btn.setAttribute("data-confirm", "1");
                btn.textContent = "নিশ্চিত মুছুন?";
                setTimeout(function () { btn.removeAttribute("data-confirm"); btn.textContent = "মুছুন"; }, 4000);
                return;
              }
              var parts = btn.getAttribute("data-remove-approved").split(":");
              db.collection("articles").doc(parts[0]).collection("comments").doc(parts[1]).delete().then(function () {
                loadArticleList();
              }).catch(function (err) {
                if (status) status.textContent = "মোছা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি");
              });
            });
          });
        });
      }
    }

    /* শেয়ার পেজের লিংক — ফেসবুক/হোয়াটসঅ্যাপে খবরের নিজের ছবিসহ
       প্রিভিউ দেখায়। শেয়ার পেজটি আলাদাভাবে তৈরি করতে হয়। */
    function sharePageUrl(id) {
      return window.location.origin + "/share/" + encodeURIComponent(id) + ".html";
    }

    /* পুরনো ব্রাউজারের জন্য ক্লিপবোর্ড ফলব্যাক। */
    function fallbackCopy(text) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      try { ta.select(); document.execCommand("copy"); } catch (e) { /* উপেক্ষা করুন */ }
      document.body.removeChild(ta);
    }

    function copyText(text, done) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      } else {
        fallbackCopy(text);
        done();
      }
    }

    /* প্রকাশিত খবরের তালিকা — এডিট ও ডিলিট বোতামসহ। */
    function loadArticleList() {
      var listEl = document.getElementById("article-list");
      var listStatus = document.getElementById("list-status");
      if (!listEl) return;
      if (listStatus) listStatus.textContent = "খবর লোড হচ্ছে...";
      db.collection("articles").get().then(function (snap) {
        var articles = [];
        snap.forEach(function (doc) {
          var data = doc.data() || {};
          var body = data.body;
          if (typeof body === "string") body = [body];
          if (!Array.isArray(body)) body = [];
          var tags = [];
          if (Array.isArray(data.tags)) {
            data.tags.forEach(function (t) {
              if (typeof t === "string" && t.trim()) tags.push(t.trim());
            });
          }
          articles.push({
            id: doc.id,
            title: data.title || "",
            category: data.category || "",
            summary: data.summary || "",
            body: body,
            imageUrl: data.imageUrl || "",
            tags: tags,
            createdAt: data.createdAt
          });
        });
        /* নতুন খবর আগে — ক্লায়েন্ট-পক্ষে সাজানো।
           orderBy() ব্যবহার করা হয়নি, কারণ তা composite index চায়। */
        articles.sort(function (a, b) {
          return toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime();
        });
        loadPendingComments(articles);
        if (!articles.length) {
          listEl.innerHTML = "";
          if (listStatus) listStatus.textContent = "এখনো কোনো খবর প্রকাশ হয়নি।";
          return;
        }
        if (listStatus) listStatus.textContent = "";
        listEl.innerHTML = articles.map(function (a) {
          var dateText = formatListDate(a.createdAt);
          return (
            '<div class="manage-row">' +
            '<div class="manage-info"><strong>' + esc(a.title) + "</strong>" +
            '<span class="manage-meta">' + esc(a.category) + (dateText ? " · " + esc(dateText) : "") + ' · <span data-views="' + esc(a.id) + '">👁 …</span></span>' +
            '<div class="share-line">' +
            '<button type="button" class="btn-small" data-share="' + esc(a.id) + '">শেয়ার লিংক কপি করুন</button>' +
            '<span class="share-badge missing" data-share-badge="' + esc(a.id) + '">যাচাই হচ্ছে…</span>' +
            "</div></div>" +
            '<div class="manage-actions">' +
            '<button type="button" class="btn-small" data-edit="' + esc(a.id) + '">এডিট</button>' +
            '<button type="button" class="btn-small btn-danger" data-delete="' + esc(a.id) + '">ডিলিট</button>' +
            "</div></div>"
          );
        }).join("");
        listEl.querySelectorAll("[data-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-edit");
            var found = null;
            articles.forEach(function (a) { if (a.id === id) found = a; });
            if (found) startEdit(found);
          });
        });
        listEl.querySelectorAll("[data-delete]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-delete");
            if (!window.confirm("এই খবরটি মুছে ফেলতে চান?")) return;
            db.collection("articles").doc(id).delete().then(function () {
              if (editingId === id) exitEditMode();
              loadArticleList();
            }).catch(function (err) {
              if (listStatus) listStatus.textContent = "মুছে ফেলা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি");
            });
          });
        });
        listEl.querySelectorAll("[data-share]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-share");
            var old = btn.textContent;
            copyText(sharePageUrl(id), function () {
              btn.textContent = "কপি হয়েছে ✓";
              setTimeout(function () { btn.textContent = old; }, 2000);
            });
          });
        });
        /* প্রতিটি খবরের শেয়ার পেজ আছে কি না যাচাই করে ব্যাজ দেখায়। */
        listEl.querySelectorAll("[data-share-badge]").forEach(function (badge) {
          var id = badge.getAttribute("data-share-badge");
          fetch(sharePageUrl(id), { method: "HEAD", cache: "no-store" }).then(function (res) {
            if (res.ok) {
              badge.textContent = "শেয়ার পেজ তৈরি আছে";
              badge.className = "share-badge ready";
            } else {
              badge.textContent = "শেয়ার পেজ তৈরি হয়নি";
              badge.className = "share-badge missing";
            }
          }).catch(function () {
            badge.textContent = "যাচাই করা যায়নি";
            badge.className = "share-badge missing";
          });
        });
        /* প্রতিটি খবরের দেখার সংখ্যা (শুধু অ্যাডমিন দেখে)। */
        listEl.querySelectorAll("[data-views]").forEach(function (span) {
          var id = span.getAttribute("data-views");
          db.collection("stats").doc(id).get().then(function (doc) {
            var n = (doc.exists && doc.data()) ? (doc.data().views || 0) : 0;
            span.textContent = "👁 " + formatCount(n) + " বার দেখা হয়েছে";
          }).catch(function () {
            span.textContent = "👁 —";
          });
        });
      }).catch(function (err) {
        if (listStatus) listStatus.textContent = "খবরের তালিকা লোড করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি");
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
      /* সাইন-ইন/সাইন-আউট বোতাম একসাথে দেখানো হয় না। */
      if (signinBtn) signinBtn.hidden = !!user;
      if (signoutBtn) signoutBtn.hidden = !user;
      if (!user) {
        exitEditMode();
        show("auth-section");
        if (userInfo) userInfo.textContent = "";
        return;
      }
      var email = (user.email || "").toLowerCase();
      var allowed = ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).indexOf(email) !== -1;
      if (userInfo) userInfo.textContent = "সাইন-ইন করা আছে: " + user.email;
      if (allowed) {
        show("post-section");
        loadArticleList();
        loadFooterSettings();
      } else {
        exitEditMode();
        show("denied");
      }
    });

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () { exitEditMode(); });
    }

    /* ফুটার তথ্য — Firestore settings/site থেকে পড়ে ফরমে বসায়;
       সংরক্ষণ করলে সব পাতার ফুটারে বদলে যায় (শুধু অ্যাডমিন)। */
    function loadFooterSettings() {
      var status = document.getElementById("footer-status");
      db.collection("settings").doc("site").get().then(function (doc) {
        var d = (doc.exists && doc.data()) || {};
        var nameEl = document.getElementById("f-editor-name");
        var officeEl = document.getElementById("f-office");
        var phoneEl = document.getElementById("f-phone");
        var emailEl = document.getElementById("f-email");
        if (nameEl) nameEl.value = d.editorName || "মুহাম্মদ আশিক মাদানী";
        if (officeEl) officeEl.value = d.office || "দৌলতখান, ভোলা, বাংলাদেশ";
        if (phoneEl) phoneEl.value = d.phone || "+8801613715797";
        if (emailEl) emailEl.value = d.email || "info@dailyourbhola.com";
      }).catch(function (err) {
        if (status) status.textContent = "ফুটার তথ্য লোড করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি");
      });
    }

    var footerForm = document.getElementById("footer-form");
    if (footerForm) {
      footerForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var status = document.getElementById("footer-status");
        var data = {
          editorName: (document.getElementById("f-editor-name").value || "").trim(),
          office: (document.getElementById("f-office").value || "").trim(),
          phone: (document.getElementById("f-phone").value || "").trim(),
          email: (document.getElementById("f-email").value || "").trim()
        };
        if (!data.editorName || !data.office || !data.phone || !data.email) {
          if (status) status.textContent = "সবগুলো ঘর পূরণ করুন।";
          return;
        }
        if (status) status.textContent = "সংরক্ষণ করা হচ্ছে...";
        db.collection("settings").doc("site").set(data, { merge: true }).then(function () {
          if (status) status.textContent = "ফুটার তথ্য সংরক্ষণ হয়েছে।";
        }).catch(function (err) {
          if (status) status.textContent = "সংরক্ষণ করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি") + " — Firestore নিয়ম (rules) পরীক্ষা করুন।";
        });
      });
    }

    /* খবর প্রকাশ / আপডেটের ফরম। */
    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var status = document.getElementById("form-status");
        var title = document.getElementById("f-title").value.trim();
        var category = document.getElementById("f-category").value;
        var summary = document.getElementById("f-summary").value.trim();
        var bodyText = document.getElementById("f-body").value.trim();
        var imageUrl = document.getElementById("f-image").value.trim();
        var tagsEl = document.getElementById("f-tags");
        var tags = parseTags(tagsEl ? tagsEl.value : "");

        if (!title || !category || !summary || !bodyText) {
          if (status) status.textContent = "শিরোনাম, ক্যাটাগরি, সারাংশ ও পুরো লেখা — সবগুলো ঘর পূরণ করুন।";
          return;
        }
        var body = bodyText.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);

        /* ছবি বেছে নেওয়া থাকলে সেটাই ব্যবহৃত হবে (লিংকের চেয়ে অগ্রাধিকার);
           না থাকলে লিংকের ঘরের মান ব্যবহৃত হবে। */
        var chosenFile = fileInput && fileInput.files && fileInput.files[0];
        if (chosenFile) {
          if (status) status.textContent = "ছবি ছোট করা হচ্ছে...";
          try {
            imageUrl = await compressImage(chosenFile);
          } catch (err) {
            if (status) status.textContent = (err && err.message) ? err.message : "ছবিটি ছোট করা যায়নি। অন্য ছবি বেছে নিন।";
            return;
          }
        }

        /* এডিট অবস্থা — আগের খবর আপডেট করুন, createdAt/published ছোঁয়া হবে না। */
        if (editingId) {
          if (status) status.textContent = "আপডেট করা হচ্ছে...";
          try {
            await db.collection("articles").doc(editingId).update({
              title: title,
              category: category,
              summary: summary,
              body: body,
              imageUrl: imageUrl,
              tags: tags
            });
            exitEditMode();
            if (status) status.textContent = "খবরটি আপডেট হয়েছে।";
            loadArticleList();
          } catch (err) {
            if (status) status.textContent = "আপডেট করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি") + " — Firestore নিয়ম (rules) পরীক্ষা করুন।";
          }
          return;
        }

        if (status) status.textContent = "প্রকাশ করা হচ্ছে...";
        try {
          await db.collection("articles").add({
            title: title,
            category: category,
            summary: summary,
            body: body,
            imageUrl: imageUrl,
            tags: tags,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            published: true
          });
          if (status) status.textContent = "খবরটি প্রকাশ হয়েছে। নিচের তালিকা থেকে শেয়ার লিংক কপি করতে পারবেন।";
          form.reset();
          clearImageFile();
          loadArticleList();
        } catch (err) {
          if (status) status.textContent = "প্রকাশ করা যায়নি: " + (err && err.message ? err.message : "অজানা ত্রুটি") + " — Firestore নিয়ম (rules) পরীক্ষা করুন।";
        }
      });
    }
  });
})();
