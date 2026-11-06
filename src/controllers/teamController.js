const { sendSuccess } = require('../utils/responses');

function createTeamController(teamService) {
  async function createWorkspace(req, res) {
    const workspace = await teamService.createWorkspace(req.actor, req.validatedBody);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'تم إنشاء مساحة العمل بنجاح',
      data: workspace,
    });
  }

  async function listWorkspaces(req, res) {
    const workspaces = await teamService.listWorkspaces(req.actor);

    return sendSuccess(res, {
      data: workspaces,
      meta: {
        count: workspaces.length,
      },
    });
  }

  async function getWorkspace(req, res) {
    const workspace = await teamService.getWorkspace(req.actor, req.workspaceId);

    return sendSuccess(res, {
      data: workspace,
    });
  }

  async function addMember(req, res) {
    const member = await teamService.addMember(req.actor, req.workspaceId, req.validatedBody);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'تمت إضافة العضو/تحديث دوره بنجاح',
      data: member,
    });
  }

  async function listMembers(req, res) {
    const members = await teamService.listMembers(req.actor, req.workspaceId);

    return sendSuccess(res, {
      data: members,
      meta: {
        count: members.length,
      },
    });
  }

  async function createProject(req, res) {
    const project = await teamService.createProject(req.actor, req.workspaceId, req.validatedBody);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'تم إنشاء المشروع بنجاح',
      data: project,
    });
  }

  async function listProjects(req, res) {
    const projects = await teamService.listProjects(req.actor, req.workspaceId);

    return sendSuccess(res, {
      data: projects,
      meta: {
        count: projects.length,
      },
    });
  }

  async function createNote(req, res) {
    const note = await teamService.createNote(req.actor, req.workspaceId, req.validatedBody);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'تم إنشاء الملاحظة التعاونية بنجاح',
      data: note,
    });
  }

  async function listNotes(req, res) {
    const notes = await teamService.listNotes(req.actor, req.workspaceId, req.noteFilters);

    return sendSuccess(res, {
      data: notes,
      meta: {
        count: notes.length,
      },
    });
  }

  async function updateNote(req, res) {
    const note = await teamService.updateNote(
      req.actor,
      req.workspaceId,
      req.workspaceNoteId,
      req.validatedBody
    );

    return sendSuccess(res, {
      message: 'تم تحديث الملاحظة بنجاح',
      data: note,
    });
  }

  async function addComment(req, res) {
    const comment = await teamService.addComment(
      req.actor,
      req.workspaceId,
      req.workspaceNoteId,
      req.validatedBody
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'تمت إضافة التعليق بنجاح',
      data: comment,
    });
  }

  async function listComments(req, res) {
    const comments = await teamService.listComments(req.actor, req.workspaceId, req.workspaceNoteId);

    return sendSuccess(res, {
      data: comments,
      meta: {
        count: comments.length,
      },
    });
  }

  async function listVersions(req, res) {
    const versions = await teamService.listVersions(req.actor, req.workspaceId, req.workspaceNoteId);

    return sendSuccess(res, {
      data: versions,
      meta: {
        count: versions.length,
      },
    });
  }

  async function createApiKey(req, res) {
    const apiKey = await teamService.createApiKey(req.actor, req.workspaceId, req.validatedBody);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'تم إنشاء مفتاح API بنجاح. يرجى نسخه الآن لأنه لن يظهر مرة أخرى',
      data: apiKey,
    });
  }

  async function listAuditLogs(req, res) {
    const logs = await teamService.listAuditLogs(req.actor, req.workspaceId, req.auditLogLimit);

    return sendSuccess(res, {
      data: logs,
      meta: {
        count: logs.length,
      },
    });
  }

  async function exportWorkspace(req, res) {
    const exportData = await teamService.exportWorkspace(req.actor, req.workspaceId);

    return sendSuccess(res, {
      data: exportData,
    });
  }

  return {
    createWorkspace,
    listWorkspaces,
    getWorkspace,
    addMember,
    listMembers,
    createProject,
    listProjects,
    createNote,
    listNotes,
    updateNote,
    addComment,
    listComments,
    listVersions,
    createApiKey,
    listAuditLogs,
    exportWorkspace,
  };
}

module.exports = {
  createTeamController,
};
