/* ============================================================
   অনুসন্ধান — সব পাতার সার্চ বার।
   ফরম জমা দিলে প্রচ্ছদে গিয়ে ?q=... দিয়ে মিলে যাওয়া
   খবর দেখানো হয় (app.js-এ অনুসন্ধান মোড)।
   ============================================================ */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var q = "";
    try {
      q = (new URLSearchParams(window.location.search).get("q") || "").trim();
    } catch (e) { q = ""; }

    var forms = document.querySelectorAll(".site-search");
    forms.forEach(function (form) {
      var input = form.querySelector(".site-search-input");
      if (input && q) input.value = q;
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var value = input ? input.value.trim() : "";
        if (!value) {
          window.location.href = "index.html";
          return;
        }
        window.location.href = "index.html?q=" + encodeURIComponent(value);
      });
    });
  });
})();
