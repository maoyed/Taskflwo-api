/**
 * 🚀 نظام إدارة المهام متعدد المساحات
 * Multi-Workspace Task Management System
 * 
 * النظام يدعم:
 * - مساحات عمل معزولة للفرق
 * - إدارة الأعضاء
 * - مهام مع حالات متعددة
 * - نظام تعليقات
 * - إسناد المهام
 */

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// استيراد middleware المخصص
const { authenticateToken, optionalAuth } = require('./middleware/auth');
const { 
  validateEmail, 
  validatePassword, 
  sanitizeInput,
  validateWorkspaceName,
  validateTaskData
} = require('./middleware/validation');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// ============= إعدادات الأمان =============
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'"], // السماح بـ onclick, onchange
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL 
    : '*',
  credentials: true
}));

// Rate limiting - إعدادات معدلة لتجنب 429 errors
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 200, // حد أقصى 200 طلب لكل IP
  message: { 
    success: false, 
    error: 'تم تجاوز عدد الطلبات المسموح به، يرجى المحاولة لاحقاً' 
  },
  standardHeaders: true,
  legacyHeaders: false
});

const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 دقائق فقط
  max: 20, // 20 محاولة كل 5 دقائق (بدلاً من 5 كل 15 دقيقة)
  message: { 
    success: false, 
    error: 'تم تجاوز عدد محاولات تسجيل الدخول، يرجى المحاولة بعد قليل' 
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true // لا تحسب الطلبات الناجحة!
});

app.use('/api/', limiter);
app.use('/api/auth/', authLimiter);

// ============= إعدادات Middleware =============
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static('public'));

// ============= قاعدة البيانات =============
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false
});

// دالة اختبار الاتصال
async function testDatabaseConnection() {
  try {
    const client = await pool.connect();
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح');
    client.release();
    return true;
  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:', error.message);
    return false;
  }
}

// دالة تهيئة الجداول
async function initializeDatabase() {
  const fs = require('fs');
  const path = require('path');
  
  try {
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    
    // إذا كان الملف موجود، استخدمه
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      await pool.query(schema);
      console.log('✅ تم تهيئة قاعدة البيانات من schema.sql');
    } else {
      // وإلا استخدم schema مضمن
      await createTablesInline();
    }
  } catch (error) {
    console.error('⚠️  خطأ في تهيئة قاعدة البيانات:', error.message);
    // المحاولة بالـ inline schema
    await createTablesInline();
  }
}

// دالة إنشاء الجداول (fallback)
async function createTablesInline() {
  const createWorkspaces = `
    CREATE TABLE IF NOT EXISTS workspaces (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      code VARCHAR(50) UNIQUE NOT NULL,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_workspaces_code ON workspaces(code);
  `;

  const createMembers = `
    CREATE TABLE IF NOT EXISTS members (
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
    CREATE INDEX IF NOT EXISTS idx_members_workspace ON members(workspace_id);
    CREATE INDEX IF NOT EXISTS idx_members_email ON members(email);
  `;

  const createSessions = `
    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
    CREATE INDEX IF NOT EXISTS idx_sessions_member ON sessions(member_id);
  `;

  const createNotifications = `
    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT,
      link VARCHAR(500),
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_member ON notifications(member_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
  `;

  const createActivityLog = `
    CREATE TABLE IF NOT EXISTS activity_log (
      id SERIAL PRIMARY KEY,
      workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
      action VARCHAR(100) NOT NULL,
      entity_type VARCHAR(50),
      entity_id INTEGER,
      details JSONB,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_activity_workspace ON activity_log(workspace_id);
    CREATE INDEX IF NOT EXISTS idx_activity_member ON activity_log(member_id);
  `;

  const createTasks = `
    CREATE TABLE IF NOT EXISTS tasks (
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
    CREATE INDEX IF NOT EXISTS idx_tasks_workspace ON tasks(workspace_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  `;

  const createComments = `
    CREATE TABLE IF NOT EXISTS comments (
      id SERIAL PRIMARY KEY,
      task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_comments_task ON comments(task_id);
  `;

  await pool.query(createWorkspaces);
  await pool.query(createMembers);
  await pool.query(createSessions);
  await pool.query(createNotifications);
  await pool.query(createActivityLog);
  await pool.query(createTasks);
  await pool.query(createComments);
  
  console.log('✅ تم إنشاء الجداول بنجاح');
}

