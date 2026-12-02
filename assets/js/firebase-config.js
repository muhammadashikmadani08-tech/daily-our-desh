/* ============================================================
   Firebase কনফিগারেশন — PLACEHOLDER (আসল মান বসানো হয়নি)
   ------------------------------------------------------------
   এই ফাইলে কোনো আসল Firebase মান নেই। সাইট চালু করতে হলে
   Firebase Console থেকে এই প্রজেক্টের ("Daily Our Desh")
   ওয়েব অ্যাপের কনফিগারেশন এখানে বসাতে হবে।

   যেভাবে মানগুলো পাবেন (বিস্তারিত README.md-এ):
   1. https://console.firebase.google.com/ -এ যান
   2. "Daily Our Desh" প্রজেক্টটি খুলুন
   3. Project settings (গিয়ার আইকন) > General > "Your apps"
   4. Web app (</>) যোগ করুন বা থাকলে সেটি খুলুন
   5. সেখানে দেখানো firebaseConfig অবজেক্টের মানগুলো
      নিচের প্রতিটি TODO_... জায়গায় হুবহু বসিয়ে দিন

   যতক্ষণ TODO_... মানগুলো আছে, সাইটটি নমুনা খবর দেখাবে
   এবং admin.html-এ "Firebase এখনো কনফিগার করা হয়নি"
   নোটিশ দেখাবে। কোনো মান অনুমান করে বসাবেন না।
   ============================================================ */
window.FIREBASE_CONFIG = {
  apiKey: "TODO_PASTE_API_KEY",
  authDomain: "TODO_PASTE_AUTH_DOMAIN",
  projectId: "TODO_PASTE_PROJECT_ID",
  storageBucket: "TODO_PASTE_STORAGE_BUCKET",
  messagingSenderId: "TODO_PASTE_MESSAGING_SENDER_ID",
  appId: "TODO_PASTE_APP_ID"
};

/* কনফিগারেশন আসল মান দিয়ে ভরা হয়েছে কিনা পরীক্ষা করে। */
window.isFirebaseConfigured = function () {
  var c = window.FIREBASE_CONFIG || {};
  var keys = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  for (var i = 0; i < keys.length; i++) {
    var v = c[keys[i]];
    if (typeof v !== "string" || v.length === 0 || v.indexOf("TODO_") === 0) {
      return false;
    }
  }
  return true;
};
