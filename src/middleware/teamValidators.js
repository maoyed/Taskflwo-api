const { AppError } = require('../utils/errors');

const NOTE_STATUS = new Set(['open', 'resolved']);
const MEMBER_ROLES = new Set(['owner', 'admin', 'member', 'viewer']);

function normalizeTextField(fieldName, value, { required = true } = {}) {
  if (value === undefined || value === null) {
    if (required) {
      throw new AppError(400, `${fieldName} مطلوب`);
    }
    return null;
  }

  if (typeof value !== 'string') {
    throw new AppError(400, `${fieldName} يجب أن يكون نصاً`);
  }

  const normalized = value.trim();

  if (!normalized && required) {
    throw new AppError(400, `${fieldName} لا يمكن أن يكون فارغاً`);
  }

  return normalized || null;
}

function parsePositiveInt(value, fieldName) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new AppError(400, `${fieldName} يجب أن يكون رقماً صحيحاً موجباً`);
  }

  return parsed;
}

function parseDoneValue(value) {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === 'boolean') {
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

function parseTags(tags) {
  if (tags === undefined) {
    return [];
  }

  if (!Array.isArray(tags)) {
    throw new AppError(400, 'الوسوم tags يجب أن تكون مصفوفة نصوص');
  }

  const uniqueTags = new Set();

  for (const tag of tags) {
    if (typeof tag !== 'string') {
      throw new AppError(400, 'كل وسم داخل tags يجب أن يكون نصاً');
    }

    const normalizedTag = tag.trim().toLowerCase();
    if (!normalizedTag) {
      continue;
    }

    if (normalizedTag.length > 50) {
      throw new AppError(400, 'كل وسم يجب ألا يتجاوز 50 حرفاً');
    }

    uniqueTags.add(normalizedTag);
  }

  return [...uniqueTags];
}

function validateActor(req, res, next) {
  try {
    const email = normalizeTextField('X-User-Email', req.header('x-user-email'));
    const name = normalizeTextField('X-User-Name', req.header('x-user-name') || 'Team User');

    req.actor = {
      email: email.toLowerCase(),
      name,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

function validateWorkspaceId(req, res, next) {
  try {
    req.workspaceId = parsePositiveInt(req.params.workspaceId, 'معرف مساحة العمل');
    return next();
  } catch (error) {
    return next(error);
  }
}

function validateProjectId(req, res, next) {
  try {
    req.projectId = parsePositiveInt(req.params.projectId, 'معرف المشروع');
    return next();
  } catch (error) {
    return next(error);
  }
}

function validateNoteId(req, res, next) {
  try {
    req.workspaceNoteId = parsePositiveInt(req.params.noteId, 'معرف الملاحظة');
    return next();
  } catch (error) {
    return next(error);
  }
}

function validateCreateWorkspace(req, res, next) {
  try {
    const payload = {
      name: normalizeTextField('اسم مساحة العمل', req.body?.name),
      slug: normalizeTextField('slug', req.body?.slug)
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-'),
      description: normalizeTextField('وصف مساحة العمل', req.body?.description, {
        required: false,
      }),
    };

    if (!payload.slug) {
      throw new AppError(400, 'slug مطلوب');
    }

    req.validatedBody = payload;
    return next();
  } catch (error) {
    return next(error);
  }
}

function validateAddMember(req, res, next) {
  try {
    const role = normalizeTextField('الدور', req.body?.role).toLowerCase();
    if (!MEMBER_ROLES.has(role)) {
      throw new AppError(400, 'الدور غير مدعوم');
    }

    req.validatedBody = {
      name: normalizeTextField('اسم العضو', req.body?.name),
      email: normalizeTextField('بريد العضو', req.body?.email).toLowerCase(),
      role,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

function validateCreateProject(req, res, next) {
  try {
    req.validatedBody = {
      name: normalizeTextField('اسم المشروع', req.body?.name),
      description: normalizeTextField('وصف المشروع', req.body?.description, {
        required: false,
      }),
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

function validateCreateNote(req, res, next) {
  try {
    const status = normalizeTextField('الحالة', req.body?.status || 'open').toLowerCase();
    if (!NOTE_STATUS.has(status)) {
      throw new AppError(400, 'حالة الملاحظة غير مدعومة');
    }

    const githubRefType = normalizeTextField('نوع مرجع GitHub', req.body?.githubRefType, {
      required: false,
    });

    const githubRefValue = normalizeTextField('قيمة مرجع GitHub', req.body?.githubRefValue, {
      required: false,
    });

    req.validatedBody = {
      projectId:
        req.body?.projectId === null || req.body?.projectId === undefined
          ? null
          : parsePositiveInt(req.body?.projectId, 'معرف المشروع'),
      title: normalizeTextField('عنوان الملاحظة', req.body?.title),
      content: normalizeTextField('محتوى الملاحظة', req.body?.content),
      markdownContent: normalizeTextField('المحتوى بنمط Markdown', req.body?.markdownContent, {
        required: false,
      }),
      done: req.body?.done === undefined ? false : parseDoneValue(req.body?.done),
      status,
      templateType: normalizeTextField('نوع القالب', req.body?.templateType, { required: false }),
      isSnippet: Boolean(req.body?.isSnippet),
      githubRefType,
      githubRefValue,
      tags: parseTags(req.body?.tags),
    };

    if ((githubRefType && !githubRefValue) || (!githubRefType && githubRefValue)) {
      throw new AppError(400, 'مرجع GitHub يتطلب النوع والقيمة معاً');
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

function validateUpdateNote(req, res, next) {
  try {
    const body = req.body || {};

    if (Object.keys(body).length === 0) {
      throw new AppError(400, 'بيانات التحديث مطلوبة');
    }

    const payload = {};

    if (body.title !== undefined) {
      payload.title = normalizeTextField('عنوان الملاحظة', body.title);
    }

    if (body.content !== undefined) {
      payload.content = normalizeTextField('محتوى الملاحظة', body.content);
    }

    if (body.markdownContent !== undefined) {
      payload.markdownContent = normalizeTextField('المحتوى بنمط Markdown', body.markdownContent, {
        required: false,
      });
    }

    if (body.done !== undefined) {
      payload.done = parseDoneValue(body.done);
    }

    if (body.status !== undefined) {
      const status = normalizeTextField('الحالة', body.status).toLowerCase();
      if (!NOTE_STATUS.has(status)) {
        throw new AppError(400, 'حالة الملاحظة غير مدعومة');
      }
      payload.status = status;
    }

    if (body.templateType !== undefined) {
      payload.templateType = normalizeTextField('نوع القالب', body.templateType, { required: false });
    }

    if (body.isSnippet !== undefined) {
      payload.isSnippet = Boolean(body.isSnippet);
    }

    if (body.githubRefType !== undefined) {
      payload.githubRefType = normalizeTextField('نوع مرجع GitHub', body.githubRefType, {
        required: false,
      });
    }

    if (body.githubRefValue !== undefined) {
      payload.githubRefValue = normalizeTextField('قيمة مرجع GitHub', body.githubRefValue, {
        required: false,
      });
    }

    if (body.projectId !== undefined) {
      payload.projectId = body.projectId === null ? null : parsePositiveInt(body.projectId, 'معرف المشروع');
    }

    if (body.tags !== undefined) {
      payload.tags = parseTags(body.tags);
    }

    if ((payload.githubRefType && !payload.githubRefValue) || (!payload.githubRefType && payload.githubRefValue)) {
      throw new AppError(400, 'مرجع GitHub يتطلب النوع والقيمة معاً');
    }

    req.validatedBody = payload;
    return next();
  } catch (error) {
    return next(error);
  }
}

function validateListNotesQuery(req, res, next) {
  try {
    const doneValue = req.query.done;
    const rawQuery = req.query.q;
    const rawTag = req.query.tag;
    const rawStatus = req.query.status;

    const queryValue =
      rawQuery === undefined ? undefined : normalizeTextField('q', rawQuery, { required: false });
    const tagValue =
      rawTag === undefined ? undefined : normalizeTextField('tag', rawTag, { required: false });
    const statusValue =
      rawStatus === undefined
        ? undefined
        : normalizeTextField('status', rawStatus, { required: false });

    req.noteFilters = {
      query: queryValue || undefined,
      tag: tagValue || undefined,
      status: statusValue || undefined,
      done: parseDoneValue(doneValue),
      projectId:
        req.query.projectId === undefined
          ? undefined
          : parsePositiveInt(req.query.projectId, 'معرف المشروع'),
    };

    if (req.noteFilters.status && !NOTE_STATUS.has(req.noteFilters.status)) {
      throw new AppError(400, 'قيمة status غير مدعومة');
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

function validateCreateComment(req, res, next) {
  try {
    req.validatedBody = {
      content: normalizeTextField('محتوى التعليق', req.body?.content),
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

function validateCreateApiKey(req, res, next) {
  try {
    req.validatedBody = {
      name: normalizeTextField('اسم مفتاح API', req.body?.name),
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

function validateAuditLogLimit(req, res, next) {
  try {
    const value = req.query.limit;
    if (value === undefined) {
      req.auditLogLimit = 50;
      return next();
    }

    const parsed = parsePositiveInt(value, 'limit');
    req.auditLogLimit = Math.min(parsed, 200);
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  validateActor,
  validateWorkspaceId,
  validateProjectId,
  validateNoteId,
  validateCreateWorkspace,
  validateAddMember,
  validateCreateProject,
  validateCreateNote,
  validateUpdateNote,
  validateListNotesQuery,
  validateCreateComment,
  validateCreateApiKey,
  validateAuditLogLimit,
};
