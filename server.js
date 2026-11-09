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
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ============= إعدادات Middleware =============
app.use(cors());
app.use(express.json());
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
      email VARCHAR(255),
      role VARCHAR(50) DEFAULT 'member',
      avatar_color VARCHAR(7) DEFAULT '#667eea',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_members_workspace ON members(workspace_id);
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
  await pool.query(createTasks);
  await pool.query(createComments);
  
  console.log('✅ تم إنشاء الجداول بنجاح');
}

// ============= دوال مساعدة =============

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

// ============= Workspaces Routes =============

/**
 * POST /api/workspaces - إنشاء مساحة عمل جديدة
 */
app.post('/api/workspaces', async (req, res) => {
  try {
    const { name, description, ownerName, ownerEmail } = req.body;

    if (!name || !ownerName) {
      return res.status(400).json({
        success: false,
        error: 'اسم المساحة واسم المالك مطلوبان'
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

    // إنشاء مساحة العمل
    const workspaceResult = await pool.query(
      'INSERT INTO workspaces (name, code, description) VALUES ($1, $2, $3) RETURNING *',
      [name, code, description || null]
    );

    const workspace = workspaceResult.rows[0];

    // إضافة المالك كعضو
    const memberResult = await pool.query(
      'INSERT INTO members (workspace_id, name, email, role, avatar_color) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [workspace.id, ownerName, ownerEmail || null, 'owner', generateAvatarColor()]
    );

    res.status(201).json({
      success: true,
      message: 'تم إنشاء مساحة العمل بنجاح',
      data: {
        workspace,
        owner: memberResult.rows[0]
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
app.get('/api/workspaces/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const result = await pool.query(
      'SELECT * FROM workspaces WHERE code = $1',
      [code]
    );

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
app.get('/api/workspaces/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;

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
app.post('/api/workspaces/:id/members', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'اسم العضو مطلوب'
      });
    }

    const result = await pool.query(
      'INSERT INTO members (workspace_id, name, email, avatar_color) VALUES ($1, $2, $3, $4) RETURNING *',
      [id, name, email || null, generateAvatarColor()]
    );

    res.status(201).json({
      success: true,
      message: 'تم إضافة العضو بنجاح',
      data: result.rows[0]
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
app.get('/api/workspaces/:id/members', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM members WHERE workspace_id = $1 ORDER BY created_at ASC',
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
app.get('/api/workspaces/:id/tasks', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, assigned_to } = req.query;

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
app.post('/api/workspaces/:id/tasks', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, assigned_to, created_by, priority, due_date } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'عنوان المهمة مطلوب'
      });
    }

    const result = await pool.query(
      `INSERT INTO tasks (workspace_id, title, description, assigned_to, created_by, priority, due_date) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [id, title, description || null, assigned_to || null, created_by || null, priority || 'medium', due_date || null]
    );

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
app.put('/api/workspaces/:id/tasks/:taskId', async (req, res) => {
  try {
    const { id, taskId } = req.params;
    const { title, description, status, assigned_to, priority, due_date } = req.body;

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
app.delete('/api/workspaces/:id/tasks/:taskId', async (req, res) => {
  try {
    const { id, taskId } = req.params;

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
app.get('/api/tasks/:id/comments', async (req, res) => {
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
app.post('/api/tasks/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const { member_id, content } = req.body;

    if (!member_id || !content) {
      return res.status(400).json({
        success: false,
        error: 'معرف العضو والمحتوى مطلوبان'
      });
    }

    const result = await pool.query(
      'INSERT INTO comments (task_id, member_id, content) VALUES ($1, $2, $3) RETURNING *',
      [id, member_id, content]
    );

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
