const crypto = require('crypto');
const { AppError } = require('../utils/errors');

const ROLE_RANK = {
  viewer: 1,
  member: 2,
  admin: 3,
  owner: 4,
};

function createTeamService(repository) {
  async function initializeDatabase() {
    await repository.initializeDatabase();
  }

  function validateRole(role) {
    if (!ROLE_RANK[role]) {
      throw new AppError(400, 'الدور غير صالح');
    }
  }

  async function ensureActor(actor) {
    return repository.ensureUser(actor);
  }

  async function ensureWorkspaceMember(workspaceId, userId, minimumRole = 'viewer') {
    const membership = await repository.getMembership(workspaceId, userId);

    if (!membership) {
      throw new AppError(403, 'ليس لديك صلاحية الوصول إلى مساحة العمل هذه');
    }

    if (ROLE_RANK[membership.role] < ROLE_RANK[minimumRole]) {
      throw new AppError(403, 'صلاحياتك لا تسمح بهذا الإجراء');
    }

    return membership;
  }

  async function createWorkspace(actor, payload) {
    const user = await ensureActor(actor);

    const workspace = await repository.createWorkspace({
      name: payload.name,
      slug: payload.slug,
      description: payload.description,
      creatorUserId: user.id,
    });

    await repository.createAuditLog({
      workspaceId: workspace.id,
      actorId: user.id,
      action: 'workspace.created',
      entityType: 'workspace',
      entityId: String(workspace.id),
      metadata: { name: workspace.name, slug: workspace.slug },
    });

    return {
      ...workspace,
      actorRole: 'owner',
    };
  }

  async function listWorkspaces(actor) {
    const user = await ensureActor(actor);
    return repository.listWorkspacesByUser(user.id);
  }

  async function getWorkspace(actor, workspaceId) {
    const user = await ensureActor(actor);
    const membership = await ensureWorkspaceMember(workspaceId, user.id, 'viewer');

    return {
      id: membership.id,
      name: membership.name,
      slug: membership.slug,
      description: membership.description,
      created_by: membership.created_by,
      created_at: membership.created_at,
      updated_at: membership.updated_at,
      role: membership.role,
    };
  }

  async function addMember(actor, workspaceId, payload) {
    validateRole(payload.role);

    const currentUser = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, currentUser.id, 'admin');

    const user = await ensureActor({
      name: payload.name,
      email: payload.email,
    });

    const member = await repository.upsertMember({
      workspaceId,
      userId: user.id,
      role: payload.role,
    });

    await repository.createAuditLog({
      workspaceId,
      actorId: currentUser.id,
      action: 'workspace.member.upserted',
      entityType: 'member',
      entityId: `${workspaceId}:${user.id}`,
      metadata: {
        userEmail: payload.email,
        role: payload.role,
      },
    });

    return {
      ...member,
      user,
    };
  }

  async function listMembers(actor, workspaceId) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'viewer');
    return repository.listMembers(workspaceId);
  }

  async function createProject(actor, workspaceId, payload) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'member');

    const project = await repository.createProject({
      workspaceId,
      name: payload.name,
      description: payload.description,
      createdBy: user.id,
    });

    await repository.createAuditLog({
      workspaceId,
      actorId: user.id,
      action: 'project.created',
      entityType: 'project',
      entityId: String(project.id),
      metadata: { name: project.name },
    });

    return project;
  }

  async function listProjects(actor, workspaceId) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'viewer');
    return repository.listProjects(workspaceId);
  }

  async function createNote(actor, workspaceId, payload) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'member');

    if (payload.projectId !== null && payload.projectId !== undefined) {
      const project = await repository.getProjectById(payload.projectId);
      if (!project || project.workspace_id !== workspaceId) {
        throw new AppError(400, 'المشروع المحدد غير صالح لهذه المساحة');
      }
    }

    const note = await repository.createNote({
      workspaceId,
      projectId: payload.projectId,
      title: payload.title,
      content: payload.content,
      markdownContent: payload.markdownContent,
      done: payload.done,
      status: payload.status,
      templateType: payload.templateType,
      isSnippet: payload.isSnippet,
      githubRefType: payload.githubRefType,
      githubRefValue: payload.githubRefValue,
      authorId: user.id,
    });

    await repository.replaceNoteTags(note.id, payload.tags);

    await repository.createAuditLog({
      workspaceId,
      actorId: user.id,
      action: 'note.created',
      entityType: 'note',
      entityId: String(note.id),
      metadata: {
        title: note.title,
        tags: payload.tags,
      },
    });

    return {
      ...note,
      tags: payload.tags,
    };
  }

  async function listNotes(actor, workspaceId, filters) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'viewer');

    const notes = await repository.listNotes(workspaceId, filters);
    const notesWithTags = [];

    for (const note of notes) {
      const tags = await repository.listNoteTags(note.id);
      notesWithTags.push({
        ...note,
        tags,
      });
    }

    return notesWithTags;
  }

  async function updateNote(actor, workspaceId, noteId, updates) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'member');

    const existingNote = await repository.getNoteById(noteId);
    if (!existingNote || existingNote.workspace_id !== workspaceId) {
      throw new AppError(404, 'الملاحظة غير موجودة');
    }

    await repository.saveNoteVersion({
      noteId,
      note: existingNote,
      editedBy: user.id,
    });

    const updatedNote = await repository.updateNote(noteId, updates);

    if (!updatedNote) {
      throw new AppError(500, 'فشل تحديث الملاحظة');
    }

    if (updates.tags !== undefined) {
      await repository.replaceNoteTags(noteId, updates.tags);
    }

    const tags = await repository.listNoteTags(noteId);

    await repository.createAuditLog({
      workspaceId,
      actorId: user.id,
      action: 'note.updated',
      entityType: 'note',
      entityId: String(noteId),
      metadata: {
        fields: Object.keys(updates),
      },
    });

    return {
      ...updatedNote,
      tags,
    };
  }

  async function addComment(actor, workspaceId, noteId, payload) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'member');

    const note = await repository.getNoteById(noteId);
    if (!note || note.workspace_id !== workspaceId) {
      throw new AppError(404, 'الملاحظة غير موجودة');
    }

    const comment = await repository.createComment({
      noteId,
      authorId: user.id,
      content: payload.content,
    });

    const mentions = (payload.content.match(/@[a-zA-Z0-9._-]+/g) || []).map((mention) => mention.slice(1));

    await repository.createAuditLog({
      workspaceId,
      actorId: user.id,
      action: 'note.comment.created',
      entityType: 'comment',
      entityId: String(comment.id),
      metadata: {
        noteId,
        mentions,
      },
    });

    return {
      ...comment,
      mentions,
    };
  }

  async function listComments(actor, workspaceId, noteId) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'viewer');

    const note = await repository.getNoteById(noteId);
    if (!note || note.workspace_id !== workspaceId) {
      throw new AppError(404, 'الملاحظة غير موجودة');
    }

    return repository.listComments(noteId);
  }

  async function listVersions(actor, workspaceId, noteId) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'viewer');

    const note = await repository.getNoteById(noteId);
    if (!note || note.workspace_id !== workspaceId) {
      throw new AppError(404, 'الملاحظة غير موجودة');
    }

    return repository.listVersions(noteId);
  }

  async function createApiKey(actor, workspaceId, payload) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'admin');

    const rawKey = `tn_${crypto.randomBytes(24).toString('hex')}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    const apiKey = await repository.createApiKey({
      workspaceId,
      name: payload.name,
      keyHash,
      keyPrefix: rawKey.slice(0, 10),
      createdBy: user.id,
    });

    await repository.createAuditLog({
      workspaceId,
      actorId: user.id,
      action: 'workspace.api_key.created',
      entityType: 'api_key',
      entityId: String(apiKey.id),
      metadata: { name: payload.name },
    });

    return {
      ...apiKey,
      rawKey,
    };
  }

  async function listAuditLogs(actor, workspaceId, limit) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'admin');

    return repository.listAuditLogs(workspaceId, limit);
  }

  async function exportWorkspace(actor, workspaceId) {
    const user = await ensureActor(actor);
    await ensureWorkspaceMember(workspaceId, user.id, 'admin');

    return repository.exportWorkspaceData(workspaceId);
  }

  return {
    initializeDatabase,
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
  createTeamService,
};
