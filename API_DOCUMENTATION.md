# 📚 توثيق API - نظام التدوين الشخصي

## نظرة عامة

هذا التوثيق يشرح بالتفصيل جميع نقاط النهاية (Endpoints) المتاحة في API.

**Base URL**: `http://localhost:3000`

**Content-Type**: `application/json`

---

## 🔍 الفهرس

1. [الصفحة الرئيسية](#1-الصفحة-الرئيسية)
2. [جلب جميع الملاحظات](#2-جلب-جميع-الملاحظات)
3. [جلب ملاحظة محددة](#3-جلب-ملاحظة-محددة)
4. [إضافة ملاحظة جديدة](#4-إضافة-ملاحظة-جديدة)
5. [تحديث ملاحظة](#5-تحديث-ملاحظة)
6. [حذف ملاحظة](#6-حذف-ملاحظة)
7. [فحص صحة الخادم](#7-فحص-صحة-الخادم)

---

## 1. الصفحة الرئيسية

### `GET /`

معلومات عامة عن API والنقاط المتاحة.

#### الطلب (Request)

```http
GET / HTTP/1.1
Host: localhost:3000
```

#### الاستجابة (Response)

```json
{
  "message": "🎉 مرحباً بك في نظام التدوين الشخصي",
  "version": "1.0.0",
  "endpoints": {
    "GET /notes": "جلب جميع الملاحظات",
    "GET /notes/:id": "جلب ملاحظة محددة",
    "POST /notes": "إضافة ملاحظة جديدة",
    "PUT /notes/:id": "تحديث ملاحظة",
    "DELETE /notes/:id": "حذف ملاحظة"
  }
}
```

**Status Code**: `200 OK`

---

## 2. جلب جميع الملاحظات

### `GET /notes`

جلب قائمة بجميع الملاحظات مع إمكانية الفلترة.

#### المعاملات (Query Parameters)

| المعامل | النوع | مطلوب | الوصف |
|---------|-------|-------|-------|
| `done` | boolean | لا | فلترة حسب الحالة: `true` للمكتملة، `false` للنشطة |

#### أمثلة الطلبات

##### جلب جميع الملاحظات:
```http
GET /notes HTTP/1.1
Host: localhost:3000
```

##### جلب الملاحظات المكتملة فقط:
```http
GET /notes?done=true HTTP/1.1
Host: localhost:3000
```

##### جلب الملاحظات النشطة فقط:
```http
GET /notes?done=false HTTP/1.1
Host: localhost:3000
```

#### الاستجابة الناجحة

```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": 1,
      "title": "قائمة المشتريات",
      "content": "شراء الخضروات والفواكه من السوق",
      "done": false,
      "created_at": "2026-11-04T10:30:00.000Z",
      "updated_at": "2026-11-04T10:30:00.000Z"
    },
    {
      "id": 2,
      "title": "اجتماع العمل",
      "content": "حضور اجتماع الفريق الساعة 3 مساءً",
      "done": true,
      "created_at": "2026-11-04T09:15:00.000Z",
      "updated_at": "2026-11-04T11:00:00.000Z"
    }
  ]
}
```

**Status Code**: `200 OK`

#### الاستجابة في حالة الخطأ

```json
{
  "success": false,
  "error": "حدث خطأ أثناء جلب الملاحظات"
}
```

**Status Code**: `500 Internal Server Error`

---

## 3. جلب ملاحظة محددة

### `GET /notes/:id`

جلب تفاصيل ملاحظة واحدة محددة بواسطة ID.

#### معاملات المسار (Path Parameters)

| المعامل | النوع | مطلوب | الوصف |
|---------|-------|-------|-------|
| `id` | integer | نعم | معرّف الملاحظة |

#### الطلب

```http
GET /notes/1 HTTP/1.1
Host: localhost:3000
```

#### الاستجابة الناجحة

```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "قائمة المشتريات",
    "content": "شراء الخضروات والفواكه من السوق",
    "done": false,
    "created_at": "2026-11-04T10:30:00.000Z",
    "updated_at": "2026-11-04T10:30:00.000Z"
  }
}
```

**Status Code**: `200 OK`

#### الاستجابة عند عدم العثور على الملاحظة

```json
{
  "success": false,
  "error": "الملاحظة غير موجودة"
}
```

**Status Code**: `404 Not Found`

---

## 4. إضافة ملاحظة جديدة

### `POST /notes`

إنشاء ملاحظة جديدة في قاعدة البيانات.

#### محتوى الطلب (Request Body)

| الحقل | النوع | مطلوب | الوصف |
|-------|-------|-------|-------|
| `title` | string | نعم | عنوان الملاحظة (لا يمكن أن يكون فارغاً) |
| `content` | string | نعم | محتوى الملاحظة (لا يمكن أن يكون فارغاً) |
| `done` | boolean | لا | حالة الملاحظة (افتراضياً: false) |

#### الطلب

```http
POST /notes HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "title": "تعلم Docker",
  "content": "إكمال دورة Docker والتطبيق على مشاريع عملية",
  "done": false
}
```

#### الاستجابة الناجحة

```json
{
  "success": true,
  "message": "تم إضافة الملاحظة بنجاح",
  "data": {
    "id": 3,
    "title": "تعلم Docker",
    "content": "إكمال دورة Docker والتطبيق على مشاريع عملية",
    "done": false,
    "created_at": "2026-11-04T12:00:00.000Z",
    "updated_at": "2026-11-04T12:00:00.000Z"
  }
}
```

**Status Code**: `201 Created`

#### الاستجابة في حالة بيانات غير صحيحة

```json
{
  "success": false,
  "error": "العنوان والمحتوى مطلوبان"
}
```

**Status Code**: `400 Bad Request`

#### أمثلة أخطاء التحقق

**عند إرسال حقول فارغة:**
```json
{
  "success": false,
  "error": "العنوان والمحتوى لا يمكن أن يكونا فارغين"
}
```

---

## 5. تحديث ملاحظة

### `PUT /notes/:id`

تحديث ملاحظة موجودة. يمكن تحديث حقل واحد أو أكثر.

#### معاملات المسار (Path Parameters)

| المعامل | النوع | مطلوب | الوصف |
|---------|-------|-------|-------|
| `id` | integer | نعم | معرّف الملاحظة المراد تحديثها |

#### محتوى الطلب (Request Body)

| الحقل | النوع | مطلوب | الوصف |
|-------|-------|-------|-------|
| `title` | string | لا | عنوان جديد للملاحظة |
| `content` | string | لا | محتوى جديد للملاحظة |
| `done` | boolean | لا | حالة جديدة للملاحظة |

**ملاحظة**: يجب إرسال حقل واحد على الأقل للتحديث.

#### أمثلة الطلبات

##### تحديث حالة الملاحظة فقط:
```http
PUT /notes/1 HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "done": true
}
```

##### تحديث العنوان والمحتوى:
```http
PUT /notes/1 HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "title": "قائمة المشتريات المحدثة",
  "content": "شراء الخضروات والفواكه واللحوم من السوق"
}
```

##### تحديث جميع الحقول:
```http
PUT /notes/1 HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "title": "قائمة المشتريات الأسبوعية",
  "content": "شراء جميع احتياجات المنزل",
  "done": true
}
```

#### الاستجابة الناجحة

```json
{
  "success": true,
  "message": "تم تحديث الملاحظة بنجاح",
  "data": {
    "id": 1,
    "title": "قائمة المشتريات المحدثة",
    "content": "شراء الخضروات والفواكه واللحوم من السوق",
    "done": true,
    "created_at": "2026-11-04T10:30:00.000Z",
    "updated_at": "2026-11-04T12:15:00.000Z"
  }
}
```

**Status Code**: `200 OK`

#### الاستجابة عند عدم العثور على الملاحظة

```json
{
  "success": false,
  "error": "الملاحظة غير موجودة"
}
```

**Status Code**: `404 Not Found`

#### الاستجابة عند عدم إرسال بيانات للتحديث

```json
{
  "success": false,
  "error": "لم يتم تقديم أي بيانات للتحديث"
}
```

**Status Code**: `400 Bad Request`

---

## 6. حذف ملاحظة

### `DELETE /notes/:id`

حذف ملاحظة من قاعدة البيانات بشكل نهائي.

#### معاملات المسار (Path Parameters)

| المعامل | النوع | مطلوب | الوصف |
|---------|-------|-------|-------|
| `id` | integer | نعم | معرّف الملاحظة المراد حذفها |

#### الطلب

```http
DELETE /notes/1 HTTP/1.1
Host: localhost:3000
```

#### الاستجابة الناجحة

```json
{
  "success": true,
  "message": "تم حذف الملاحظة بنجاح",
  "data": {
    "id": 1,
    "title": "قائمة المشتريات",
    "content": "شراء الخضروات والفواكه من السوق",
    "done": false,
    "created_at": "2026-11-04T10:30:00.000Z",
    "updated_at": "2026-11-04T10:30:00.000Z"
  }
}
```

**Status Code**: `200 OK`

#### الاستجابة عند عدم العثور على الملاحظة

```json
{
  "success": false,
  "error": "الملاحظة غير موجودة"
}
```

**Status Code**: `404 Not Found`

---

## 7. فحص صحة الخادم

### `GET /health`

نقطة نهاية لفحص صحة الخادم واتصال قاعدة البيانات.

#### الطلب

```http
GET /health HTTP/1.1
Host: localhost:3000
```

#### الاستجابة الناجحة (الخادم يعمل بشكل جيد)

```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2026-11-04T12:30:00.000Z"
}
```

**Status Code**: `200 OK`

#### الاستجابة عند فشل الاتصال بقاعدة البيانات

```json
{
  "status": "unhealthy",
  "database": "disconnected",
  "error": "connection timeout"
}
```

**Status Code**: `503 Service Unavailable`

---

## 🔐 أكواد الحالة (Status Codes)

| الكود | المعنى | الوصف |
|-------|--------|-------|
| `200` | OK | الطلب نجح |
| `201` | Created | تم إنشاء المورد بنجاح |
| `400` | Bad Request | بيانات الطلب غير صحيحة |
| `404` | Not Found | المورد المطلوب غير موجود |
| `500` | Internal Server Error | خطأ في الخادم |
| `503` | Service Unavailable | الخدمة غير متاحة مؤقتاً |

---

## 📋 هيكل كائن الملاحظة (Note Object)

```typescript
{
  id: number;              // معرّف فريد تلقائي
  title: string;           // عنوان الملاحظة
  content: string;         // محتوى الملاحظة
  done: boolean;           // حالة الإنجاز
  created_at: string;      // تاريخ الإنشاء (ISO 8601)
  updated_at: string;      // تاريخ آخر تحديث (ISO 8601)
}
```

---

## 🧪 أمثلة باستخدام أدوات مختلفة

### استخدام cURL (PowerShell)

#### جلب جميع الملاحظات:
```powershell
curl http://localhost:3000/notes
```

#### إضافة ملاحظة:
```powershell
curl -X POST http://localhost:3000/notes `
  -H "Content-Type: application/json" `
  -d '{\"title\":\"ملاحظة جديدة\",\"content\":\"محتوى الملاحظة\"}'
```

#### تحديث ملاحظة:
```powershell
curl -X PUT http://localhost:3000/notes/1 `
  -H "Content-Type: application/json" `
  -d '{\"done\":true}'
```

#### حذف ملاحظة:
```powershell
curl -X DELETE http://localhost:3000/notes/1
```

### استخدام JavaScript (Fetch API)

```javascript
// جلب جميع الملاحظات
fetch('http://localhost:3000/notes')
  .then(res => res.json())
  .then(data => console.log(data));

// إضافة ملاحظة
fetch('http://localhost:3000/notes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'ملاحظة من JavaScript',
    content: 'محتوى الملاحظة'
  })
})
  .then(res => res.json())
  .then(data => console.log(data));

// تحديث ملاحظة
fetch('http://localhost:3000/notes/1', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ done: true })
})
  .then(res => res.json())
  .then(data => console.log(data));

// حذف ملاحظة
fetch('http://localhost:3000/notes/1', {
  method: 'DELETE'
})
  .then(res => res.json())
  .then(data => console.log(data));
```

### استخدام Python (requests)

```python
import requests

BASE_URL = 'http://localhost:3000'

# جلب جميع الملاحظات
response = requests.get(f'{BASE_URL}/notes')
print(response.json())

# إضافة ملاحظة
note = {
    'title': 'ملاحظة من Python',
    'content': 'محتوى الملاحظة'
}
response = requests.post(f'{BASE_URL}/notes', json=note)
print(response.json())

# تحديث ملاحظة
update = {'done': True}
response = requests.put(f'{BASE_URL}/notes/1', json=update)
print(response.json())

# حذف ملاحظة
response = requests.delete(f'{BASE_URL}/notes/1')
print(response.json())
```

---

## 🛡️ الأمان

- جميع المدخلات يتم تنظيفها باستخدام `.trim()`
- استخدام Parameterized Queries لمنع SQL Injection
- CORS مفعّل للسماح بالطلبات من نطاقات مختلفة
- معالجة شاملة للأخطاء

---

## ⚡ نصائح الأداء

- استخدم الفلترة (`?done=true/false`) لتقليل حجم البيانات المرسلة
- النقاط تستخدم فهارس (Indexes) على حقل `done` لتحسين الأداء
- Connection Pooling مفعّل تلقائياً مع `pg`

---

## 📞 الدعم

إذا واجهت أي مشاكل، يرجى:
1. التحقق من أن الخادم يعمل (`GET /health`)
2. مراجعة السجلات في Console
3. التأكد من صحة البيانات المرسلة

---

صُنع بـ ❤️ للمجتمع العربي

---

## 🆕 تحديثات الاستجابة (الإصدار الحالي)

- تم توحيد شكل الاستجابة الناجحة إلى:

```json
{
  "success": true,
  "message": "اختياري",
  "data": {},
  "meta": {}
}
```

- تم توحيد شكل الاستجابة في حالة الخطأ إلى:

```json
{
  "success": false,
  "error": {
    "message": "رسالة الخطأ",
    "details": {}
  }
}
```

- في `GET /notes` أصبح عدد النتائج ضمن `meta.count` بدلاً من `count` مباشرة.
- تمت إضافة endpoint جديد: `GET /ready` لفحص جاهزية الخادم.

---

## 👥 Team-first API (جديد)

> كل طلبات `/team` تتطلب الهيدر:
>
> - `X-User-Email`
> - `X-User-Name`

### Workspaces

- `POST /team/workspaces` إنشاء مساحة عمل
- `GET /team/workspaces` جلب مساحات المستخدم
- `GET /team/workspaces/:workspaceId` جلب مساحة عمل واحدة

### Members & Roles

- `POST /team/workspaces/:workspaceId/members` إضافة/تحديث عضو بدور (`owner/admin/member/viewer`)
- `GET /team/workspaces/:workspaceId/members` جلب أعضاء مساحة العمل

### Projects

- `POST /team/workspaces/:workspaceId/projects` إنشاء مشروع
- `GET /team/workspaces/:workspaceId/projects` جلب المشاريع

### Collaborative Notes

- `POST /team/workspaces/:workspaceId/notes` إنشاء ملاحظة تعاونية
- `GET /team/workspaces/:workspaceId/notes` مع فلاتر: `q`, `tag`, `status`, `done`, `projectId`
- `PATCH /team/workspaces/:workspaceId/notes/:noteId` تحديث مع حفظ نسخة تاريخية تلقائياً
- `POST /team/workspaces/:workspaceId/notes/:noteId/comments` إضافة تعليق (يدعم mentions مثل `@dev`)
- `GET /team/workspaces/:workspaceId/notes/:noteId/comments` جلب التعليقات
- `GET /team/workspaces/:workspaceId/notes/:noteId/versions` جلب تاريخ النسخ

### Developer Integrations & Ops

- `POST /team/workspaces/:workspaceId/api-keys` إنشاء مفتاح API داخلي (يعرض مرة واحدة)
- `GET /team/workspaces/:workspaceId/audit-logs` جلب سجل العمليات
- `GET /team/workspaces/:workspaceId/export` تصدير بيانات مساحة العمل JSON