// ============= دوال مساعدة =============

// تسجيل نشاط في النظام
async function logActivity(workspace_id, member_id, action, entity_type, entity_id, details = {}) {
  try {
    await pool.query(
      'INSERT INTO activity_log (workspace_id, member_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5, $6)',
      [workspace_id, member_id, action, entity_type, entity_id, JSON.stringify(details)]
    );
  } catch (error) {
    console.error('خطأ في تسجيل النشاط:', error.message);
  }
}

// إنشاء إشعار
async function createNotification(member_id, type, title, message, link = null) {
  try {
    await pool.query(
      'INSERT INTO notifications (member_id, type, title, message, link) VALUES ($1, $2, $3, $4, $5)',
      [member_id, type, title, message, link]
    );
  } catch (error) {
    console.error('خطأ في إنشاء الإشعار:', error.message);
  }
}

// توليد كود فريد للـ workspace
function generateWorkspaceCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'TEAM-';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// توليد لون عشوائي للأفاتار
function generateAvatarColor() {
  const colors = [
    '#667eea', '#764ba2', '#f093fb', '#4facfe',
    '#43e97b', '#fa709a', '#fee140', '#30cfd0'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

// ============= المسارات (Routes) =============

/**
 * GET / - الصفحة الرئيسية
 */
app.get('/api', (req, res) => {
  res.json({
    message: '🎉 مرحباً في نظام إدارة المهام متعدد المساحات',
    version: '2.0.0',
    features: ['Multi-Workspace', 'Team Management', 'Task Assignment', 'Comments'],
    endpoints: {
      workspaces: {
        'POST /api/workspaces': 'إنشاء مساحة عمل جديدة',
        'GET /api/workspaces/:code': 'الحصول على مساحة العمل بالكود',
        'GET /api/workspaces/:id/stats': 'إحصائيات المساحة'
      },
      members: {
        'POST /api/workspaces/:id/members': 'إضافة عضو',
        'GET /api/workspaces/:id/members': 'قائمة الأعضاء'
      },
      tasks: {
        'GET /api/workspaces/:id/tasks': 'جلب مهام الفريق',
        'POST /api/workspaces/:id/tasks': 'إضافة مهمة',
        'PUT /api/workspaces/:id/tasks/:taskId': 'تحديث مهمة',
        'DELETE /api/workspaces/:id/tasks/:taskId': 'حذف مهمة'
      },
      comments: {
        'GET /api/tasks/:id/comments': 'جلب التعليقات',
        'POST /api/tasks/:id/comments': 'إضافة تعليق'
      }
    }
  });
});

// ============= Authentication Routes =============

/**
 * POST /api/auth/register - تسجيل حساب جديد
 */
app.post('/api/auth/register', sanitizeInput, validateEmail, validatePassword, async (req, res) => {
  try {
    const { email, password, name, workspace_code } = req.body;

    // التحقق من أن البريد غير مسجل
    const existingUser = await pool.query('SELECT id FROM members WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'البريد الإلكتروني مسجل بالفعل'
      });
    }

    // التحقق من وجود المساحة
    const workspace = await pool.query('SELECT id FROM workspaces WHERE code = $1', [workspace_code]);
    if (workspace.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'مساحة العمل غير موجودة'
      });
    }

    // تشفير كلمة المرور
    const password_hash = await bcrypt.hash(password, 10);

    // إضافة العضو
    const result = await pool.query(
      'INSERT INTO members (workspace_id, name, email, password_hash, avatar_color) VALUES ($1, $2, $3, $4, $5) RETURNING id, workspace_id, name, email, role, avatar_color',
      [workspace.rows[0].id, name, email, password_hash, generateAvatarColor()]
    );

    const member = result.rows[0];

    // إنشاء JWT
    const token = jwt.sign(
      { id: member.id, workspace_id: member.workspace_id, email: member.email, role: member.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // حفظ الجلسة
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 أيام
    await pool.query(
      'INSERT INTO sessions (member_id, token, expires_at) VALUES ($1, $2, $3)',
      [member.id, token, expiresAt]
    );

    // تسجيل النشاط
    await logActivity(member.workspace_id, member.id, 'MEMBER_REGISTERED', 'member', member.id);

    res.status(201).json({
      success: true,
      message: 'تم التسجيل بنجاح',
      data: {
        member,
        token
      }
    });
  } catch (error) {
    console.error('خطأ في التسجيل:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء التسجيل'
    });
  }
});

