/**
 * 🔐 Middleware للمصادقة والتحقق من الصلاحيات
 */

const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false
});

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';

/**
 * توليد JWT Token
 */
function generateToken(member) {
  return jwt.sign(
    {
      id: member.id,
      workspace_id: member.workspace_id,
      email: member.email,
      role: member.role
    },
    JWT_SECRET,
    { expiresIn: '7d' } // صالح لمدة 7 أيام
  );
}

/**
 * Middleware: التحقق من وجود Token صالح
 */
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'يجب تسجيل الدخول أولاً'
      });
    }

    // التحقق من صحة الـ Token
    const decoded = jwt.verify(token, JWT_SECRET);

    // التحقق من أن الـ Token موجود في قاعدة البيانات
    const sessionCheck = await pool.query(
      'SELECT * FROM sessions WHERE token = $1 AND expires_at > NOW()',
      [token]
    );

    if (sessionCheck.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'الجلسة منتهية، يرجى تسجيل الدخول مجدداً'
      });
    }

    // إضافة معلومات المستخدم للـ request
    req.user = decoded;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'انتهت صلاحية الجلسة'
      });
    }
    
    return res.status(403).json({
      success: false,
      error: 'Token غير صالح'
    });
  }
}

/**
 * Middleware: التحقق من أن المستخدم عضو في workspace محدد
 */
function requireWorkspace(req, res, next) {
  const { id } = req.params; // workspace_id من URL
  
  if (parseInt(id) !== req.user.workspace_id) {
    return res.status(403).json({
      success: false,
      error: 'ليس لديك صلاحية الوصول لهذه المساحة'
    });
  }
  
  next();
}

/**
 * Middleware: التحقق من دور المستخدم
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'ليس لديك الصلاحيات الكافية'
      });
    }
    next();
  };
}

/**
 * Middleware: اختياري - لا يفشل إذا لم يكن هناك token
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
    }
  } catch (error) {
    // تجاهل الأخطاء في الـ optional auth
  }
  
  next();
}

module.exports = {
  generateToken,
  authenticateToken,
  requireWorkspace,
  requireRole,
  optionalAuth,
  JWT_SECRET
};
