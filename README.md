# الجزار | AL GAZZAR
متجر على Cloudflare Workers وD1. المتجر على `/` ولوحة التحكم على `/admin`. يتطلب Node.js 22.13 أو أحدث.

## التشغيل المحلي
1. `npm install`
2. انسخ `.dev.vars.example` إلى `.dev.vars` واملأ كلمة مرور قوية ونصاً عشوائياً طويلاً.
3. `npm run db:local` ثم `npm run dev` (استخدم Chrome أو Firefox لأن ملف الجلسة Secure).
4. الاختبارات: `npm test` ، وفحص البناء: `npm run build`

## الرفع على GitHub
أنشئ مستودعاً خاصاً فارغاً، ثم من داخل مجلد المشروع:

    git init
    git add .
    git commit -m "AL GAZZAR"
    git branch -M main
    git remote add origin <رابط المستودع>
    git push -u origin main

## الربط بـ Cloudflare
1. `npx wrangler login`
2. قاعدة D1 باسم `al-gazzar` أُنشئت بالفعل في حساب Cloudflare المستهدف، ومعرّفها محفوظ في `wrangler.toml`. لا تنشئ قاعدة ثانية.
3. بعد تثبيت الاعتماديات وتسجيل الدخول عبر `npx wrangler login`، شغّل `npm run db:remote` لإنشاء الجداول.
4. من لوحة Cloudflare اربط المستودع بـ Worker اسمه `al-gazzar` (Workers Builds). أمر النشر `npx wrangler deploy` ولا يلزم أمر بناء. **ربط المستودع ينشر الموقع، فنفّذه عندما تقرر الإطلاق.**
5. أضف السرّين `ADMIN_PASSWORD` و`SESSION_SECRET` من إعدادات الـ Worker (Variables and Secrets) بنوع Secret.
6. حماية تسجيل الدخول مفعّلة داخل Worker عبر D1: خمس محاولات فاشلة لكل IP خلال 15 دقيقة، ثم حظر مؤقت.

## الصور
الصق رابط https للصورة (من Cloudflare Images أو أي استضافة) في لوحة التحكم.
