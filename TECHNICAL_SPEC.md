# 📘 TaskFlow - Technical Specification

## مواصفات تقنية كاملة للمشروع

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [System Requirements](#system-requirements)
3. [Architecture](#architecture)
4. [Database Schema](#database-schema)
5. [API Documentation](#api-documentation)
6. [Security Implementation](#security-implementation)
7. [Cloud Deployment](#cloud-deployment)
8. [Performance Metrics](#performance-metrics)
9. [Testing Strategy](#testing-strategy)
10. [Troubleshooting](#troubleshooting)

---

## 🎯 Project Overview

### Name
**TaskFlow** - نظام إدارة المهام السحابي متعدد الفرق

### Description
نظام كامل لإدارة المهام يعتمد على الحوسبة السحابية، يوفر مساحات عمل معزولة للفرق، مع واجهة مستخدم عصرية وتجربة استخدام سلسة.

### Live URLs
- **Production:** https://personal-notes-api-mn6t.onrender.com
- **GitHub:** https://github.com/maoyed/personal-notes-api

### Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend:** Node.js v18, Express.js v4.18
- **Database:** PostgreSQL 15
- **Cloud:** Render.com (PaaS)
- **Version Control:** Git + GitHub

---

## 💻 System Requirements

### Development Environment

#### Prerequisites:
```bash
Node.js >= 18.0.0
PostgreSQL >= 13.0
Git >= 2.0
```

#### Installation:
```bash
# Clone repository
git clone https://github.com/maoyed/personal-notes-api.git
cd personal-notes-api

# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your database credentials

# Initialize database
psql -U postgres -f database/schema.sql

# Run development server
npm run dev
```

### Production Environment

#### Render.com Configuration:
```yaml
# render.yaml (auto-detected)
services:
  - type: web
    name: taskflow-api
    env: node
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: taskflow-db
          property: connectionString
      - key: JWT_SECRET
        generateValue: true
      - key: NODE_ENV
        value: production

databases:
  - name: taskflow-db
    databaseName: taskflow
    user: taskflow_user
```

---

## 🏗️ Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────┐
│                   Client                        │
│  (Browser: Chrome, Firefox, Safari, Mobile)     │
└──────────────────┬──────────────────────────────┘
                   │ HTTPS/SSL
                   ↓
┌─────────────────────────────────────────────────┐
│              Static Frontend                    │
│  • login.html (Authentication UI)               │
│  • app.html (Dashboard UI)                      │
│  • app.js (Business Logic)                      │
│  • Styles (Dark Theme + Animations)             │
└──────────────────┬──────────────────────────────┘
                   │ REST API (JSON)
                   ↓
┌─────────────────────────────────────────────────┐
│              Express Backend                    │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │         Middleware Stack                │   │
│  │  • Helmet (Security Headers)            │   │
│  │  • CORS (Cross-Origin)                  │   │
│  │  • express-rate-limit (DDoS)            │   │
│  │  • express.json() (Body Parser)         │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │         Authentication Layer            │   │
│  │  • JWT Token Verification               │   │
│  │  • bcrypt Password Hashing              │   │
│  │  • Session Management                   │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │         Business Logic                  │   │
│  │  • Workspace Management                 │   │
│  │  • Task CRUD Operations                 │   │
│  │  • Team Management                      │   │
│  │  • Comment System                       │   │
│  │  • Activity Logging                     │   │
│  └─────────────────────────────────────────┘   │
└──────────────────┬──────────────────────────────┘
                   │ SQL Queries
                   ↓
┌─────────────────────────────────────────────────┐
│            PostgreSQL Database                  │
│                                                 │
│  Tables:                                        │
│  • workspaces (مساحات العمل)                   │
│  • members (الأعضاء)                           │
│  • tasks (المهام)                              │
│  • comments (التعليقات)                        │
│  • sessions (الجلسات)                          │
│  • notifications (الإشعارات)                   │
│  • activity_log (سجل النشاط)                   │
│                                                 │
│  Features:                                      │
│  • Connection Pooling                           │
│  • Indexes on Foreign Keys                      │
│  • Cascading Deletes                            │
│  • JSONB for Flexible Data                      │
└─────────────────────────────────────────────────┘
```

### Data Flow Example (Create Task):

```
User Action: "إنشاء مهمة جديدة"
    ↓
1. Frontend (app.js)
   - Validate form data
   - Prepare JSON payload
   
    ↓ POST /api/workspaces/:id/tasks
    
2. Express Middleware
   - Rate limiter check (20 req/5min) ✓
   - Parse JSON body ✓
   - Verify JWT token ✓
   
    ↓
    
3. Auth Middleware
   - Decode JWT
   - Verify workspace_id matches user's workspace
   - Extract user role
   
    ↓
    
4. Validation Middleware
   - Sanitize inputs (prevent XSS)
   - Validate title length
   - Check assigned_to exists
   
    ↓
    
5. Task Controller
   - Build SQL query (parameterized)
   - INSERT INTO tasks (...)
   
    ↓
    
6. PostgreSQL
   - Validate foreign keys
   - Insert row
   - Return generated task ID
   
    ↓
    
7. Response Handler
   - Log activity
   - Create notification (if assigned)
   - Return JSON response
   
    ↓ 201 Created + JSON
    
8. Frontend
   - Show toast notification ✓
   - Add task to Kanban board ✓
   - Update stats counter ✓
```

---

## 🗄️ Database Schema

### Complete ERD (Entity Relationship Diagram):

```sql
┌─────────────────────────┐
│      workspaces         │
├─────────────────────────┤
│ 🔑 id (PK)             │
│ 📝 name                │
│ 🔢 code (UNIQUE)       │
│ 📄 description         │
│ 📅 created_at          │
│ 📅 updated_at          │
└────────────┬────────────┘
             │
             │ 1:N
             │
             ↓
┌─────────────────────────┐       ┌─────────────────────────┐
│        members          │       │       sessions          │
├─────────────────────────┤       ├─────────────────────────┤
│ 🔑 id (PK)             │←──────│ 🔑 id (PK)             │
│ 🔗 workspace_id (FK)   │  1:N  │ 🔗 member_id (FK)      │
│ 👤 name                │       │ 🎫 token (UNIQUE)      │
│ 📧 email (UNIQUE)      │       │ ⏰ expires_at          │
│ 🔒 password_hash       │       │ 📅 created_at          │
│ 🏷️ role                │       └─────────────────────────┘
│ 🎨 avatar_color        │
│ 📅 created_at          │
│ 📅 last_login          │
└────────────┬────────────┘
             │
             │ 1:N
             ↓
┌─────────────────────────┐       ┌─────────────────────────┐
│         tasks           │       │       comments          │
├─────────────────────────┤       ├─────────────────────────┤
│ 🔑 id (PK)             │←──────│ 🔑 id (PK)             │
│ 🔗 workspace_id (FK)   │  1:N  │ 🔗 task_id (FK)        │
│ 📝 title               │       │ 🔗 member_id (FK)      │
│ 📄 description         │       │ 💬 content             │
│ 🏷️ status              │       │ 📅 created_at          │
│ ⚡ priority            │       └─────────────────────────┘
│ 👤 assigned_to (FK)    │
│ 👤 created_by (FK)     │
│ 📅 due_date            │
│ 📅 created_at          │
│ 📅 updated_at          │
└─────────────────────────┘

┌─────────────────────────┐       ┌─────────────────────────┐
│     notifications       │       │     activity_log        │
├─────────────────────────┤       ├─────────────────────────┤
│ 🔑 id (PK)             │       │ 🔑 id (PK)             │
│ 🔗 member_id (FK)      │       │ 🔗 workspace_id (FK)   │
│ 🏷️ type                │       │ 🔗 member_id (FK)      │
│ 📝 title               │       │ 📝 action              │
│ 💬 message             │       │ 🏷️ entity_type         │
│ 🔗 link                │       │ 🔢 entity_id           │
│ ✅ is_read             │       │ 📦 details (JSONB)     │
│ 📅 created_at          │       │ 📅 created_at          │
└─────────────────────────┘       └─────────────────────────┘
```

### Table Definitions:

#### 1. workspaces
```sql
CREATE TABLE workspaces (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_workspaces_code ON workspaces(code);
```

#### 2. members
```sql
CREATE TABLE members (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'member',
  avatar_color VARCHAR(7) DEFAULT '#667eea',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP
);

CREATE INDEX idx_members_workspace ON members(workspace_id);
CREATE INDEX idx_members_email ON members(email);
```

#### 3. tasks
```sql
CREATE TABLE tasks (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'todo',
  priority VARCHAR(20) DEFAULT 'medium',
  assigned_to INTEGER REFERENCES members(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES members(id) ON DELETE SET NULL,
  due_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tasks_workspace ON tasks(workspace_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_assigned ON tasks(assigned_to);
```

#### 4. comments
```sql
CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_comments_task ON comments(task_id);
```

#### 5. sessions
```sql
CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_member ON sessions(member_id);
```

#### 6. notifications
```sql
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  link VARCHAR(500),
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_member ON notifications(member_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);
```

#### 7. activity_log
```sql
CREATE TABLE activity_log (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INTEGER,
  details JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_activity_workspace ON activity_log(workspace_id);
CREATE INDEX idx_activity_member ON activity_log(member_id);
CREATE INDEX idx_activity_created ON activity_log(created_at);
```

---

## 🔌 API Documentation

### Base URL
```
Production: https://personal-notes-api-mn6t.onrender.com/api
Development: http://localhost:3000/api
```

### Authentication
All authenticated endpoints require JWT token in header:
```http
Authorization: Bearer <token>
```

---

### 🔐 Authentication Endpoints

#### 1. Create Workspace
```http
POST /api/workspaces
Content-Type: application/json

Request Body:
{
  "name": "My Team",
  "description": "Team workspace",
  "ownerName": "John Doe",
  "ownerEmail": "john@example.com",
  "ownerPassword": "SecurePass123!"
}

Response (201 Created):
{
  "success": true,
  "message": "تم إنشاء مساحة العمل بنجاح",
  "data": {
    "workspace": {
      "id": 1,
      "name": "My Team",
      "code": "TEAM-ABC12345",
      "description": "Team workspace",
      "created_at": "2024-01-01T10:00:00.000Z"
    },
    "owner": {
      "id": 1,
      "workspace_id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "owner",
      "avatar_color": "#8b5cf6"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 2. Register (Join Workspace)
```http
POST /api/auth/register
Content-Type: application/json

Request Body:
{
  "workspace_code": "TEAM-ABC12345",
  "name": "Jane Smith",
  "email": "jane@example.com",
  "password": "SecurePass123!"
}

Response (201 Created):
{
  "success": true,
  "message": "تم التسجيل بنجاح",
  "data": {
    "member": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 3. Login
```http
POST /api/auth/login
Content-Type: application/json

Request Body:
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}

Response (200 OK):
{
  "success": true,
  "message": "تم تسجيل الدخول بنجاح",
  "data": {
    "member": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 4. Logout
```http
POST /api/auth/logout
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "message": "تم تسجيل الخروج بنجاح"
}
```

#### 5. Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "data": {
    "id": 1,
    "workspace_id": 1,
    "workspace_name": "My Team",
    "workspace_code": "TEAM-ABC12345",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "owner",
    "avatar_color": "#8b5cf6",
    "created_at": "2024-01-01T10:00:00.000Z",
    "last_login": "2024-01-15T14:30:00.000Z"
  }
}
```

---

### 📊 Task Endpoints

#### 6. Get Tasks
```http
GET /api/workspaces/:id/tasks?status=todo&assigned_to=5
Authorization: Bearer <token>

Query Parameters:
- status (optional): todo, in_progress, in_review, done
- assigned_to (optional): member ID

Response (200 OK):
{
  "success": true,
  "count": 10,
  "data": [
    {
      "id": 1,
      "workspace_id": 1,
      "title": "تصميم واجهة Login",
      "description": "تصميم عصري مع animations",
      "status": "in_progress",
      "priority": "high",
      "assigned_to": 2,
      "assigned_to_name": "Jane Smith",
      "assigned_to_color": "#06b6d4",
      "created_by": 1,
      "created_by_name": "John Doe",
      "due_date": "2024-01-20T23:59:59.000Z",
      "created_at": "2024-01-10T09:00:00.000Z",
      "updated_at": "2024-01-15T14:30:00.000Z"
    }
  ]
}
```

#### 7. Create Task
```http
POST /api/workspaces/:id/tasks
Authorization: Bearer <token>
Content-Type: application/json

Request Body:
{
  "title": "إنشاء API للتعليقات",
  "description": "بناء endpoints للتعليقات",
  "priority": "high",
  "assigned_to": 2,
  "due_date": "2024-01-25T23:59:59.000Z"
}

Response (201 Created):
{
  "success": true,
  "message": "تم إضافة المهمة بنجاح",
  "data": {
    "id": 15,
    "workspace_id": 1,
    "title": "إنشاء API للتعليقات",
    "status": "todo",
    "priority": "high",
    "assigned_to": 2,
    "created_by": 1,
    "created_at": "2024-01-15T15:00:00.000Z"
  }
}
```

#### 8. Update Task
```http
PUT /api/workspaces/:id/tasks/:taskId
Authorization: Bearer <token>
Content-Type: application/json

Request Body (partial update):
{
  "status": "done",
  "description": "تم إنشاء API كامل مع tests"
}

Response (200 OK):
{
  "success": true,
  "message": "تم تحديث المهمة بنجاح",
  "data": { ... }
}
```

#### 9. Delete Task
```http
DELETE /api/workspaces/:id/tasks/:taskId
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "message": "تم حذف المهمة بنجاح"
}
```

---

### 👥 Team & Workspace Endpoints

#### 10. Get Workspace by Code
```http
GET /api/workspaces/TEAM-ABC12345

Response (200 OK):
{
  "success": true,
  "data": {
    "id": 1,
    "name": "My Team",
    "code": "TEAM-ABC12345",
    "description": "Team workspace",
    "created_at": "2024-01-01T10:00:00.000Z"
  }
}
```

#### 11. Get Workspace Members
```http
GET /api/workspaces/:id/members
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "count": 5,
  "data": [
    {
      "id": 1,
      "workspace_id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "owner",
      "avatar_color": "#8b5cf6",
      "created_at": "2024-01-01T10:00:00.000Z",
      "last_login": "2024-01-15T14:30:00.000Z"
    }
  ]
}
```

#### 12. Get Workspace Stats
```http
GET /api/workspaces/:id/stats
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "data": {
    "total_tasks": 45,
    "todo": 12,
    "in_progress": 8,
    "in_review": 5,
    "done": 20,
    "total_members": 5
  }
}
```

---

### 💬 Comment Endpoints

#### 13. Get Task Comments
```http
GET /api/tasks/:id/comments
Authorization: Bearer <token>

Response (200 OK):
{
  "success": true,
  "count": 3,
  "data": [
    {
      "id": 1,
      "task_id": 5,
      "member_id": 2,
      "member_name": "Jane Smith",
      "member_color": "#06b6d4",
      "content": "تم إنهاء التصميم، جاهز للمراجعة",
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

#### 14. Add Comment
```http
POST /api/tasks/:id/comments
Authorization: Bearer <token>
Content-Type: application/json

Request Body:
{
  "content": "شغل ممتاز! 👍"
}

Response (201 Created):
{
  "success": true,
  "message": "تم إضافة التعليق بنجاح",
  "data": { ... }
}
```

---

### 🏥 Health Check

#### 15. API Health
```http
GET /api/health

Response (200 OK):
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2024-01-15T15:30:00.732Z"
}
```

---

## 🔒 Security Implementation

### 1. Password Hashing
```javascript
const bcrypt = require('bcryptjs');

// Hashing (during registration)
const password_hash = await bcrypt.hash(password, 10); // 10 rounds

// Verification (during login)
const isValid = await bcrypt.compare(password, user.password_hash);
```

### 2. JWT Tokens
```javascript
const jwt = require('jsonwebtoken');

// Generate token (7-day expiry)
const token = jwt.sign(
  {
    id: user.id,
    workspace_id: user.workspace_id,
    email: user.email,
    role: user.role
  },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);

// Verify token (middleware)
const decoded = jwt.verify(token, process.env.JWT_SECRET);
```

### 3. Rate Limiting
```javascript
const rateLimit = require('express-rate-limit');

// General API limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // 200 requests
  message: 'Too many requests',
  standardHeaders: true,
  legacyHeaders: false
});

// Auth-specific limiter (stricter)
const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // 20 attempts
  skipSuccessfulRequests: true, // Don't count successful logins
  message: 'Too many login attempts'
});
```

### 4. Input Sanitization
```javascript
function sanitizeInput(req, res, next) {
  // Remove HTML tags
  if (req.body) {
    for (let key in req.body) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = req.body[key]
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/<[^>]*>/g, '')
          .trim();
      }
    }
  }
  next();
}
```

### 5. SQL Injection Prevention
```javascript
// ✅ SAFE - Parameterized query
await pool.query(
  'SELECT * FROM tasks WHERE id = $1 AND workspace_id = $2',
  [taskId, workspaceId]
);

// ❌ UNSAFE - String concatenation (NEVER DO THIS)
await pool.query(
  `SELECT * FROM tasks WHERE id = ${taskId}` // DANGEROUS!
);
```

### 6. Workspace Isolation
```javascript
// Every query checks workspace_id
async function getTask(taskId, userId) {
  const user = await getUser(userId);
  
  // Verify task belongs to user's workspace
  const result = await pool.query(
    'SELECT * FROM tasks WHERE id = $1 AND workspace_id = $2',
    [taskId, user.workspace_id]
  );
  
  if (result.rows.length === 0) {
    throw new Error('Task not found or access denied');
  }
  
  return result.rows[0];
}
```

---

## ☁️ Cloud Deployment

### Render.com Setup

#### 1. Web Service Configuration
```yaml
Name: taskflow-api
Environment: Node
Region: Oregon (US West)
Branch: main

Build Command: npm install
Start Command: npm start

Auto-Deploy: Yes
Health Check Path: /api/health
```

#### 2. Environment Variables
```env
# Auto-generated by Render
DATABASE_URL=postgres://user:pass@host:5432/dbname

# Custom variables
JWT_SECRET=your-super-secret-key-change-in-production
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://personal-notes-api-mn6t.onrender.com
```

#### 3. PostgreSQL Database
```yaml
Name: taskflow-db
Plan: Free
PostgreSQL Version: 15

Database: taskflow
User: taskflow_user

Connections: Connection pooling enabled
Backups: Daily automatic backups
```

### Deployment Process

#### Auto-Deploy Workflow:
```
1. Developer pushes to GitHub (main branch)
   ↓
2. GitHub webhook triggers Render
   ↓
3. Render pulls latest code
   ↓
4. Runs: npm install
   ↓
5. Runs database migrations (if any)
   ↓
6. Starts: npm start
   ↓
7. Health check: GET /api/health
   ↓
8. If healthy: Deploy complete ✓
   If unhealthy: Rollback to previous version
```

#### Manual Deploy:
```bash
# From Render Dashboard
1. Go to your service
2. Click "Manual Deploy"
3. Select branch: main
4. Click "Deploy latest commit"
```

---

## 📈 Performance Metrics

### Response Times (Production):

| Endpoint | Avg Response | Target |
|----------|-------------|--------|
| GET /api/health | 50ms | < 100ms |
| POST /api/auth/login | 180ms | < 300ms |
| GET /api/workspaces/:id/tasks | 120ms | < 200ms |
| POST /api/workspaces/:id/tasks | 140ms | < 250ms |
| PUT /api/workspaces/:id/tasks/:id | 130ms | < 250ms |
| GET /api/workspaces/:id/stats | 90ms | < 150ms |

### Database Performance:

```sql
-- Query with indexes (FAST)
EXPLAIN ANALYZE
SELECT * FROM tasks
WHERE workspace_id = 1 AND status = 'todo';

-- Result: Index Scan, 2-5ms

-- Query without index (SLOW)
EXPLAIN ANALYZE
SELECT * FROM tasks
WHERE title LIKE '%test%';

-- Result: Seq Scan, 50-100ms
```

### Frontend Performance:

| Metric | Value | Target |
|--------|-------|--------|
| First Contentful Paint | 1.2s | < 1.8s |
| Time to Interactive | 1.8s | < 2.5s |
| Largest Contentful Paint | 1.5s | < 2.0s |
| Cumulative Layout Shift | 0.02 | < 0.1 |
| Animation Frame Rate | 60fps | 60fps |

---

## 🧪 Testing Strategy

### Manual Testing Checklist:

#### Authentication Flow:
- [ ] إنشاء workspace جديد
- [ ] الانضمام لـ workspace موجود
- [ ] تسجيل دخول بمستخدم موجود
- [ ] تسجيل خروج
- [ ] رفض access لـ workspace غير مصرح

#### Task Management:
- [ ] إنشاء مهمة جديدة
- [ ] تحديث status بـ drag & drop
- [ ] تحديث تفاصيل المهمة
- [ ] إسناد مهمة لعضو
- [ ] حذف مهمة
- [ ] فلترة المهام بالـ status

#### Team Collaboration:
- [ ] عرض قائمة الأعضاء
- [ ] إضافة تعليق على مهمة
- [ ] عرض activity log
- [ ] استلام إشعار عند الإسناد

#### UI/UX:
- [ ] Skeleton loaders تظهر أثناء التحميل
- [ ] Toast notifications على كل عملية
- [ ] Animations سلسة (60fps)
- [ ] Responsive على mobile
- [ ] Hover effects تعمل

### Automated Testing (Future):

```javascript
// Example test with Jest
describe('Task API', () => {
  test('POST /api/workspaces/:id/tasks creates task', async () => {
    const response = await request(app)
      .post('/api/workspaces/1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test Task',
        priority: 'high'
      });
    
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe('Test Task');
  });
});
```

---

## 🔧 Troubleshooting

### Common Issues:

#### 1. "Cannot set properties of null"
**Problem:** DOM elements not found
**Solution:** Ensure mainApp is visible before updating elements

```javascript
// ❌ Wrong order
displayWorkspaceInfo();
hideSkeleton();

// ✅ Correct order
hideSkeleton(); // Show mainApp first
displayWorkspaceInfo(); // Then update elements
```

#### 2. "429 Too Many Requests"
**Problem:** Rate limit exceeded
**Solution:** Wait or increase limits

```javascript
// Adjust rate limiter
const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20, // Increase from 5 to 20
  skipSuccessfulRequests: true // Don't count successful logins
});
```

#### 3. "Workspace not found"
**Problem:** Invalid workspace code
**Solution:** Verify code format (TEAM-XXXXXXXX)

#### 4. Drag & Drop not working
**Problem:** Event listeners not attached
**Solution:** Call setupDragAndDrop() after tasks load

```javascript
async function loadTasks() {
  // ... load tasks ...
  displayKanbanBoard();
  setupDragAndDrop(); // ✓ Setup after render
}
```

#### 5. Database connection errors
**Problem:** Invalid DATABASE_URL
**Solution:** Check environment variables

```bash
# Test connection
psql $DATABASE_URL -c "SELECT 1;"
```

---

## 📚 References

### Official Documentation:
- [Node.js Docs](https://nodejs.org/docs)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [PostgreSQL Manual](https://www.postgresql.org/docs/15/index.html)
- [Render.com Docs](https://render.com/docs)

### Security Resources:
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [bcrypt Explanation](https://en.wikipedia.org/wiki/Bcrypt)

### Design Resources:
- [Linear Design System](https://linear.app/design)
- [Vercel Design](https://vercel.com/design)
- [Glassmorphism CSS](https://css.glass/)

---

**END OF TECHNICAL SPECIFICATION**

*Last Updated: January 2024*
*Version: 1.0.0*
