/* ============================================================
   Firebase কনফিগারেশন — "Daily Our Desh" প্রজেক্ট
   (Firebase Console > Project settings > Your apps > Web app
   "daily-our-desh-web" থেকে নেওয়া মান। এগুলো ওয়েব ক্লায়েন্টের
   পরিচিতি মান; সাইটের কোডে থাকার জন্যই এগুলো বানানো।)
   ============================================================ */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyAX8hnCcu9qWVwFfTlJe6WzMYIRv4EhXps",
  authDomain: "daily-our-desh.firebaseapp.com",
  projectId: "daily-our-desh",
  storageBucket: "daily-our-desh.firebasestorage.app",
  messagingSenderId: "799690853150",
  appId: "1:799690853150:web:12a106991e1b185d7b170f"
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
