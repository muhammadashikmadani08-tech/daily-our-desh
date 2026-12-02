# Daily Our Desh — বাংলা নিউজ পোর্টাল

সাদামাটা HTML/CSS/JS + Firebase Firestore দিয়ে বানানো বাংলা সংবাদপত্রের
সাইট। ডিজাইনটি NewsPilot ডেমোর ধাঁচের (ব্রেকিং টিকার, প্রধান খবর,
ক্যাটাগরি ব্লক, সেরা ৫ তালিকা, সর্বশেষ সংবাদের গ্রিড), তবে সব লেখা ও
খবর নতুন করে লেখা — ডেমোর কোনো লেখা নকল করা হয়নি।

> ⚠️ এই ফোল্ডারে শুধু কোড আছে — সাইটটি কোথাও ডেপ্লয় করা হয়নি।
> dailyourbhola.top ডোমেইন বা কোনো DNS-এ হাত দেওয়া হয়নি।

## ফাইলের তালিকা

| ফাইল | কাজ |
|---|---|
| `index.html` | হোমপেজ — টিকার, হিরো খবর, সেরা ৫, ক্যাটাগরি ব্লক, ফিল্টারসহ গ্রিড |
| `article.html` | খবরের পাতা (`?id=...`) — পুরো লেখা, শেয়ার লিংক, সম্পর্কিত খবর |
| `admin.html` | অ্যাডমিন পাতা — Google সাইন-ইন করে খবর প্রকাশ করা যায় |
| `about.html` | আমাদের সম্পর্কে |
| `contact.html` | যোগাযোগ (আসল ইমেইল বসাতে হবে — TODO চিহ্নিত) |
| `privacy.html` | গোপনীয়তা নীতি (কুকি/বিজ্ঞাপন সম্পর্কে লেখাসহ) |
| `ads.txt` | শুধু ব্যাখ্যামূলক মন্তব্য — AdSense অনুমোদনের পর publisher ID লাইন যোগ করতে হবে |
| `robots.txt` | সার্চ ইঞ্জিনের জন্য — সব ক্রলারকে অনুমতি + সাইটম্যাপের ঠিকানা |
| `sitemap.xml` | সাইটম্যাপ — হোমপেজ ও তথ্য-পাতাগুলো (অ্যাডমিন পাতা নেই) |
| `assets/css/style.css` | পুরো সাইটের স্টাইল (মোবাইল-ফার্স্ট, বাংলা ফন্ট) |
| `assets/js/samples.js` | ক্যাটাগরির তালিকা + নমুনা খবর (স্পষ্টভাবে নমুনা বলে চিহ্নিত) |
| `assets/js/firebase-config.js` | Firebase কনফিগ — এখন শুধু TODO placeholder, আসল মান নেই |
| `assets/js/data.js` | খবর লোড করা — Firestore থাকলে সেখান থেকে, না থাকলে নমুনা |
| `assets/js/app.js` | হোমপেজের লজিক |
| `assets/js/article.js` | খবরের পাতার লজিক |
| `assets/js/admin.js` | অ্যাডমিন লজিক (ADMIN_EMAILS তালিকা এই ফাইলে) |

## Firebase কনফিগার করা (firebase-config.js-এ মান বসানো)

Firebase প্রজেক্ট **"Daily Our Desh"** আলাদাভাবে
**muhammadashikmadani08@gmail.com** অ্যাকাউন্টে তৈরি হচ্ছে। প্রজেক্ট তৈরি হলে:

1. https://console.firebase.google.com/ -এ গিয়ে **Daily Our Desh**
   প্রজেক্টটি খুলুন।
2. গিয়ার আইকন → **Project settings** → **General** → **Your apps**।
3. Web app (`</>`) না থাকলে **Add app → Web** দিয়ে যোগ করুন
   (অ্যাপের নাম যেকোনো কিছু, যেমন `daily-our-desh-web`)।