/**
 * POST /api/auth/login - تسجيل الدخول
 */
app.post('/api/auth/login', validateEmail, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'البريد الإلكتروني وكلمة المرور مطلوبان'
      });
    }

    // البحث عن المستخدم
    const result = await pool.query(
      'SELECT * FROM members WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }

    const member = result.rows[0];

    // التحقق من كلمة المرور
    const isValidPassword = await bcrypt.compare(password, member.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }

    // إنشاء JWT
    const token = jwt.sign(
      { id: member.id, workspace_id: member.workspace_id, email: member.email, role: member.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // حفظ الجلسة
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await pool.query(
      'INSERT INTO sessions (member_id, token, expires_at) VALUES ($1, $2, $3)',
      [member.id, token, expiresAt]
    );

    // تحديث آخر تسجيل دخول
    await pool.query(
      'UPDATE members SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
      [member.id]
    );

    // تسجيل النشاط
    await logActivity(member.workspace_id, member.id, 'MEMBER_LOGIN', 'member', member.id);

    // إزالة كلمة المرور من الاستجابة
    delete member.password_hash;

    res.json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      data: {
        member,
        token
      }
    });
  } catch (error) {
    console.error('خطأ في تسجيل الدخول:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء تسجيل الدخول'
    });
  }
});

/**
 * POST /api/auth/logout - تسجيل الخروج
 */
app.post('/api/auth/logout', authenticateToken, async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    // حذف الجلسة
    await pool.query('DELETE FROM sessions WHERE token = $1', [token]);

    // تسجيل النشاط
    await logActivity(req.user.workspace_id, req.user.id, 'MEMBER_LOGOUT', 'member', req.user.id);

    res.json({
      success: true,
      message: 'تم تسجيل الخروج بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تسجيل الخروج:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء تسجيل الخروج'
    });
  }
});

/**
 * GET /api/auth/me - الحصول على المستخدم الحالي
 */
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT m.id, m.workspace_id, m.name, m.email, m.role, m.avatar_color, m.created_at, m.last_login,
              w.name as workspace_name, w.code as workspace_code
       FROM members m
       JOIN workspaces w ON m.workspace_id = w.id
       WHERE m.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'المستخدم غير موجود'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في جلب بيانات المستخدم:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب بيانات المستخدم'
    });
  }
});

// ============= Workspaces Routes =============

/**
 * POST /api/workspaces - إنشاء مساحة عمل جديدة
 */
