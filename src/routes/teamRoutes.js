const express = require('express');
const { asyncHandler } = require('../middleware/asyncHandler');
const {
  validateActor,
  validateWorkspaceId,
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
} = require('../middleware/teamValidators');

function createTeamRouter(teamController) {
  const router = express.Router();

  router.use(validateActor);

  router.post('/workspaces', validateCreateWorkspace, asyncHandler(teamController.createWorkspace));
  router.get('/workspaces', asyncHandler(teamController.listWorkspaces));
  router.get('/workspaces/:workspaceId', validateWorkspaceId, asyncHandler(teamController.getWorkspace));

  router.post(
    '/workspaces/:workspaceId/members',
    validateWorkspaceId,
    validateAddMember,
    asyncHandler(teamController.addMember)
  );
  router.get('/workspaces/:workspaceId/members', validateWorkspaceId, asyncHandler(teamController.listMembers));

  router.post(
    '/workspaces/:workspaceId/projects',
    validateWorkspaceId,
    validateCreateProject,
    asyncHandler(teamController.createProject)
  );
  router.get('/workspaces/:workspaceId/projects', validateWorkspaceId, asyncHandler(teamController.listProjects));

  router.post(
    '/workspaces/:workspaceId/notes',
    validateWorkspaceId,
    validateCreateNote,
    asyncHandler(teamController.createNote)
  );
  router.get(
    '/workspaces/:workspaceId/notes',
    validateWorkspaceId,
    validateListNotesQuery,
    asyncHandler(teamController.listNotes)
  );
  router.patch(
    '/workspaces/:workspaceId/notes/:noteId',
    validateWorkspaceId,
    validateNoteId,
    validateUpdateNote,
    asyncHandler(teamController.updateNote)
  );

  router.post(
    '/workspaces/:workspaceId/notes/:noteId/comments',
    validateWorkspaceId,
    validateNoteId,
    validateCreateComment,
    asyncHandler(teamController.addComment)
  );
  router.get(
    '/workspaces/:workspaceId/notes/:noteId/comments',
    validateWorkspaceId,
    validateNoteId,
    asyncHandler(teamController.listComments)
  );
  router.get(
    '/workspaces/:workspaceId/notes/:noteId/versions',
    validateWorkspaceId,
    validateNoteId,
    asyncHandler(teamController.listVersions)
  );

  router.post(
    '/workspaces/:workspaceId/api-keys',
    validateWorkspaceId,
    validateCreateApiKey,
    asyncHandler(teamController.createApiKey)
  );

  router.get(
    '/workspaces/:workspaceId/audit-logs',
    validateWorkspaceId,
    validateAuditLogLimit,
    asyncHandler(teamController.listAuditLogs)
  );
  router.get('/workspaces/:workspaceId/export', validateWorkspaceId, asyncHandler(teamController.exportWorkspace));

  return router;
}

module.exports = {
  createTeamRouter,
};