4. সেখানে দেখানো `firebaseConfig` অবজেক্টের ৬টি মান
   (`apiKey`, `authDomain`, `projectId`, `storageBucket`,
   `messagingSenderId`, `appId`) হুবহু কপি করে
   `assets/js/firebase-config.js`-এর প্রতিটি `TODO_PASTE_...`
   জায়গায় বসিয়ে দিন।
5. একই প্রজেক্টে **Build → Authentication → Sign-in method**-এ
   **Google** চালু করুন (অ্যাডমিন সাইন-ইনের জন্য)।
6. **Build → Firestore Database**-এ ডাটাবেস তৈরি করুন
   (production mode, অঞ্চল কাছাকাছি কোনোটি, যেমন `asia-south1`)।

কনফিগার না করা পর্যন্ত সাইট নমুনা খবর দেখাবে এবং `admin.html`-এ
"Firebase এখনো কনফিগার করা হয়নি" নোটিশ দেখাবে।

### Firestore নিয়ম (Rules)

অ্যাডমিন থেকে খবর লিখতে হলে Firestore Rules-এ লেখার অনুমতি দিতে
হবে। শুরুতে এই নিয়ম ব্যবহার করা যায় — সবাই পড়তে পারবে, শুধু
সাইন-ইন করা ব্যবহারকারী লিখতে পারবে (অ্যাডমিন ইমেইল যাচাই
অ্যাপের কোডে হয়):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /articles/{docId} {
      allow read: if true;
      allow create, update, delete: if request.auth != null;
    }
  }
}
```

### অ্যাডমিন ইমেইল বদলানো

`assets/js/admin.js` ফাইলের শুরুতে `ADMIN_EMAILS` তালিকায়
ইমেইল যোগ/বাদ দিন। ডিফল্ট: `muhammadashikmadani08@gmail.com`।

### নমুনা খবর বদলানো

`assets/js/samples.js`-এর `SAMPLE_ARTICLES` তালিকাটি বদলে দিন
অথবা Firebase কনফিগার করে আসল খবর প্রকাশ করুন — আসল খবর
থাকলে নমুনা আর দেখাবে না। ক্যাটাগরির তালিকা (`NEWS_CATEGORIES`)
একই ফাইলের উপরে আছে।

## লোকালি দেখা

```bash
cd daily-our-desh
python3 -m http.server 8000
# ব্রাউজারে খুলুন: http://localhost:8000/
```

সরাসরি ফাইল ডাবল-ক্লিক করেও খুলতে পারেন, তবে লোকাল সার্ভারে
দেখাই নিরাপদ (কিছু ব্রাউজারে `file://`-তে মডিউল/ফেচ আটকায় না,
তবু সার্ভার ব্যবহার করাই ভালো)।

## GitHub Pages-এ ডেপ্লয় (সংক্ষেপে)

1. GitHub-এ নতুন **public** রিপোজিটরি বানান, নাম: `daily-our-desh`।
   (রিপোজিটরি ব্যবহারকারী নিজে বানাবেন — এই ফোল্ডারের কোড
   আপলোড করা হয়নি।)
2. এই ফোল্ডারের সব ফাইল রিপোজিটরির `main` ব্রাঞ্চে আপলোড করুন।
3. রিপোজিটরির **Settings → Pages → Build and deployment → Source**
   থেকে **Deploy from a branch** বেছে, Branch: `main`, Folder: `/ (root)`
   দিয়ে **Save** করুন।
4. কয়েক মিনিট পর সাইটটি এই ঠিকানায় চলবে:
   `https://<github-username>.github.io/daily-our-desh/`
5. Firebase চালু থাকলে, Firebase Console → **Authentication →
   Settings → Authorized domains**-এ ওই GitHub Pages ঠিকানাটি
   (যেমন `muhammadashikmadani08-tech.github.io`) যোগ করুন —
   না হলে Google সাইন-ইন আটকে যাবে।

## AdSense-এর প্রস্তুতি (এখনো কোনো বিজ্ঞাপন নেই)