app.post('/api/workspaces', sanitizeInput, validateEmail, validatePassword, validateWorkspaceName, async (req, res) => {
  try {
    const { name, description, ownerName, ownerEmail, ownerPassword } = req.body;

    if (!name || !ownerName || !ownerEmail || !ownerPassword) {
      return res.status(400).json({
        success: false,
        error: 'جميع الحقول مطلوبة: اسم المساحة، اسم المالك، البريد الإلكتروني، كلمة المرور'
      });
    }

    // التحقق من أن البريد غير مسجل
    const existingUser = await pool.query('SELECT id FROM members WHERE email = $1', [ownerEmail]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'البريد الإلكتروني مسجل بالفعل'
      });
    }

    // توليد كود فريد
    let code = generateWorkspaceCode();
    let codeExists = true;
    
    // التأكد من عدم تكرار الكود
    while (codeExists) {
      const check = await pool.query('SELECT id FROM workspaces WHERE code = $1', [code]);
      if (check.rows.length === 0) {
        codeExists = false;
      } else {
        code = generateWorkspaceCode();
      }
    }

    // تشفير كلمة المرور
    const password_hash = await bcrypt.hash(ownerPassword, 10);

    // إنشاء مساحة العمل
    const workspaceResult = await pool.query(
      'INSERT INTO workspaces (name, code, description) VALUES ($1, $2, $3) RETURNING *',
      [name, code, description || null]
    );

    const workspace = workspaceResult.rows[0];

    // إضافة المالك كعضو
    const memberResult = await pool.query(
      'INSERT INTO members (workspace_id, name, email, password_hash, role, avatar_color) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, workspace_id, name, email, role, avatar_color',
      [workspace.id, ownerName, ownerEmail, password_hash, 'owner', generateAvatarColor()]
    );

    const owner = memberResult.rows[0];

    // إنشاء JWT
    const token = jwt.sign(
      { id: owner.id, workspace_id: owner.workspace_id, email: owner.email, role: 'owner' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // حفظ الجلسة
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await pool.query(
      'INSERT INTO sessions (member_id, token, expires_at) VALUES ($1, $2, $3)',
      [owner.id, token, expiresAt]
    );

    // تسجيل النشاط
    await logActivity(workspace.id, owner.id, 'WORKSPACE_CREATED', 'workspace', workspace.id);

    res.status(201).json({
      success: true,
      message: 'تم إنشاء مساحة العمل بنجاح',
      data: {
        workspace,
        owner,
        token
      }
    });
  } catch (error) {
    console.error('خطأ في إنشاء مساحة العمل:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء إنشاء مساحة العمل'
    });
  }
});

/**
 * GET /api/workspaces/:code - الحصول على مساحة العمل بالكود
 */
app.get('/api/workspaces/:code', optionalAuth, async (req, res) => {
  try {
    const { code } = req.params;

    // التحقق إذا كان المعامل رقم (ID) أو نص (code)
    const isNumeric = /^\d+$/.test(code);
    
    let result;
    if (isNumeric) {
      // إذا كان رقم، ابحث بالـ ID (يحتاج authentication)
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'يجب تسجيل الدخول للوصول لهذه المساحة'
        });
      }
      
      result = await pool.query(
        'SELECT * FROM workspaces WHERE id = $1',
        [parseInt(code)]
      );
    } else {
      // إذا كان نص، ابحث بالـ code
      result = await pool.query(
        'SELECT * FROM workspaces WHERE code = $1',
        [code]
      );
    }

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'مساحة العمل غير موجودة'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في جلب مساحة العمل:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب مساحة العمل'
    });
  }
});

/**
 * GET /api/workspaces/:id/stats - إحصائيات المساحة
 */
