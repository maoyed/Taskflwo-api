/**
 * نظام تدوين شخصي وإدارة ملاحظات
 * Personal Notes API - Backend Server
 * 
 * هذا الملف يحتوي على:
 * - الاتصال بقاعدة بيانات PostgreSQL
 * - إنشاء الجداول تلقائياً
 * - مسارات REST API لعمليات CRUD
 * - معالجة الأخطاء الشاملة
 */

// استيراد المكتبات المطلوبة
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

// إنشاء تطبيق Express
const app = express();
const PORT = process.env.PORT || 3000;

// إعدادات Middleware
app.use(cors()); // للسماح بطلبات من نطاقات مختلفة
app.use(express.json()); // لتحليل JSON في الطلبات
app.use(express.static('public')); // لتقديم الملفات الثابتة (HTML, CSS, JS)

// إعداد الاتصال بقاعدة البيانات PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false // مطلوب لبعض خدمات السحابة
  } : false
});

// دالة لاختبار الاتصال بقاعدة البيانات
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

// دالة لإنشاء جدول الملاحظات تلقائياً
async function initializeDatabase() {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS notes (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      done BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE INDEX IF NOT EXISTS idx_notes_done ON notes(done);
  `;

  try {
    await pool.query(createTableQuery);
    console.log('✅ جدول الملاحظات جاهز للاستخدام');
  } catch (error) {
    console.error('❌ خطأ في إنشاء الجدول:', error.message);
    throw error;
  }
}

// ============= مسارات API =============

/**
 * GET / - الصفحة الرئيسية
 */
app.get('/', (req, res) => {
  res.json({
    message: '🎉 مرحباً بك في نظام التدوين الشخصي',
    version: '1.0.0',
    endpoints: {
      'GET /notes': 'جلب جميع الملاحظات',
      'GET /notes/:id': 'جلب ملاحظة محددة',
      'POST /notes': 'إضافة ملاحظة جديدة',
      'PUT /notes/:id': 'تحديث ملاحظة',
      'DELETE /notes/:id': 'حذف ملاحظة'
    }
  });
});

/**
 * GET /notes - جلب جميع الملاحظات
 * Query Parameters:
 *   - done: true/false (اختياري) - لفلترة الملاحظات حسب الحالة
 */
app.get('/notes', async (req, res) => {
  try {
    const { done } = req.query;
    
    let query = 'SELECT * FROM notes';
    let params = [];
    
    // إضافة فلتر حسب الحالة إذا تم تحديدها
    if (done !== undefined) {
      query += ' WHERE done = $1';
      params.push(done === 'true');
    }
    
    query += ' ORDER BY created_at DESC';
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('خطأ في جلب الملاحظات:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب الملاحظات'
    });
  }
});

/**
 * GET /notes/:id - جلب ملاحظة محددة
 */
app.get('/notes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'SELECT * FROM notes WHERE id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'الملاحظة غير موجودة'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في جلب الملاحظة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب الملاحظة'
    });
  }
});

/**
 * POST /notes - إضافة ملاحظة جديدة
 * Body: { title: string, content: string, done?: boolean }
 */
app.post('/notes', async (req, res) => {
  try {
    const { title, content, done = false } = req.body;
    
    // التحقق من صحة البيانات
    if (!title || !content) {
      return res.status(400).json({
        success: false,
        error: 'العنوان والمحتوى مطلوبان'
      });
    }
    
    if (title.trim().length === 0 || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'العنوان والمحتوى لا يمكن أن يكونا فارغين'
      });
    }
    
    const result = await pool.query(
      'INSERT INTO notes (title, content, done) VALUES ($1, $2, $3) RETURNING *',
      [title.trim(), content.trim(), done]
    );
    
    res.status(201).json({
      success: true,
      message: 'تم إضافة الملاحظة بنجاح',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في إضافة الملاحظة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء إضافة الملاحظة'
    });
  }
});

/**
 * PUT /notes/:id - تحديث ملاحظة موجودة
 * Body: { title?: string, content?: string, done?: boolean }
 */
app.put('/notes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, done } = req.body;
    
    // التحقق من وجود الملاحظة
    const checkResult = await pool.query(
      'SELECT * FROM notes WHERE id = $1',
      [id]
    );
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'الملاحظة غير موجودة'
      });
    }
    
    // بناء استعلام التحديث الديناميكي
    const updates = [];
    const values = [];
    let paramCount = 1;
    
    if (title !== undefined) {
      updates.push(`title = $${paramCount}`);
      values.push(title.trim());
      paramCount++;
    }
    
    if (content !== undefined) {
      updates.push(`content = $${paramCount}`);
      values.push(content.trim());
      paramCount++;
    }
    
    if (done !== undefined) {
      updates.push(`done = $${paramCount}`);
      values.push(done);
      paramCount++;
    }
    
    // إضافة تحديث وقت التعديل
    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    
    if (updates.length === 1) { // فقط updated_at
      return res.status(400).json({
        success: false,
        error: 'لم يتم تقديم أي بيانات للتحديث'
      });
    }
    
    values.push(id);
    
    const query = `
      UPDATE notes 
      SET ${updates.join(', ')} 
      WHERE id = $${paramCount}
      RETURNING *
    `;
    
    const result = await pool.query(query, values);
    
    res.json({
      success: true,
      message: 'تم تحديث الملاحظة بنجاح',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في تحديث الملاحظة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء تحديث الملاحظة'
    });
  }
});

/**
 * DELETE /notes/:id - حذف ملاحظة
 */
app.delete('/notes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'DELETE FROM notes WHERE id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'الملاحظة غير موجودة'
      });
    }
    
    res.json({
      success: true,
      message: 'تم حذف الملاحظة بنجاح',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('خطأ في حذف الملاحظة:', error);
    res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء حذف الملاحظة'
    });
  }
});

/**
 * GET /health - فحص صحة الخادم
 */
app.get('/health', async (req, res) => {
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

// معالج للمسارات غير الموجودة
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'المسار المطلوب غير موجود'
  });
});

// معالج الأخطاء العام
app.use((error, req, res, next) => {
  console.error('خطأ غير متوقع:', error);
  res.status(500).json({
    success: false,
    error: 'حدث خطأ في الخادم'
  });
});

// بدء تشغيل الخادم
async function startServer() {
  try {
    // اختبار الاتصال بقاعدة البيانات
    const isConnected = await testDatabaseConnection();
    if (!isConnected) {
      console.error('⚠️  تحذير: فشل الاتصال بقاعدة البيانات. تأكد من أن PostgreSQL يعمل وأن معلومات الاتصال صحيحة.');
      process.exit(1);
    }
    
    // إنشاء الجداول
    await initializeDatabase();
    
    // بدء الاستماع للطلبات
    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════════╗
║   🚀 الخادم يعمل بنجاح                    ║
║   📍 المنفذ: ${PORT}                        ║
║   🌍 الرابط: http://localhost:${PORT}      ║
║   📚 API Docs: http://localhost:${PORT}/    ║
╚════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('❌ فشل في بدء الخادم:', error.message);
    process.exit(1);
  }
}

// التعامل مع إيقاف الخادم بشكل صحيح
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

// تشغيل الخادم
startServer();
