const { AppError } = require('../utils/errors');

function validateNoteId(req, res, next) {
  const id = Number.parseInt(req.params.id, 10);

  if (Number.isNaN(id) || id <= 0) {
    return next(new AppError(400, 'معرف الملاحظة يجب أن يكون رقماً صحيحاً موجباً'));
  }

  req.noteId = id;
  return next();
}

function parseDoneValue(value) {
  if (value === undefined) {
    return undefined;
  }

  if (value === true || value === false) {
    return value;
  }

  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  throw new AppError(400, 'قيمة done يجب أن تكون true أو false');
}

function validateDoneQuery(req, res, next) {
  try {
    req.doneFilter = parseDoneValue(req.query.done);
    return next();
  } catch (error) {
    return next(error);
  }
}

function normalizeTextField(fieldName, value) {
  if (typeof value !== 'string') {
    throw new AppError(400, `${fieldName} يجب أن يكون نصاً`);
  }

  const normalized = value.trim();

  if (!normalized) {
    throw new AppError(400, `${fieldName} لا يمكن أن يكون فارغاً`);
  }

  return normalized;
}

function validateCreateNote(req, res, next) {
  try {
    const { title, content, done } = req.body || {};

    if (title === undefined || content === undefined) {
      throw new AppError(400, 'العنوان والمحتوى مطلوبان');
    }

    const payload = {
      title: normalizeTextField('العنوان', title),
      content: normalizeTextField('المحتوى', content),
      done: done === undefined ? false : parseDoneValue(done),
    };

    req.validatedBody = payload;
    return next();
  } catch (error) {
    return next(error);
  }
}

function validateUpdateNote(req, res, next) {
  try {
    const { title, content, done } = req.body || {};

    if (title === undefined && content === undefined && done === undefined) {
      throw new AppError(400, 'لم يتم تقديم أي بيانات للتحديث');
    }

    const payload = {};

    if (title !== undefined) {
      payload.title = normalizeTextField('العنوان', title);
    }

    if (content !== undefined) {
      payload.content = normalizeTextField('المحتوى', content);
    }

    if (done !== undefined) {
      payload.done = parseDoneValue(done);
    }

    req.validatedBody = payload;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  validateNoteId,
  validateDoneQuery,
  validateCreateNote,
  validateUpdateNote,
};