- `index.html` ও `article.html`-এর `<head>`-এ AdSense যাচাই
  কোডের জন্য মন্তব্য-আকারে placeholder আছে।
- হোমপেজ ও খবরের পাতায় বিজ্ঞাপন স্লটের জায়গায় মন্তব্য-আকারে
  placeholder div আছে।
- `ads.txt`-এ শুধু ব্যাখ্যা আছে; AdSense অনুমোদনের পর নিজের
  publisher ID দিয়ে লাইনটি যোগ করতে হবে।
- `about.html`, `contact.html`, `privacy.html` তৈরি আছে —
  গোপনীয়তা নীতিতে Google-সহ তৃতীয় পক্ষের কুকি ব্যবহারের
  কথা লেখা আছে।
- AdSense আবেদনের আগে আসল, নিজের লেখা খবর নিয়মিত প্রকাশ
  করুন — কপি করা খবরে আবেদন আটকে যেতে পারে।

## SEO / Google-এ পাওয়া যাওয়া

সাইটে সার্চ ইঞ্জিনের জন্য মৌলিক ব্যবস্থা আছে: হোমপেজ ও খবরের
পাতায় বাংলা বিবরণ, canonical লিংক, Open Graph ও Twitter কার্ড
ট্যাগ, `robots.txt`, `sitemap.xml` এবং JSON-LD (WebSite +
NewsMediaOrganization) তথ্য।

তবে সত্যিটা জেনে রাখুন:

- এই ব্যবস্থাগুলো Google-কে সাইটটি খুঁজে পেতে ও বুঝতে সাহায্য
  করে, কিন্তু **সাইটটি সঙ্গে সঙ্গে Google-এ দেখাবে — এমন নিশ্চয়তা
  দেয় না**। নতুন সাইট Google-এর সূচিতে (index) আসতে সাধারণত
  কয়েক দিন সময় লাগে, আর সেটা Google-এর উপর নির্ভর করে।
- সাইটটি Search Console-এ জমা দেওয়া মালিকের কাজ (কোড দিয়ে হয়
  না): Google Search Console-এ (https://search.google.com/search-console)
  প্রপার্টি হিসেবে `https://muhammadashikmadani08-tech.github.io/daily-our-desh/`
  যোগ করে, Sitemaps-এ এই ঠিকানাটি জমা দিন:
  `https://muhammadashikmadani08-tech.github.io/daily-our-desh/sitemap.xml`
- `admin.html` ইচ্ছা করেই সাইটম্যাপে রাখা হয়নি — অ্যাডমিন পাতা
  Google-এ সূচিভুক্ত হওয়া উচিত নয়।
- সীমাবদ্ধতা: খবরগুলো JavaScript দিয়ে Firestore থেকে লোড হয়।
  স্ট্যাটিক হোস্টিংয়ে (GitHub Pages) প্রতিটি খবরের জন্য আলাদা
  সার্ভার-তৈরি শিরোনাম/বিবরণ (per-article meta tag) দেওয়া যায় না।
  তাই `article.html`-এ শুধু সাইট-পর্যায়ের সাধারণ বিবরণ আছে —
  শেয়ার করলে নির্দিষ্ট খবরের শিরোনাম নয়, সাইটের সাধারণ বিবরণ
  দেখাবে। প্রতিটি খবরের আলাদা প্রিভিউ চাইলে সার্ভার-ভিত্তিক
  হোস্টিং লাগবে, যা এই সেটআপে নেই।

## নিরাপত্তা নোট

- `firebase-config.js`-এ কোনো আসল API key বা গোপন মান নেই —
  মানগুলো অনুমান করে বসাবেন না, Firebase Console থেকে কপি করুন।
- এই কোডে কোনো পাসওয়ার্ড বা গোপন তথ্য নেই। Firebase-এর
  `apiKey` ওয়েব কনফিগের অংশ (গোপন নয়), তবে Firestore
  Rules দিয়েই লেখার অনুমতি নিয়ন্ত্রণ করতে হবে।
