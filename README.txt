WAR CITY — Firebase Edition

تم إعداد الموقع ليستخدم Firebase بالكامل (بدون Supabase):
- Firebase Authentication لتسجيل الدخول بحساب Google.
- Cloud Firestore لحفظ بيانات الحسابات والأخبار وروابط صور المعرض.

الإعدادات موجودة في ملف firebase-config.js.

مهم قبل النشر:
1. تأكد أن Google provider مفعّل في Firebase Authentication.
2. أضف نطاق الاستضافة في Firebase Authentication > Settings > Authorized domains.
3. طبّق قواعد الأمان الموجودة في ملف firestore.rules داخل Firestore Rules.
4. ارفع مجلد war_city_website كاملاً إلى استضافتك مع الحفاظ على أسماء الملفات.

إضافة الصور:
- يتم إضافة الصور عبر روابط مباشرة (https://...) من لوحة التحكم في قسمي الأخبار والمعرض.
- استخدم زر "تطبيق الرابط" لمعاينة الصورة والتأكد من صحة الرابط قبل النشر.
