পদ্মা কলেজ, রাজশাহী — Server (Backend) গাইড
=============================================

এই ফোল্ডারে পুরো backend একটাই ফাইলে: index.js
(Express + MongoDB native driver, ESM import style)

চালানো
------
1. এই ফোল্ডারে এসে:  npm install
2. তারপর:            npm run dev     (অথবা npm start)
3. Server চলবে:      http://localhost:5050
   যাচাই:            http://localhost:5050/api/health

Demo mode বনাম আসল Database
-----------------------------
- MONGODB_URI না থাকলে Demo mode: মেমোরিতে seed (ডেমো) data নিয়ে
  সবকিছু চলে। Server বন্ধ করলে demo data-র পরিবর্তন মুছে যাবে।
- আসল data রাখতে .env.example কপি করে .env বানান এবং তাতে
  MONGODB_URI বসান। প্রথমবার চালালে খালি collection-গুলোতে
  seed data নিজে থেকে বসে যাবে।
- Production-এ অবশ্যই DEMO_MODE=false বসাবেন।

.env-এ যা আছে
-------------
PORT=5050
MONGODB_URI=          (খালি = demo mode)
CLIENT_URL=http://localhost:3000
DEMO_MODE=true        (production-এ false)
NODE_ENV=

Admin login
-----------
- Demo mode-এ পরীক্ষার জন্য token:
    Admin : Authorization: Bearer demo-admin-token
    Editor: Authorization: Bearer demo-editor-token
  (Editor সব যোগ/বদল করতে পারে; Delete, Settings আর Export শুধু Admin)
- আসল mode-এ (MongoDB) client-এর Better Auth login session cookie
  যাচাই হয়; user-এর role হতে হবে admin অথবা editor।

Index বানানো (আসল DB-তে একবার)
--------------------------------
npm run create-indexes

মূল API
-------
GET  /api/health                 server ঠিক আছে কিনা + mode
GET  /api/notices, /api/news, /api/teachers, /api/departments,
     /api/gallery, /api/routines, /api/forms
GET  /api/notices/:slug, /api/news/:slug, /api/departments/:slug
GET  /api/settings
GET  /api/search?q=...
POST /api/enquiries              {name, phone, email, message}
Admin: /api/admin/me, /api/admin/stats, /api/admin/enquiries,
       POST/PUT/DELETE /api/admin/:collection[/:id],
       PUT /api/admin/settings, GET /api/admin/export
