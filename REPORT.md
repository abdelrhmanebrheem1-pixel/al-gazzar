# تقرير التجهيز
## ما تم إصلاحه
- schema.sql: أصبح تشغيله مرة ثانية آمناً، دون خطأ أو تكرار للأقسام أو مسح للبيانات.
- كان يمكن حفظ سعر غير رقمي (مثل الأرقام العربية ١٠٠)، وصار مرفوضاً برسالة واضحة. وكذلك رسوم التوصيل.
## ما أضيف للنشر
package.json و .gitignore و .dev.vars.example و test/smoke.js و README محدث.
## ملاحظة
لا يوجد package-lock.json، ويُنشأ عند أول `npm install` فارفعه مع المشروع.

## تحديثات فحص وتجهيز 2026-12-07
- أضيف جدول `login_attempts` وحدّ لمحاولات دخول الإدارة: خمس محاولات فاشلة خلال 15 دقيقة لكل عنوان IP، مع تخزين بصمة SHA-256 للعنوان بدلاً من العنوان نفسه.
- اختبارات `node test/smoke.js` نجحت بعد إضافة اختبار الحظر.
- أُنشئت قاعدة Cloudflare D1 باسم `al-gazzar` في حساب Mafia المستهدف، ووُضع معرّفها في `wrangler.toml`.
- تعذر `npm install` و`npm run build` في بيئة التنفيذ بسبب فشل DNS عند الوصول إلى `registry.npmjs.org` (`EAI_AGAIN`)، لذلك لم يُنشأ `package-lock.json` ولم يتوفر Wrangler لإجراء Build أو تجربة Workers فعلية.
- لم يتم نشر Worker على Production.