app.get('/api/workspaces/:id/stats', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    const stats = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM tasks WHERE workspace_id = $1) as total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE workspace_id = $1 AND status = 'todo') as todo,
        (SELECT COUNT(*) FROM tasks WHERE workspace_id = $1 AND status = 'in_progress') as in_progress,
        (SELECT COUNT(*) FROM tasks WHERE workspace_id = $1 AND status = 'in_review') as in_review,
        (SELECT COUNT(*) FROM tasks WHERE workspace_id = $1 AND status = 'done') as done,
        (SELECT COUNT(*) FROM members WHERE workspace_id = $1) as total_members
    `, [id]);

    res.json({
      success: true,
      data: stats.rows[0]
    });
  } catch (error) {
    console.error('خطأ في جلب الإحصائيات:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب الإحصائيات'
    });
  }
});

// ============= Members Routes =============

/**
 * POST /api/workspaces/:id/members - إضافة عضو
 */
app.post('/api/workspaces/:id/members', authenticateToken, sanitizeInput, validateEmail, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role } = req.body;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    // فقط المالك والأدمن يمكنهم إضافة أعضاء
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية إضافة أعضاء'
      });
    }

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'اسم العضو والبريد الإلكتروني مطلوبان'
      });
    }

    // التحقق من أن البريد غير مسجل
    const existingUser = await pool.query('SELECT id FROM members WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'البريد الإلكتروني مسجل بالفعل'
      });
    }

    // كلمة مرور مؤقتة
    const tempPassword = Math.random().toString(36).slice(-8);
    const password_hash = await bcrypt.hash(tempPassword, 10);

    const result = await pool.query(
      'INSERT INTO members (workspace_id, name, email, password_hash, role, avatar_color) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, workspace_id, name, email, role, avatar_color',
      [id, name, email, password_hash, role || 'member', generateAvatarColor()]
    );

    // تسجيل النشاط
    await logActivity(id, req.user.id, 'MEMBER_ADDED', 'member', result.rows[0].id, { added_by: req.user.name });

    // إشعار العضو الجديد (في حال تطبيق نظام البريد)
    await createNotification(
      result.rows[0].id,
      'WELCOME',
      'مرحباً بك!',
      `تمت إضافتك إلى المساحة. كلمة المرور المؤقتة: ${tempPassword}`
    );

    res.status(201).json({
      success: true,
      message: 'تم إضافة العضو بنجاح',
      data: {
        member: result.rows[0],
        tempPassword // في الإنتاج، يُرسل عبر البريد
      }
    });
  } catch (error) {
    console.error('خطأ في إضافة العضو:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء إضافة العضو'
    });
  }
});

/**
 * GET /api/workspaces/:id/members - قائمة الأعضاء
 */
app.get('/api/workspaces/:id/members', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    const result = await pool.query(
      'SELECT id, workspace_id, name, email, role, avatar_color, created_at, last_login FROM members WHERE workspace_id = $1 ORDER BY created_at ASC',
      [id]
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('خطأ في جلب الأعضاء:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب الأعضاء'
    });
  }
});

// ============= Tasks Routes =============

/**
 * GET /api/workspaces/:id/tasks - جلب مهام الفريق
 */
app.get('/api/workspaces/:id/tasks', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, assigned_to } = req.query;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    let query = `
      SELECT 
        t.*,
        m1.name as assigned_to_name,
        m1.avatar_color as assigned_to_color,
        m2.name as created_by_name
      FROM tasks t
      LEFT JOIN members m1 ON t.assigned_to = m1.id
      LEFT JOIN members m2 ON t.created_by = m2.id
      WHERE t.workspace_id = $1
    `;

    const params = [id];
    let paramCount = 2;

    if (status) {
      query += ` AND t.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (assigned_to) {
      query += ` AND t.assigned_to = $${paramCount}`;
      params.push(assigned_to);
      paramCount++;
    }

    query += ' ORDER BY t.created_at DESC';

    const result = await pool.query(query, params);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('خطأ في جلب المهام:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب المهام'
    });
  }
});

/**
 * POST /api/workspaces/:id/tasks - إضافة مهمة
 */
