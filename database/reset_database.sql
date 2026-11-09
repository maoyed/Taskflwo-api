-- ⚠️ تحذير: هذا السكريبت سيحذف جميع البيانات!
-- استخدمه فقط في Development أو إذا كنت متأكد

-- حذف الجداول بالترتيب العكسي (بسبب Foreign Keys)
DROP TABLE IF EXISTS activity_log CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS comments CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS members CASCADE;
DROP TABLE IF EXISTS workspaces CASCADE;

-- الآن شغّل schema.sql لإعادة إنشاء الجداول بالتعريف الصحيح
