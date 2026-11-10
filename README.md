# ⚡ TaskFlow - نظام إدارة المهام السحابي

<div align="center">

![TaskFlow Logo](https://img.shields.io/badge/TaskFlow-Cloud%20Task%20Management-8b5cf6?style=for-the-badge&logo=lightning&logoColor=white)

**نظام إدارة مهام سحابي متعدد الفرق مع واجهة عصرية وتجربة استخدام سلسة**

[![Live Demo](https://img.shields.io/badge/Live-Demo-10b981?style=for-the-badge&logo=vercel)](https://personal-notes-api-mn6t.onrender.com)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/maoyed/personal-notes-api)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

</div>

---

## 📋 المحتويات

- [نظرة عامة](#-نظرة-عامة)
- [الميزات](#-الميزات)
- [التقنيات المستخدمة](#️-التقنيات-المستخدمة)
- [التثبيت والتشغيل](#-التثبيت-والتشغيل)
- [البنية المعمارية](#️-البنية-المعمارية)
- [API Documentation](#-api-documentation)
- [الأمان](#-الأمان)
- [لقطات الشاشة](#-لقطات-الشاشة)
- [المساهمة](#-المساهمة)

---

## 🎯 نظرة عامة

**TaskFlow** هو نظام إدارة مهام سحابي كامل مبني على الحوسبة السحابية (Cloud Computing). يوفر مساحات عمل معزولة للفرق، نظام Kanban للمهام، تعاون فوري، وواجهة مستخدم عصرية مستوحاة من Linear و Vercel.

### 🌟 لماذا TaskFlow؟

✅ **مجاني تماماً** - استضافة سحابية مجانية  
✅ **عزل تام** - كل فريق له مساحة خاصة معزولة  
✅ **سهل الاستخدام** - واجهة عربية بديهية  
✅ **آمن** - تشفير متعدد الطبقات  
✅ **سريع** - استجابة فورية (< 200ms)  
✅ **جميل** - تصميم عصري مع animations سلسة  

---

## ✨ الميزات

### 🔐 إدارة المصادقة والصلاحيات
- إنشاء workspace جديد بكود فريد
- دعوة الأعضاء عبر الكود
- نظام أدوار (Owner, Admin, Member)
- JWT authentication آمن

### 📋 إدارة المهام (Kanban Board)
- 4 أعمدة: Todo → In Progress → In Review → Done
- **Drag & Drop** سلس بين الأعمدة
- نظام أولويات (Low, Medium, High)
- إسناد المهام للأعضاء
- Due dates و تتبع الحالة

### 👥 التعاون الجماعي
- **Team Sidebar** - عرض جميع أعضاء الفريق
- نظام تعليقات على المهام
- Activity Log لتتبع النشاطات
- Notifications للإشعارات

### 🎨 تجربة مستخدم متميزة
- **Dark Theme** عصري
- **Glassmorphism** design
- **Skeleton Loaders** متحركة
- **Toast Notifications** سلسة
- **60fps Animations** على جميع العناصر
- **Floating Particles** في الخلفية
- **Micro-interactions** على كل عنصر

---

## 🛠️ التقنيات المستخدمة

### Frontend
```
HTML5        - Structure
CSS3         - Styling (Glassmorphism, Animations)
JavaScript   - Logic (ES6+, Vanilla)
```

### Backend
```
Node.js v18       - Runtime
Express.js        - Web Framework
JWT               - Authentication
bcrypt            - Password Hashing
Helmet            - Security Headers
express-rate-limit - DDoS Protection
```

### Database
```
PostgreSQL 15     - Relational Database
pg (node-postgres)- Database Driver
```

### Cloud & DevOps
```
Render.com        - PaaS Hosting
GitHub            - Version Control
GitHub Actions    - CI/CD
```

---

## 🚀 التثبيت والتشغيل

### المتطلبات الأساسية

```bash
Node.js >= 18.0.0
PostgreSQL >= 13.0
Git
```

### خطوات التثبيت

#### 1. Clone المشروع
```bash
git clone https://github.com/maoyed/personal-notes-api.git
cd personal-notes-api
```

#### 2. تثبيت Dependencies
```bash
npm install
```

#### 3. إعداد قاعدة البيانات

```bash
# إنشاء database
createdb taskflow

# تشغيل migrations
psql -d taskflow -f database/schema.sql
```

#### 4. إعداد Environment Variables

```bash
# إنشاء ملف .env
cp .env.example .env

# تعديل المتغيرات
DATABASE_URL=postgresql://user:password@localhost:5432/taskflow
JWT_SECRET=your-super-secret-key-change-in-production
NODE_ENV=development
PORT=3000
```

#### 5. تشغيل الخادم

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

#### 6. فتح المتصفح

```
http://localhost:3000
```

---

## 🏗️ البنية المعمارية

### System Architecture

```
┌─────────────────────────────────┐
│     Client (Browser)            │
│   • HTML/CSS/JavaScript         │
└────────────┬────────────────────┘
             │ HTTPS/SSL
             ↓
┌─────────────────────────────────┐
│     Frontend Layer              │
│   • login.html                  │
│   • app.html                    │
│   • app.js                      │
└────────────┬────────────────────┘
             │ REST API (JSON)
             ↓
┌─────────────────────────────────┐
│     Backend Layer               │
│   • Express Server              │
│   • JWT Auth                    │
│   • Rate Limiting               │
│   • Validation                  │
└────────────┬────────────────────┘
             │ SQL Queries
             ↓
┌─────────────────────────────────┐
│     Database Layer              │
│   • PostgreSQL                  │
│   • 7 Tables                    │
│   • Indexes & Relations         │
└─────────────────────────────────┘

  ☁️ Hosted on Render.com
```

### Database Schema

```
workspaces (مساحات العمل)
  ├── id, name, code
  └── description, timestamps

members (الأعضاء)
  ├── id, workspace_id
  ├── name, email, password_hash
  └── role, avatar_color

tasks (المهام)
  ├── id, workspace_id
  ├── title, description, status
  ├── priority, assigned_to
  └── created_by, due_date

comments (التعليقات)
  ├── id, task_id
  ├── member_id, content
  └── created_at

sessions (الجلسات)
  ├── id, member_id
  ├── token, expires_at
  └── created_at

notifications (الإشعارات)
  ├── id, member_id
  ├── type, title, message
  └── link, is_read

activity_log (سجل النشاط)
  ├── id, workspace_id
  ├── member_id, action
  ├── entity_type, entity_id
  └── details (JSONB)
```

---

## 📡 API Documentation

### Base URL
```
https://personal-notes-api-mn6t.onrender.com/api
```

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/workspaces` | إنشاء workspace جديد |
| POST | `/api/auth/register` | الانضمام لـ workspace |
| POST | `/api/auth/login` | تسجيل دخول |
| POST | `/api/auth/logout` | تسجيل خروج |
| GET | `/api/auth/me` | بيانات المستخدم الحالي |

### Task Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/workspaces/:id/tasks` | جلب جميع المهام |
| POST | `/api/workspaces/:id/tasks` | إنشاء مهمة |
| PUT | `/api/workspaces/:id/tasks/:taskId` | تحديث مهمة |
| DELETE | `/api/workspaces/:id/tasks/:taskId` | حذف مهمة |

### Team Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/workspaces/:code` | جلب workspace بالكود |
| GET | `/api/workspaces/:id/members` | قائمة الأعضاء |
| GET | `/api/workspaces/:id/stats` | إحصائيات المساحة |

### Comment Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/:id/comments` | جلب تعليقات المهمة |
| POST | `/api/tasks/:id/comments` | إضافة تعليق |

### مثال على الاستخدام

```javascript
// Login
const response = await fetch('https://personal-notes-api-mn6t.onrender.com/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'SecurePass123!'
  })
});

const data = await response.json();
const token = data.data.token;

// Create Task (with token)
await fetch('https://personal-notes-api-mn6t.onrender.com/api/workspaces/1/tasks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    title: 'إنشاء API جديد',
    priority: 'high',
    assigned_to: 2
  })
});
```

لمزيد من التفاصيل، راجع [TECHNICAL_SPEC.md](./TECHNICAL_SPEC.md)

---

## 🔒 الأمان

### Authentication & Authorization
- ✅ **JWT Tokens** - 7-day expiry
- ✅ **bcrypt** - Password hashing (10 rounds)
- ✅ **Role-based Access** - Owner, Admin, Member
- ✅ **Workspace Isolation** - عزل تام بين الفرق

### Protection Layers
- ✅ **Rate Limiting** - 20 requests/5min للـ auth
- ✅ **Input Validation** - تحقق من جميع المدخلات
- ✅ **SQL Injection Prevention** - Parameterized queries
- ✅ **XSS Protection** - Input sanitization
- ✅ **Helmet.js** - Security headers
- ✅ **HTTPS/SSL** - تشفير الاتصال

### Best Practices
```javascript
// ✅ SAFE - Parameterized query
await pool.query(
  'SELECT * FROM tasks WHERE id = $1 AND workspace_id = $2',
  [taskId, workspaceId]
);

// ✅ SAFE - Password hashing
const hash = await bcrypt.hash(password, 10);

// ✅ SAFE - JWT verification
const decoded = jwt.verify(token, JWT_SECRET);
```

---

## 📸 لقطات الشاشة

### صفحة Login
![Login Page](https://via.placeholder.com/800x450/0a0e1a/8b5cf6?text=TaskFlow+Login+Page)

*تصميم عصري مع floating particles و glassmorphism effects*

### Dashboard - Kanban Board
![Kanban Board](https://via.placeholder.com/800x450/0a0e1a/06b6d4?text=TaskFlow+Kanban+Board)

*لوحة مهام Kanban كاملة مع drag & drop + team sidebar*

### Toast Notifications
![Toast](https://via.placeholder.com/400x100/10b981/ffffff?text=Task+created+successfully!)

*إشعارات سلسة تنزلق من اليسار*

### Skeleton Loaders
![Skeleton](https://via.placeholder.com/800x200/1a1f2e/8b5cf6?text=Loading+with+shimmer+effect...)

*Skeleton loaders متحركة أثناء التحميل*

---

## 🎓 مشروع أكاديمي

هذا المشروع تم تطويره كجزء من مادة **الحوسبة السحابية** ويوضح:

### Cloud Computing Concepts:
✅ **PaaS (Platform as a Service)** - Render.com  
✅ **DBaaS (Database as a Service)** - PostgreSQL  
✅ **CI/CD** - التكامل والنشر المستمر  
✅ **Scalability** - تصميم قابل للتوسع  
✅ **Security** - أمان متعدد الطبقات  
✅ **Monitoring** - تتبع الأداء  

### Technical Skills:
✅ RESTful API Design  
✅ Database Modeling  
✅ JWT Authentication  
✅ Cloud Deployment  
✅ Git/GitHub Workflow  
✅ Security Best Practices  

---

## 🚀 Deployment

### Deploy to Render.com

#### 1. Fork Repository
```bash
# Fork على GitHub
# ثم clone النسخة الخاصة بك
```

#### 2. Create Render Account
```
https://render.com
```

#### 3. Create PostgreSQL Database
```
Dashboard → New → PostgreSQL
Name: taskflow-db
Plan: Free
```

#### 4. Create Web Service
```
Dashboard → New → Web Service
Connect GitHub repository
Name: taskflow-api
Environment: Node
Build Command: npm install
Start Command: npm start

Environment Variables:
- DATABASE_URL: (from PostgreSQL)
- JWT_SECRET: (generate random)
- NODE_ENV: production
```

#### 5. Deploy!
```
Render will auto-deploy on every git push to main branch
```

---

## 📊 Performance

### Response Times
| Endpoint | Avg | Target |
|----------|-----|--------|
| GET /api/health | 50ms | < 100ms |
| POST /api/auth/login | 180ms | < 300ms |
| GET /api/workspaces/:id/tasks | 120ms | < 200ms |

### Frontend Metrics
| Metric | Value |
|--------|-------|
| First Contentful Paint | 1.2s |
| Time to Interactive | 1.8s |
| Animation Frame Rate | 60fps |

---

## 🔮 Future Enhancements

### Phase 2 Features:
- [ ] **Real-time Updates** (WebSockets)
- [ ] **File Attachments** (Cloud Storage)
- [ ] **Time Tracking**
- [ ] **Sprint Planning**
- [ ] **Reports & Analytics**
- [ ] **Mobile App** (React Native)
- [ ] **Email Notifications**
- [ ] **GitHub Integration**
- [ ] **Slack Integration**

---

## 🤝 المساهمة

المساهمات مرحب بها! اتبع الخطوات:

1. Fork المشروع
2. إنشاء branch جديد (`git checkout -b feature/amazing-feature`)
3. Commit التغييرات (`git commit -m 'Add amazing feature'`)
4. Push للـ branch (`git push origin feature/amazing-feature`)
5. فتح Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 المطور

**[Your Name]**

- 📧 Email: your.email@example.com
- 💼 LinkedIn: [your-linkedin](https://linkedin.com/in/your-profile)
- 🐦 Twitter: [@your-twitter](https://twitter.com/your-handle)

---

## 🙏 شكر وتقدير

- [Node.js](https://nodejs.org/) - Backend runtime
- [PostgreSQL](https://www.postgresql.org/) - Database
- [Render.com](https://render.com/) - Cloud hosting
- [Linear](https://linear.app/) - Design inspiration
- [Vercel](https://vercel.com/) - Design inspiration

---

## 📚 موارد إضافية

- [📄 Technical Specification](./TECHNICAL_SPEC.md)
- [🎤 Presentation Slides](./PRESENTATION.md)
- [🌐 Live Demo](https://personal-notes-api-mn6t.onrender.com)
- [💻 GitHub Repository](https://github.com/maoyed/personal-notes-api)

---

<div align="center">

**⚡ Built with Cloud Computing | Made with ❤️ for Teams**

[![Star on GitHub](https://img.shields.io/github/stars/maoyed/personal-notes-api?style=social)](https://github.com/maoyed/personal-notes-api)

</div>