app.post('/api/workspaces/:id/tasks', authenticateToken, sanitizeInput, validateTaskData, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, assigned_to, priority, due_date } = req.body;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'عنوان المهمة مطلوب'
      });
    }

    const result = await pool.query(
      `INSERT INTO tasks (workspace_id, title, description, assigned_to, created_by, priority, due_date) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [id, title, description || null, assigned_to || null, req.user.id, priority || 'medium', due_date || null]
    );

    // تسجيل النشاط
    await logActivity(id, req.user.id, 'TASK_CREATED', 'task', result.rows[0].id, { title });

    // إشعار للشخص المسند إليه
    if (assigned_to) {
      await createNotification(
        assigned_to,
        'TASK_ASSIGNED',
        'مهمة جديدة',
        `تم إسناد مهمة "${title}" إليك`,
        `/task/${result.rows[0].id}`
      );
    }

    res.status(201).json({
      success: true,
      message: 'تم إضافة المهمة بنجاح',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في إضافة المهمة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء إضافة المهمة'
    });
  }
});

/**
 * PUT /api/workspaces/:id/tasks/:taskId - تحديث مهمة
 */
app.put('/api/workspaces/:id/tasks/:taskId', authenticateToken, sanitizeInput, async (req, res) => {
  try {
    const { id, taskId } = req.params;
    const { title, description, status, assigned_to, priority, due_date } = req.body;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    // التحقق من أن المهمة تنتمي لهذه المساحة (العزل)
    const check = await pool.query(
      'SELECT * FROM tasks WHERE id = $1 AND workspace_id = $2',
      [taskId, id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'المهمة غير موجودة'
      });
    }

    // بناء استعلام التحديث
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (title !== undefined) {
      updates.push(`title = $${paramCount}`);
      values.push(title);
      paramCount++;
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount}`);
      values.push(description);
      paramCount++;
    }
    if (status !== undefined) {
      updates.push(`status = $${paramCount}`);
      values.push(status);
      paramCount++;
    }
    if (assigned_to !== undefined) {
      updates.push(`assigned_to = $${paramCount}`);
      values.push(assigned_to);
      paramCount++;
    }
    if (priority !== undefined) {
      updates.push(`priority = $${paramCount}`);
      values.push(priority);
      paramCount++;
    }
    if (due_date !== undefined) {
      updates.push(`due_date = $${paramCount}`);
      values.push(due_date);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'لم يتم تقديم أي بيانات للتحديث'
      });
    }

    values.push(taskId);
    
    const query = `
      UPDATE tasks 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);

    // تسجيل النشاط
    const changes = {};
    if (title !== undefined) changes.title = title;
    if (status !== undefined) changes.status = status;
    if (assigned_to !== undefined) changes.assigned_to = assigned_to;
    
    await logActivity(id, req.user.id, 'TASK_UPDATED', 'task', taskId, changes);

    // إشعار إذا تغير الشخص المسند إليه
    if (assigned_to !== undefined && assigned_to !== check.rows[0].assigned_to) {
      await createNotification(
        assigned_to,
        'TASK_ASSIGNED',
        'مهمة مسندة إليك',
        `تم إسناد مهمة "${result.rows[0].title}" إليك`,
        `/task/${taskId}`
      );
    }

    res.json({
      success: true,
      message: 'تم تحديث المهمة بنجاح',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في تحديث المهمة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء تحديث المهمة'
    });
  }
});

/**
 * DELETE /api/workspaces/:id/tasks/:taskId - حذف مهمة
 */
app.delete('/api/workspaces/:id/tasks/:taskId', authenticateToken, async (req, res) => {
  try {
    const { id, taskId } = req.params;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 AND workspace_id = $2 RETURNING *',
      [taskId, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'المهمة غير موجودة'
      });
    }

    // تسجيل النشاط
    await logActivity(id, req.user.id, 'TASK_DELETED', 'task', taskId, { title: result.rows[0].title });

    res.json({
      success: true,
      message: 'تم حذف المهمة بنجاح',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في حذف المهمة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء حذف المهمة'
    });
  }
});

// ============= Comments Routes =============

/**
 * GET /api/tasks/:id/comments - جلب تعليقات المهمة
 */
app.get('/api/tasks/:id/comments', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        c.*,
        m.name as member_name,
        m.avatar_color
      FROM comments c
      JOIN members m ON c.member_id = m.id
      WHERE c.task_id = $1
      ORDER BY c.created_at ASC
    `, [id]);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('خطأ في جلب التعليقات:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب التعليقات'
    });
  }
});

/**
 * POST /api/tasks/:id/comments - إضافة تعليق
 */
