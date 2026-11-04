# ========================================
# سكربت رفع المشروع على GitHub
# ========================================

# الانتقال لمجلد المشروع
cd "f:\college\حوسبة\نظام تدوين شخصي"

# إعداد معلومات Git (غيّر الاسم والإيميل إذا لزم)
git config user.name "maoyed"
git config user.email "maoyed@users.noreply.github.com"

# إضافة المستودع البعيد
git remote add origin https://github.com/maoyed/personal-notes-api.git

# تغيير اسم الفرع
git branch -M main

# رفع الكود
# ملاحظة: عند تشغيل هذا الأمر، سيطلب منك Username و Password
# Username: maoyed
# Password: الصق الـ Token اللي سويته (يبدأ بـ github_pat_)
git push -u origin main

Write-Host "`n✅ تم رفع الكود بنجاح على GitHub!" -ForegroundColor Green
Write-Host "🌐 شوف المستودع: https://github.com/maoyed/personal-notes-api" -ForegroundColor Cyan
