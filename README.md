# 📝 نظام تدوين شخصي - Personal Notes API

نظام متكامل لإدارة الملاحظات والتدوين الشخصي مبني باستخدام Node.js و Express و PostgreSQL مع دعم Docker للنشر السحابي.

## 🌟 المميزات

- ✅ واجهة برمجية RESTful API كاملة لعمليات CRUD
- 🎨 واجهة مستخدم عربية جميلة وتفاعلية
- 🐘 قاعدة بيانات PostgreSQL قوية وموثوقة
- 🐳 دعم كامل لـ Docker و Docker Compose
- 🔒 معالجة ممتازة للأخطاء والاستثناءات
- 📊 إحصائيات حية للملاحظات
- 🎯 فلترة الملاحظات (الكل - النشطة - المكتملة)
- 📱 تصميم متجاوب يعمل على جميع الأجهزة

## 📁 هيكلية المشروع

```
نظام تدوين شخصي/
│
├── public/              # الواجهة الأمامية
│   └── index.html       # صفحة الويب الرئيسية
│
├── index.js             # الخادم الخلفي (Backend Server)
├── package.json         # تبعيات Node.js
├── .env                 # متغيرات البيئة (لا يتم رفعه لـ Git)
├── .env.example         # مثال على متغيرات البيئة
├── Dockerfile           # ملف بناء صورة Docker
├── .dockerignore        # ملفات مستثناة من Docker
├── docker-compose.yml   # تكوين Docker Compose
├── .gitignore           # ملفات مستثناة من Git
└── README.md            # هذا الملف
```

## 🛠️ المتطلبات

### للتشغيل المحلي:
- Node.js (الإصدار 18 أو أحدث)
- PostgreSQL (الإصدار 12 أو أحدث)
- npm أو yarn

### للتشغيل باستخدام Docker:
- Docker Desktop
- Docker Compose

## 🚀 التثبيت والتشغيل

### الطريقة الأولى: التشغيل المحلي

#### 1. استنساخ المشروع أو تحميله

```bash
cd "f:\college\حوسبة\نظام تدوين شخصي"
```

#### 2. تثبيت التبعيات

```powershell
npm install
```

#### 3. إعداد قاعدة البيانات PostgreSQL

تأكد من أن PostgreSQL مثبت ويعمل، ثم قم بإنشاء قاعدة بيانات:

```sql
CREATE DATABASE notes_db;
```

#### 4. إعداد متغيرات البيئة

انسخ ملف `.env.example` إلى `.env` وعدل القيم:

```powershell
Copy-Item .env.example .env
```

ثم عدّل الملف `.env`:

```env
PORT=3000
DATABASE_URL=postgresql://postgres:كلمة_المرور_الخاصة_بك@localhost:5432/notes_db
NODE_ENV=development
```

#### 5. تشغيل التطبيق

للتشغيل العادي:
```powershell
npm start
```

للتشغيل في وضع التطوير (مع إعادة التشغيل التلقائي):
```powershell
npm run dev
```

#### 6. فتح التطبيق

