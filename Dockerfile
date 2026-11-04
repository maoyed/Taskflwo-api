# استخدام صورة Node.js الرسمية كقاعدة
FROM node:18-alpine

# إضافة معلومات الصورة
LABEL maintainer="your-email@example.com"
LABEL description="Personal Notes API - نظام تدوين شخصي"

# إنشاء مجلد العمل داخل الحاوية
WORKDIR /app

# نسخ ملفات package.json و package-lock.json أولاً
# هذا يسمح بالاستفادة من آلية التخزين المؤقت (caching) في Docker
COPY package*.json ./

# تثبيت التبعيات فقط (production dependencies)
RUN npm ci --only=production && npm cache clean --force

# نسخ باقي ملفات التطبيق
COPY . .

# إنشاء مستخدم غير مميز (non-root) لتشغيل التطبيق
# هذا أكثر أماناً من التشغيل كـ root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

# التبديل إلى المستخدم غير المميز
USER nodejs

# كشف المنفذ الذي يستمع عليه التطبيق
EXPOSE 3000

# متغير البيئة للإنتاج
ENV NODE_ENV=production

# فحص صحة الحاوية
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# أمر بدء التشغيل
CMD ["node", "index.js"]
