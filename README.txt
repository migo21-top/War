WAR CITY — Firebase + Supabase

تم إعداد الموقع ليستخدم:
- Firebase Authentication لتسجيل الدخول بحساب Google.
- Cloud Firestore لملفات الحسابات والأخبار والمعرض.
- Supabase Storage لرفع الصور إلى bucket باسم war-city-images.
- Firebase ID token لتمرير هوية المستخدم إلى Supabase عبر خيار accessToken.

الإعدادات موجودة في firebase-config.js و supabase-config.js.

مهم قبل النشر:
1. تأكد أن Google provider مفعّل في Firebase Authentication.
2. أضف نطاق الاستضافة في Firebase Authentication > Settings > Authorized domains.
3. تأكد أن bucket war-city-images موجود وPublic للقراءة العامة فقط.
4. افتح Supabase SQL Editor وشغّل محتوى الملف supabase-storage-policies.sql.
5. في Supabase Authentication > Third-Party Auth تأكد من تفعيل Firebase للمشروع war-city-4df25.
6. ارفع مجلد war_city_website كاملاً إلى استضافتك مع الحفاظ على أسماء الملفات.

الصلاحيات:
- قراءة الصور عامة.
- الرفع والتعديل والحذف للمالك فقط، أو لحساب يحمل Firebase Custom Claim باسم role وقيمته admin.
- لا تعتمد سياسة التخزين على قيمة role داخل Firestore؛ Supabase لا يقرأ مستندات Firestore تلقائياً.

إعداد صلاحية الأدمن:
يجب تعيين Custom Claim من بيئة موثوقة باستخدام Firebase Admin SDK فقط، بعد التحقق من أن المالك هو من منح رتبة الأدمن. مثال Node.js يعمل على خادم موثوق أو Cloud Functions:

const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
initializeApp();
async function grantWarCityAdmin(uid) {
  const user = await getAuth().getUser(uid);
  await getAuth().setCustomUserClaims(uid, { ...(user.customClaims || {}), role: 'admin' });
}

لا تضع Firebase service account أو Admin SDK في ملفات الموقع أو ترسل مفاتيحها للمتصفح. بعد تعيين/تغيير Custom Claims، سجّل خروج الأدمن ثم دخول مرة أخرى أو حدّث ID token حتى تظهر المطالبة الجديدة.

تنبيه: تغيير role في Firestore وحده لا يمنح صلاحية رفع الصور في Supabase. يجب منح Custom Claim من الخادم الموثوق. إزالة رتبة الأدمن يجب أن تزيل claim role من خلال Admin SDK أيضاً.

قواعد Firestore:
استخدم ملف firestore.rules المرفق. القواعد تفترض المجموعات profiles وnews وgallery_items.

اختبار بعد النشر:
- جرّب فتح الموقع كزائر والتأكد من ظهور الصور.
- جرّب رفع صورة بحساب عضو عادي؛ يجب أن يُرفض.
- جرّب الرفع بحساب المالك؛ يجب أن ينجح.
- جرّب بحساب أدمن بعد منحه Custom Claim؛ يجب أن ينجح.
