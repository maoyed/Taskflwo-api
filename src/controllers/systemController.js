const { sendSuccess } = require('../utils/responses');

function createSystemController({ healthCheck, version }) {
  async function root(req, res) {
    return sendSuccess(res, {
      data: {
        message: '🎉 مرحباً بك في نظام التدوين الشخصي',
        version,
        endpoints: {
          'GET /notes': 'جلب جميع الملاحظات',
          'GET /notes/:id': 'جلب ملاحظة محددة',
          'POST /notes': 'إضافة ملاحظة جديدة',
          'PUT /notes/:id': 'تحديث ملاحظة',
          'DELETE /notes/:id': 'حذف ملاحظة',
          'GET /health': 'فحص صحة الخادم',
          'GET /ready': 'فحص جاهزية الخادم',
          'POST /team/workspaces': 'إنشاء مساحة عمل للفرق',
          'GET /team/workspaces': 'جلب مساحات عمل المستخدم',
          'POST /team/workspaces/:workspaceId/projects': 'إنشاء مشروع داخل مساحة عمل',
          'POST /team/workspaces/:workspaceId/notes': 'إنشاء ملاحظة تعاونية',
        },
      },
    });
  }

  async function health(req, res) {
    try {
      await healthCheck();
      return sendSuccess(res, {
        data: {
          status: 'healthy',
          database: 'connected',
          uptimeSeconds: Math.floor(process.uptime()),
          timestamp: new Date().toISOString(),
        },
      });
    } catch (_error) {
      return res.status(503).json({
        success: false,
        error: {
          message: 'الخادم غير صحي حالياً',
          details: {
            database: 'disconnected',
          },
        },
      });
    }
  }

  async function readiness(req, res) {
    try {
      await healthCheck();
      return sendSuccess(res, {
        data: {
          ready: true,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (_error) {
      return res.status(503).json({
        success: false,
        error: {
          message: 'الخادم غير جاهز حالياً',
          details: {
            ready: false,
          },
        },
      });
    }
  }

  return {
    root,
    health,
    readiness,
  };
}

module.exports = {
  createSystemController,
};
