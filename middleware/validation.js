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
 * Middleware: التحقق من البريد الإلكتروني
 */
function validateEmail(req, res, next) {
  const { email, ownerEmail } = req.body;
  const emailToCheck = email || ownerEmail;
  
  if (emailToCheck && !isValidEmail(emailToCheck)) {
    return res.status(400).json({
      success: false,
      error: 'البريد الإلكتروني غير صالح'
    });
  }
  
  next();
}

/**
 * Middleware: التحقق من كلمة المرور
 */
function validatePassword(req, res, next) {
  const { password, ownerPassword } = req.body;
  const passwordToCheck = password || ownerPassword;
  
  if (passwordToCheck && !isStrongPassword(passwordToCheck)) {
    return res.status(400).json({
      success: false,
      error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وصغير ورقم'
    });
  }
  
  next();
}

/**
 * Middleware: تنظيف النصوص من HTML/Script
 */
function sanitizeInput(req, res, next) {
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

/**
 * Middleware: التحقق من اسم المساحة
 */
function validateWorkspaceName(req, res, next) {
  const { name } = req.body;
  
  if (!name || name.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: 'اسم المساحة يجب أن يكون على الأقل حرفين'
    });
  }
  
  if (name.length > 100) {
    return res.status(400).json({
      success: false,
      error: 'اسم المساحة طويل جداً (الحد الأقصى 100 حرف)'
    });
  }
  
  next();
}

/**
 * Middleware: التحقق من بيانات المهمة
 */
function validateTaskData(req, res, next) {
  const { title, description } = req.body;
  
  if (title && title.length > 500) {
    return res.status(400).json({
      success: false,
      error: 'عنوان المهمة طويل جداً (الحد الأقصى 500 حرف)'
    });
  }
  
  if (description && description.length > 5000) {
    return res.status(400).json({
      success: false,
      error: 'وصف المهمة طويل جداً (الحد الأقصى 5000 حرف)'
    });
  }
  
  next();
}

module.exports = {
  validateEmail,
  validatePassword,
  sanitizeInput,
  validateWorkspaceName,
  validateTaskData,
  isValidEmail,
  isStrongPassword
};
