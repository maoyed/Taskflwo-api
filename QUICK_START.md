# ⚡ دليل البدء السريع - Quick Start Guide

هذا الدليل يساعدك على تشغيل المشروع خلال **5 دقائق**!

---

## 🎯 الطريقة الأسهل: Docker Compose (موصى بها)

### المتطلبات
- Docker Desktop مثبت فقط

### الخطوات

```powershell
# 1. الانتقال لمجلد المشروع
cd "f:\college\حوسبة\نظام تدوين شخصي"

# 2. تشغيل كل شيء بأمر واحد!
docker-compose up -d --build

# 3. انتظر 30 ثانية، ثم افتح المتصفح
start http://localhost:3000
```

**✨ هذا كل شيء!** التطبيق يعمل الآن مع قاعدة البيانات.

### إيقاف التطبيق
```powershell
docker-compose down
```

---

## 💻 الطريقة الثانية: تشغيل محلي (بدون Docker)

### المتطلبات
- Node.js (18+)
- PostgreSQL (12+)

### الخطوات

#### 1. تثبيت التبعيات
```powershell
cd "f:\college\حوسبة\نظام تدوين شخصي"
npm install
```

#### 2. إعداد PostgreSQL

افتح pgAdmin أو psql وأنشئ قاعدة بيانات:
```sql
CREATE DATABASE notes_db;
```

#### 3. تكوين ملف .env

عدّل ملف `.env`:
```env
PORT=3000
DATABASE_URL=postgresql://postgres:كلمة_المرور@localhost:5432/notes_db
NODE_ENV=development
```

**⚠️ مهم**: استبدل `كلمة_المرور` بكلمة مرور PostgreSQL الخاصة بك.

#### 4. تشغيل التطبيق

```powershell
# تشغيل عادي
npm start

# أو تشغيل مع إعادة تحميل تلقائية
npm run dev
```

#### 5. فتح المتصفح

افتح: [http://localhost:3000](http://localhost:3000)

---

## 🧪 اختبار سريع

بعد التشغيل، اختبر API:

### 1. فحص الصحة
```powershell
curl http://localhost:3000/health
```

النتيجة المتوقعة:
```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "..."
}
```

### 2. إضافة ملاحظة تجريبية
```powershell
curl -X POST http://localhost:3000/notes `
  -H "Content-Type: application/json" `
  -d '{\"title\":\"ملاحظة تجريبية\",\"content\":\"هذا اختبار\"}'
```

### 3. جلب الملاحظات
```powershell
curl http://localhost:3000/notes
```

---

## 📱 استخدام الواجهة الأمامية

1. افتح [http://localhost:3000](http://localhost:3000) في المتصفح

2. ستجد واجهة عربية جميلة

3. جرّب:
   - ✅ إضافة ملاحظة جديدة
   - 📋 عرض جميع الملاحظات
   - ✅ وضع علامة كمكتملة
   - 🗑️ حذف ملاحظة
   - 🔍 فلترة الملاحظات

---

## 🚨 حل المشاكل الشائعة

### ❌ خطأ: "Cannot connect to database"

**السبب**: PostgreSQL لا يعمل أو رابط الاتصال خاطئ

**الحل**:
1. تأكد من أن PostgreSQL يعمل:
   ```powershell
   # Windows
   Get-Service -Name postgresql*
   ```

2. تحقق من `DATABASE_URL` في `.env`

3. تأكد من أن قاعدة البيانات موجودة:
   ```sql
   \l  -- في psql
   ```

---

### ❌ خطأ: "Port 3000 already in use"

**السبب**: المنفذ 3000 مستخدم من تطبيق آخر

**الحل**:
1. غيّر المنفذ في `.env`:
   ```env
   PORT=4000
   ```

2. أو أوقف التطبيق الآخر:
   ```powershell
   # ابحث عن العملية
   Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess
   
   # أوقفها
   Stop-Process -Id PROCESS_ID
   ```

---

### ❌ خطأ: "npm install failed"

**السبب**: مشاكل في الشبكة أو npm

**الحل**:
```powershell
# نظف الـ cache
npm cache clean --force

# حاول مرة أخرى
npm install
```

---

### ❌ Docker: "Cannot connect to Docker daemon"

**السبب**: Docker Desktop لا يعمل

**الحل**:
1. افتح Docker Desktop
2. انتظر حتى يصبح جاهزاً (رمز الحوت)
3. حاول مرة أخرى

---

## 📚 الخطوات التالية

بعد أن يعمل التطبيق محلياً:

1. 📖 اقرأ [README.md](README.md) للفهم الكامل
2. 🔍 استكشف [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
3. 🚀 جرّب النشر السحابي: [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
4. 📁 افهم البنية: [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)

---

## 🎓 نصائح للمبتدئين

### إذا كنت جديداً على Node.js:
```powershell
# تحقق من النسخة
node --version     # يجب أن تكون 18 أو أحدث
npm --version

# تثبيت Node.js من:
# https://nodejs.org
```

### إذا كنت جديداً على PostgreSQL:
```powershell
# تثبيت PostgreSQL من:
# https://www.postgresql.org/download/

# أو استخدم Docker فقط (أسهل)!
docker-compose up -d
```

### إذا كنت جديداً على Docker:
```powershell
# تثبيت Docker Desktop من:
# https://www.docker.com/products/docker-desktop

# تحقق من التثبيت
docker --version
docker-compose --version
```

---

## 🔥 أوامر سريعة مفيدة

```powershell
# عرض سجلات التطبيق (Docker)
docker-compose logs -f app

# عرض سجلات قاعدة البيانات (Docker)
docker-compose logs -f postgres

# إعادة بناء الحاويات
docker-compose up -d --build --force-recreate

# حذف كل شيء وإعادة البدء
docker-compose down -v
docker-compose up -d --build

# الاتصال بقاعدة البيانات مباشرة
docker-compose exec postgres psql -U postgres -d notes_db
```

---

## ✅ Checklist للتحقق

- [ ] Node.js مثبت (أو Docker Desktop)
- [ ] PostgreSQL يعمل (أو docker-compose)
- [ ] تم تشغيل `npm install` (للطريقة المحلية)
- [ ] ملف `.env` معدّل بشكل صحيح
- [ ] التطبيق يعمل على http://localhost:3000
- [ ] `/health` endpoint يعطي "healthy"
- [ ] يمكن إضافة وحذف ملاحظات

---

## 🎉 مبروك!

الآن لديك نظام تدوين شخصي يعمل بالكامل! 🚀

استمتع بالبرمجة والتعلم! 💪

---

## 📞 تحتاج مساعدة؟

1. راجع قسم "حل المشاكل" أعلاه
2. اقرأ الـ logs (السجلات)
3. تحقق من [README.md](README.md) الشامل

---

صُنع بـ ❤️ للمجتمع العربي
