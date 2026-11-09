-- ============================================
-- Schema للنظام متعدد المساحات (Multi-Workspace)
-- نظام إدارة المهام للفرق البرمجية
-- ============================================

-- 1️⃣ جدول مساحات العمل (Workspaces)
CREATE TABLE IF NOT EXISTS workspaces (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- فهرس لتسريع البحث بالكود
CREATE INDEX IF NOT EXISTS idx_workspaces_code ON workspaces(code);

-- ============================================

-- 2️⃣ جدول الأعضاء (Members) - محسّن مع المصادقة
CREATE TABLE IF NOT EXISTS members (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL, -- bcrypt hash للأمان
  role VARCHAR(50) DEFAULT 'member', -- 'owner', 'admin', or 'member'
  avatar_color VARCHAR(7) DEFAULT '#667eea', -- لون للأفاتار
  last_login TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- فهرس لتسريع الاستعلامات
CREATE INDEX IF NOT EXISTS idx_members_workspace ON members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_members_email ON members(email);
CREATE INDEX IF NOT EXISTS idx_members_active ON members(is_active);

-- ============================================

-- 3️⃣ جدول المهام (Tasks) - محسّن
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'todo', -- 'todo', 'in_progress', 'in_review', 'done'
  priority VARCHAR(20) DEFAULT 'medium', -- 'low', 'medium', 'high'
  assigned_to INTEGER REFERENCES members(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES members(id) ON DELETE SET NULL,
  due_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- فهارس للأداء
CREATE INDEX IF NOT EXISTS idx_tasks_workspace ON tasks(workspace_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);

-- ============================================

-- 4️⃣ جدول التعليقات (Comments)
CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- فهرس لتسريع جلب تعليقات المهمة
CREATE INDEX IF NOT EXISTS idx_comments_task ON comments(task_id);

-- ============================================

-- 5️⃣ جدول الجلسات (Sessions) - للمصادقة
CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  token VARCHAR(500) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- فهرس للبحث السريع
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_member ON sessions(member_id);

-- ============================================

-- 6️⃣ جدول الإشعارات (Notifications)
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL, -- 'task_assigned', 'comment_added', 'status_changed'
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- فهرس للأداء
CREATE INDEX IF NOT EXISTS idx_notifications_member ON notifications(member_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- ============================================

-- 7️⃣ جدول سجل النشاطات (Activity Log)
CREATE TABLE IF NOT EXISTS activity_log (
  id SERIAL PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
  task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL, -- 'created', 'updated', 'deleted', 'commented'
  details JSONB, -- تفاصيل إضافية
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- فهرس للاستعلامات
CREATE INDEX IF NOT EXISTS idx_activity_workspace ON activity_log(workspace_id);
CREATE INDEX IF NOT EXISTS idx_activity_task ON activity_log(task_id);

-- ============================================

-- دالة لتحديث updated_at تلقائياً
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = CURRENT_TIMESTAMP;
   RETURN NEW;
END;
$$ language 'plpgsql';

-- تطبيق الدالة على الجداول
CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================

-- بيانات تجريبية (للتطوير فقط - يمكن حذفها)
-- INSERT INTO workspaces (name, code, description) VALUES 
--   ('فريق التطوير الأول', 'TEAM-DEV-001', 'فريق تطوير المشاريع الرئيسية'),
--   ('فريق البنية التحتية', 'TEAM-OPS-002', 'فريق DevOps والبنية التحتية');

-- ============================================
-- ملاحظات مهمة:
-- 
-- 1. العزل: كل workspace_id يعزل البيانات تماماً
-- 2. الأمان: ON DELETE CASCADE يحذف البيانات المرتبطة تلقائياً
-- 3. الفهارس: لتحسين الأداء في الاستعلامات
-- 4. التواريخ: updated_at يتحدث تلقائياً عند التعديل
-- ============================================
