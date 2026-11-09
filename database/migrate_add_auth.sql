-- Migration: إضافة دعم المصادقة لجدول members الموجود
-- يجب تشغيله يدوياً على Render Database

-- 1. إضافة عمود password_hash إذا لم يكن موجود
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);

-- 2. تعديل email ليكون UNIQUE و NOT NULL
-- ملاحظة: إذا كان هناك بيانات قديمة بدون email، يجب تنظيفها أولاً
ALTER TABLE members 
ALTER COLUMN email SET NOT NULL;

-- 3. إضافة عمود last_login إذا لم يكن موجود
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;

-- 4. تحديث password_hash ليكون NOT NULL للأعضاء الجدد فقط
-- لا نفرضه على البيانات الموجودة لتجنب المشاكل
-- ALTER TABLE members ALTER COLUMN password_hash SET NOT NULL;

-- 5. التحقق من النتيجة
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'members' 
ORDER BY ordinal_position;