app.post('/api/tasks/:id/comments', authenticateToken, sanitizeInput, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'محتوى التعليق مطلوب'
      });
    }

    // التحقق من أن المهمة موجودة وتنتمي لمساحة المستخدم
    const taskCheck = await pool.query(
      'SELECT workspace_id, title FROM tasks WHERE id = $1',
      [id]
    );

    if (taskCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'المهمة غير موجودة'
      });
    }

    if (taskCheck.rows[0].workspace_id !== req.user.workspace_id) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المهمة'
      });
    }

    const result = await pool.query(
      'INSERT INTO comments (task_id, member_id, content) VALUES ($1, $2, $3) RETURNING *',
      [id, req.user.id, content]
    );

    // تسجيل النشاط
    await logActivity(req.user.workspace_id, req.user.id, 'COMMENT_ADDED', 'comment', result.rows[0].id, { task_id: id });

    res.status(201).json({
      success: true,
      message: 'تم إضافة التعليق بنجاح',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في إضافة التعليق:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء إضافة التعليق'
    });
  }
});

// ============= Notifications Routes =============

/**
 * GET /api/notifications - جلب إشعارات المستخدم
 */
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const { limit = 20, unread_only = false } = req.query;

    let query = 'SELECT * FROM notifications WHERE member_id = $1';
    const params = [req.user.id];

    if (unread_only === 'true') {
      query += ' AND is_read = FALSE';
    }

    query += ' ORDER BY created_at DESC LIMIT $2';
    params.push(parseInt(limit));

    const result = await pool.query(query, params);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('خطأ في جلب الإشعارات:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب الإشعارات'
    });
  }
});

/**
 * PUT /api/notifications/:id/read - تعليم إشعار كمقروء
 */
app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND member_id = $2 RETURNING *',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'الإشعار غير موجود'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في تحديث الإشعار:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء تحديث الإشعار'
    });
  }
});

/**
 * PUT /api/notifications/read-all - تعليم جميع الإشعارات كمقروءة
 */
app.put('/api/notifications/read-all', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE member_id = $1 AND is_read = FALSE',
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'تم تعليم جميع الإشعارات كمقروءة'
    });
  } catch (error) {
    console.error('خطأ في تحديث الإشعارات:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء تحديث الإشعارات'
    });
  }
});

// ============= Activity Log Routes =============

/**
 * GET /api/workspaces/:id/activity - جلب سجل الأنشطة
 */
app.get('/api/workspaces/:id/activity', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 50 } = req.query;

    // التحقق من الصلاحية
    if (req.user.workspace_id !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك صلاحية الوصول لهذه المساحة'
      });
    }

    const result = await pool.query(`
      SELECT 
        a.*,
        m.name as member_name,
        m.avatar_color
      FROM activity_log a
      LEFT JOIN members m ON a.member_id = m.id
      WHERE a.workspace_id = $1
      ORDER BY a.created_at DESC
      LIMIT $2
    `, [id, parseInt(limit)]);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('خطأ في جلب سجل الأنشطة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب سجل الأنشطة'
    });
  }
});

// ============= Health Check =============

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: error.message
    });
  }
});

// ============= Error Handlers =============

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'المسار المطلوب غير موجود'
  });
});

app.use((error, req, res, next) => {
  console.error('خطأ غير متوقع:', error);
  res.status(500).json({
    success: false,
    error: 'حدث خطأ في الخادم'
  });
});

// ============= بدء الخادم =============

async function startServer() {
  try {
    const isConnected = await testDatabaseConnection();
    if (!isConnected) {
      console.error('⚠️  فشل الاتصال بقاعدة البيانات');
      process.exit(1);
    }

    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════════╗
║   🚀 نظام إدارة المهام متعدد المساحات      ║
║   📍 المنفذ: ${PORT}                        ║
║   🌍 الرابط: http://localhost:${PORT}      ║
║   📚 API: http://localhost:${PORT}/api      ║
╚════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('❌ فشل في بدء الخادم:', error.message);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  console.log('🛑 جاري إيقاف الخادم...');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\n🛑 جاري إيقاف الخادم...');
  await pool.end();
  process.exit(0);
});

startServer();
