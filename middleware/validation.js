/**
 * ✅ Middleware للتحقق من صحة البيانات
 */

/**
 * التحقق من صحة البريد الإلكتروني
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * التحقق من قوة كلمة المرور
 * على الأقل 8 أحرف، حرف كبير، حرف صغير، رقم
 */
function isStrongPassword(password) {
  if (password.length < 8) return false;
  
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  
  return hasUpperCase && hasLowerCase && hasNumber;
}

/**
 * Middleware: التحقق من بيانات التسجيل
 */
function validateRegistration(req, res, next) {
  const { email, password, name } = req.body;
  
  const errors = [];
  
  if (!name || name.trim().length < 2) {
    errors.push('الاسم يجب أن يكون على الأقل حرفين');
  }
  
  if (!email || !isValidEmail(email)) {
    errors.push('البريد الإلكتروني غير صالح');
  }
  
  if (!password || !isStrongPassword(password)) {
    errors.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وصغير ورقم');
  }
  
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors
    });
  }
  
  next();
}

/**
 * Middleware: التحقق من بيانات تسجيل الدخول
 */
function validateLogin(req, res, next) {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'البريد الإلكتروني وكلمة المرور مطلوبان'
    });
  }
  
  next();
}

/**
 * Middleware: تنظيف النصوص من HTML/Script
 */
function sanitizeInputs(req, res, next) {
  const sanitize = (str) => {
    if (typeof str !== 'string') return str;
    return str
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]+>/g, '')
      .trim();
  };
  
  // تنظيف body
  if (req.body) {
    for (let key in req.body) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitize(req.body[key]);
      }
    }
  }
  
  next();
}

module.exports = {
  validateRegistration,
  validateLogin,
  sanitizeInputs,
  isValidEmail,
  isStrongPassword
};