افتح المتصفح على: [http://localhost:3000](http://localhost:3000)

---

### الطريقة الثانية: التشغيل باستخدام Docker Compose (الأسهل)

هذه الطريقة تقوم بتشغيل قاعدة البيانات والتطبيق معاً بأمر واحد!

#### 1. بناء وتشغيل الحاويات

```powershell
docker-compose up -d --build
```

#### 2. فتح التطبيق

افتح المتصفح على: [http://localhost:3000](http://localhost:3000)

#### 3. إيقاف الحاويات

```powershell
docker-compose down
```

#### 4. إيقاف وحذف البيانات

```powershell
docker-compose down -v
```

---

### الطريقة الثالثة: Docker فقط (للتطبيق)

إذا كان لديك PostgreSQL يعمل بالفعل:

#### 1. بناء صورة Docker

```powershell
docker build -t notes-api .
```

#### 2. تشغيل الحاوية

```powershell
docker run -d `
  -p 3000:3000 `
  -e DATABASE_URL="postgresql://user:password@host:5432/notes_db" `
  -e NODE_ENV=production `
  --name notes-api `
  notes-api
```

## 📡 مسارات API

### جلب جميع الملاحظات
```http
GET /notes
GET /notes?done=true      # الملاحظات المكتملة
GET /notes?done=false     # الملاحظات النشطة
```

### جلب ملاحظة محددة
```http
GET /notes/:id
```

### إضافة ملاحظة جديدة
```http
POST /notes
Content-Type: application/json

{
  "title": "عنوان الملاحظة",
  "content": "محتوى الملاحظة",
  "done": false
}
```

### تحديث ملاحظة
```http
PUT /notes/:id
Content-Type: application/json

{
  "title": "عنوان جديد",
  "content": "محتوى جديد",
  "done": true
}
```

### حذف ملاحظة
```http
DELETE /notes/:id
```

### فحص صحة الخادم
```http
GET /health
```

## ☁️ النشر السحابي

### 1. النشر على Render.com (مجاني)

#### الخطوات:

1. أنشئ حساب على [Render.com](https://render.com)

2. أنشئ قاعدة بيانات PostgreSQL:
   - اختر "New PostgreSQL"
   - احفظ رابط الاتصال (Internal Database URL)

3. أنشئ Web Service:
   - اختر "New Web Service"
   - اربطه بـ GitHub Repository
   - أو استخدم "Deploy from Docker"

4. إعدادات البيئة:
   ```
   PORT=3000
   DATABASE_URL=<الرابط من قاعدة البيانات>
   NODE_ENV=production
   ```

5. أمر البناء (Build Command):
   ```
   npm install
   ```

6. أمر التشغيل (Start Command):
   ```
   node index.js
   ```

---

### 2. النشر على Railway.app (مجاني)

1. أنشئ حساب على [Railway.app](https://railway.app)

2. انقر "New Project" ← "Deploy from GitHub"

3. أضف PostgreSQL من القوالب

4. أضف متغيرات البيئة تلقائياً

5. سيتم النشر تلقائياً!

---

### 3. النشر على Google Cloud Run

#### الخطوات:

1. ثبت Google Cloud SDK

2. قم بتسجيل الدخول:
```powershell
gcloud auth login
gcloud config set project PROJECT_ID
```

3. بناء ورفع الصورة:
```powershell
gcloud builds submit --tag gcr.io/PROJECT_ID/notes-api
```

4. النشر:
```powershell
gcloud run deploy notes-api `
  --image gcr.io/PROJECT_ID/notes-api `
  --platform managed `
  --region us-central1 `
  --allow-unauthenticated `
  --set-env-vars DATABASE_URL="postgresql://..."
```

---

### 4. النشر على Vercel (للواجهة الأمامية)

Vercel مناسب للواجهة الأمامية (Frontend)، بينما يمكن استضافة API على Render أو Railway.

1. ثبت Vercel CLI:
```powershell
npm install -g vercel
```

2. انشر المشروع:
```powershell
vercel
```

---

### 5. النشر على Heroku

1. ثبت Heroku CLI

2. سجل الدخول:
```powershell
heroku login
```

3. أنشئ تطبيق:
```powershell
heroku create notes-api-app
```

4. أضف PostgreSQL:
```powershell
heroku addons:create heroku-postgresql:mini
```

5. انشر التطبيق:
```powershell
git push heroku main
```

## 🔧 استكشاف الأخطاء

### خطأ في الاتصال بقاعدة البيانات

تأكد من:
- أن PostgreSQL يعمل
- صحة رابط DATABASE_URL في ملف `.env`
- أن قاعدة البيانات موجودة

### المنفذ مستخدم بالفعل

غيّر المنفذ في ملف `.env`:
```env
PORT=4000
```

### خطأ في Docker

تحقق من السجلات:
```powershell
docker-compose logs -f
```

## 🧪 اختبار API باستخدام cURL

### إضافة ملاحظة:
```powershell
curl -X POST http://localhost:3000/notes `
  -H "Content-Type: application/json" `
  -d '{"title":"ملاحظة تجريبية","content":"هذا محتوى تجريبي"}'
```

### جلب الملاحظات:
```powershell
curl http://localhost:3000/notes
```

### حذف ملاحظة:
```powershell
curl -X DELETE http://localhost:3000/notes/1
```

## 📚 التقنيات المستخدمة

- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Containerization**: Docker, Docker Compose
- **Environment Management**: dotenv
- **CORS**: للسماح بطلبات من نطاقات مختلفة

## 🤝 المساهمة

المساهمات مرحب بها! يرجى فتح Issue أو Pull Request.

## 📄 الترخيص

هذا المشروع مرخص تحت MIT License.

## 📞 الدعم

إذا واجهت أي مشاكل أو لديك استفسارات:
1. تحقق من قسم استكشاف الأخطاء
2. افتح Issue على GitHub
3. راجع السجلات في الـ Console

## 🎉 شكراً

شكراً لاستخدامك نظام التدوين الشخصي! نتمنى أن يكون مفيداً لك.

---

صُنع بـ ❤️ للمجتمع العربي

## 🏗️ البنية الحالية للتطبيق

تم تنظيم الخادم إلى طبقات لتسهيل الصيانة:

- `src/config` لإدارة إعدادات البيئة
- `src/db` لإنشاء اتصال قاعدة البيانات
- `src/repositories` للوصول للبيانات
- `src/services` لمنطق الأعمال
- `src/controllers` لمعالجة الطلبات
- `src/routes` لتعريف المسارات
- `src/middleware` للأمان والتحقق ومعالجة الأخطاء

## 🔐 الأمان والجودة

تمت إضافة:

- `helmet` لتقوية ترويسات الأمان
- `express-rate-limit` للحد من إساءة الاستخدام
- إعداد CORS قابل للتخصيص عبر `CORS_ORIGINS`
- توحيد استجابات النجاح والخطأ
- التحقق من المدخلات لكل مسارات الملاحظات

## 🧪 الاختبارات والجودة البرمجية

### الأوامر المتاحة

```bash
npm run lint
npm test
npm run check
```

### الاختبارات

تمت إضافة اختبارات أساسية لواجهات:

- `GET /health`
- تدفق CRUD كامل لمسارات `/notes`
- التحقق من أخطاء الإدخال غير الصحيحة

### التكامل المستمر (CI)

يوجد Workflow في:

- `.github/workflows/ci.yml`

ويقوم بتشغيل lint + test تلقائياً على push و pull request.

## 👥 Team-first Features (New)

The API now includes a collaborative team model under `/team`:

- Workspaces and membership roles (`owner`, `admin`, `member`, `viewer`)
- Projects per workspace
- Shared notes with Markdown support, tags, and search filters
- Note collaboration: comments, mentions (`@username`), and version history
- Open/Resolved note state plus legacy done flag
- Developer-friendly note metadata: template type, snippet flag, GitHub reference (PR/Issue/Commit link)
- Internal API key generation (hashed at rest)
- Workspace audit logs and JSON export endpoint

### Main Team Endpoints

- `POST /team/workspaces`
- `GET /team/workspaces`
- `POST /team/workspaces/:workspaceId/members`
- `POST /team/workspaces/:workspaceId/projects`
- `POST /team/workspaces/:workspaceId/notes`
- `GET /team/workspaces/:workspaceId/notes?q=&tag=&status=&done=&projectId=`
- `PATCH /team/workspaces/:workspaceId/notes/:noteId`
- `POST /team/workspaces/:workspaceId/notes/:noteId/comments`
- `GET /team/workspaces/:workspaceId/notes/:noteId/versions`
- `POST /team/workspaces/:workspaceId/api-keys`
- `GET /team/workspaces/:workspaceId/audit-logs`
- `GET /team/workspaces/:workspaceId/export`

### Team Request Identity

Team endpoints require headers:

- `X-User-Email`
- `X-User-Name`
