const crypto = require('crypto');
const { AppError } = require('../src/utils/errors');

function createInMemoryNotesService() {
  const notes = [];
  let nextId = 1;

  return {
    async listNotes(doneFilter) {
      if (doneFilter === undefined) {
        return [...notes];
      }

      return notes.filter((note) => note.done === doneFilter);
    },

    async getNoteById(id) {
      const note = notes.find((item) => item.id === id);
      if (!note) {
        throw new AppError(404, 'الملاحظة غير موجودة');
      }

      return note;
    },

    async createNote(input) {
      const note = {
        id: nextId++,
        title: input.title,
        content: input.content,
        done: input.done,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      notes.push(note);
      return note;
    },

    async updateNote(id, updates) {
      const index = notes.findIndex((item) => item.id === id);

      if (index === -1) {
        throw new AppError(404, 'الملاحظة غير موجودة');
      }

      notes[index] = {
        ...notes[index],
        ...updates,
        updated_at: new Date().toISOString(),
      };

      return notes[index];
    },

    async deleteNote(id) {
      const index = notes.findIndex((item) => item.id === id);

      if (index === -1) {
        throw new AppError(404, 'الملاحظة غير موجودة');
      }

      const [removed] = notes.splice(index, 1);
      return removed;
    },

    async checkDatabaseHealth() {
      return true;
    },

    async initializeDatabase() {
      return true;
    },
  };
}

function createInMemoryTeamService() {
  const usersByEmail = new Map();
  const workspaces = [];
  const members = [];
  const projects = [];
  const notes = [];
  const comments = [];
  const versions = [];
  const apiKeys = [];
  const auditLogs = [];

  let workspaceId = 1;
  let projectId = 1;
  let noteId = 1;
  let commentId = 1;
  let apiKeyId = 1;

  const roleRank = { viewer: 1, member: 2, admin: 3, owner: 4 };

  function ensureUser(actor) {
    const existing = usersByEmail.get(actor.email);
    if (existing) {
      existing.name = actor.name;
      return existing;
    }

    const user = {
      id: usersByEmail.size + 1,
      name: actor.name,
      email: actor.email,
    };

    usersByEmail.set(actor.email, user);
    return user;
  }

  function getMembershipOrThrow(workspaceIdValue, userId, minimumRole) {
    const membership = members.find(
      (member) => member.workspace_id === workspaceIdValue && member.user_id === userId
    );

    if (!membership || roleRank[membership.role] < roleRank[minimumRole]) {
      throw new AppError(403, 'صلاحياتك لا تسمح بهذا الإجراء');
    }

    return membership;
  }

  function workspaceById(workspaceIdValue) {
    return workspaces.find((workspace) => workspace.id === workspaceIdValue);
  }

  function noteById(noteIdValue) {
    return notes.find((note) => note.id === noteIdValue);
  }

  return {
    async initializeDatabase() {
      return true;
    },

    async createWorkspace(actor, payload) {
      const user = ensureUser(actor);
      const workspace = {
        id: workspaceId++,
        name: payload.name,
        slug: payload.slug,
        description: payload.description,
        created_by: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      workspaces.push(workspace);
      members.push({ workspace_id: workspace.id, user_id: user.id, role: 'owner' });

      return {
        ...workspace,
        actorRole: 'owner',
      };
    },

    async listWorkspaces(actor) {
      const user = ensureUser(actor);

      return workspaces
        .filter((workspace) =>
          members.some((member) => member.workspace_id === workspace.id && member.user_id === user.id)
        )
        .map((workspace) => {
          const membership = members.find(
            (member) => member.workspace_id === workspace.id && member.user_id === user.id
          );

          return {
            ...workspace,
            role: membership.role,
          };
        });
    },

    async getWorkspace(actor, workspaceIdValue) {
      const user = ensureUser(actor);
      const membership = getMembershipOrThrow(workspaceIdValue, user.id, 'viewer');
      const workspace = workspaceById(workspaceIdValue);

      if (!workspace) {
        throw new AppError(404, 'مساحة العمل غير موجودة');
      }

      return {
        ...workspace,
        role: membership.role,
      };
    },

    async addMember(actor, workspaceIdValue, payload) {
      const currentUser = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, currentUser.id, 'admin');

      const addedUser = ensureUser({
        name: payload.name,
        email: payload.email,
      });

      const existingMembership = members.find(
        (member) => member.workspace_id === workspaceIdValue && member.user_id === addedUser.id
      );

      if (existingMembership) {
        existingMembership.role = payload.role;
      } else {
        members.push({ workspace_id: workspaceIdValue, user_id: addedUser.id, role: payload.role });
      }

      return {
        workspace_id: workspaceIdValue,
        user_id: addedUser.id,
        role: payload.role,
        user: addedUser,
      };
    },

    async listMembers(actor, workspaceIdValue) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'viewer');

      return members
        .filter((member) => member.workspace_id === workspaceIdValue)
        .map((member) => {
          const memberUser = [...usersByEmail.values()].find((item) => item.id === member.user_id);
          return {
            id: memberUser.id,
            name: memberUser.name,
            email: memberUser.email,
            role: member.role,
          };
        });
    },

    async createProject(actor, workspaceIdValue, payload) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'member');

      const project = {
        id: projectId++,
        workspace_id: workspaceIdValue,
        name: payload.name,
        description: payload.description,
        status: 'active',
        created_by: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      projects.push(project);
      return project;
    },

    async listProjects(actor, workspaceIdValue) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'viewer');

      return projects.filter((project) => project.workspace_id === workspaceIdValue);
    },

    async createNote(actor, workspaceIdValue, payload) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'member');

      const note = {
        id: noteId++,
        workspace_id: workspaceIdValue,
        project_id: payload.projectId,
        title: payload.title,
        content: payload.content,
        markdown_content: payload.markdownContent,
        done: payload.done,
        status: payload.status,
        template_type: payload.templateType,
        is_snippet: payload.isSnippet,
        github_ref_type: payload.githubRefType,
        github_ref_value: payload.githubRefValue,
        author_id: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        tags: [...payload.tags],
      };

      notes.push(note);
      return note;
    },

    async listNotes(actor, workspaceIdValue, filters) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'viewer');

      return notes.filter((note) => {
        if (note.workspace_id !== workspaceIdValue) return false;
        if (filters.projectId !== undefined && note.project_id !== filters.projectId) return false;
        if (filters.status !== undefined && note.status !== filters.status) return false;
        if (filters.done !== undefined && note.done !== filters.done) return false;
        if (filters.tag !== undefined && !note.tags.includes(filters.tag)) return false;
        if (
          filters.query !== undefined &&
          !note.title.toLowerCase().includes(filters.query.toLowerCase()) &&
          !note.content.toLowerCase().includes(filters.query.toLowerCase())
        ) {
          return false;
        }

        return true;
      });
    },

    async updateNote(actor, workspaceIdValue, noteIdValue, updates) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'member');

      const note = noteById(noteIdValue);
      if (!note || note.workspace_id !== workspaceIdValue) {
        throw new AppError(404, 'الملاحظة غير موجودة');
      }

      versions.push({
        id: versions.length + 1,
        note_id: note.id,
        title: note.title,
        content: note.content,
        markdown_content: note.markdown_content,
        done: note.done,
        status: note.status,
        template_type: note.template_type,
        edited_by: user.id,
        created_at: new Date().toISOString(),
      });

      Object.assign(note, {
        title: updates.title !== undefined ? updates.title : note.title,
        content: updates.content !== undefined ? updates.content : note.content,
        markdown_content:
          updates.markdownContent !== undefined ? updates.markdownContent : note.markdown_content,
        done: updates.done !== undefined ? updates.done : note.done,
        status: updates.status !== undefined ? updates.status : note.status,
        template_type: updates.templateType !== undefined ? updates.templateType : note.template_type,
        is_snippet: updates.isSnippet !== undefined ? updates.isSnippet : note.is_snippet,
        github_ref_type:
          updates.githubRefType !== undefined ? updates.githubRefType : note.github_ref_type,
        github_ref_value:
          updates.githubRefValue !== undefined ? updates.githubRefValue : note.github_ref_value,
        project_id: updates.projectId !== undefined ? updates.projectId : note.project_id,
        tags: updates.tags !== undefined ? [...updates.tags] : note.tags,
        updated_at: new Date().toISOString(),
      });

      return note;
    },

    async addComment(actor, workspaceIdValue, noteIdValue, payload) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'member');

      const note = noteById(noteIdValue);
      if (!note || note.workspace_id !== workspaceIdValue) {
        throw new AppError(404, 'الملاحظة غير موجودة');
      }

      const comment = {
        id: commentId++,
        note_id: noteIdValue,
        author_id: user.id,
        content: payload.content,
        created_at: new Date().toISOString(),
        mentions: (payload.content.match(/@[a-zA-Z0-9._-]+/g) || []).map((mention) => mention.slice(1)),
      };

      comments.push(comment);
      return comment;
    },

    async listComments(actor, workspaceIdValue, noteIdValue) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'viewer');

      const note = noteById(noteIdValue);
      if (!note || note.workspace_id !== workspaceIdValue) {
        throw new AppError(404, 'الملاحظة غير موجودة');
      }

      return comments.filter((comment) => comment.note_id === noteIdValue);
    },

    async listVersions(actor, workspaceIdValue, noteIdValue) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'viewer');

      const note = noteById(noteIdValue);
      if (!note || note.workspace_id !== workspaceIdValue) {
        throw new AppError(404, 'الملاحظة غير موجودة');
      }

      return versions.filter((version) => version.note_id === noteIdValue);
    },

    async createApiKey(actor, workspaceIdValue, payload) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'admin');

      const rawKey = `tn_${crypto.randomBytes(12).toString('hex')}`;
      const apiKey = {
        id: apiKeyId++,
        workspace_id: workspaceIdValue,
        name: payload.name,
        key_prefix: rawKey.slice(0, 10),
        created_by: user.id,
        created_at: new Date().toISOString(),
        rawKey,
      };

      apiKeys.push(apiKey);
      return apiKey;
    },

    async listAuditLogs(actor, workspaceIdValue, limit) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'admin');

      return auditLogs.filter((log) => log.workspace_id === workspaceIdValue).slice(0, limit);
    },

    async exportWorkspace(actor, workspaceIdValue) {
      const user = ensureUser(actor);
      getMembershipOrThrow(workspaceIdValue, user.id, 'admin');

      const workspace = workspaceById(workspaceIdValue);
      if (!workspace) {
        throw new AppError(404, 'مساحة العمل غير موجودة');
      }

      return {
        workspace,
        members: await this.listMembers(actor, workspaceIdValue),
        projects: projects.filter((project) => project.workspace_id === workspaceIdValue),
        notes: notes.filter((note) => note.workspace_id === workspaceIdValue),
      };
    },
  };
}

module.exports = {
  createInMemoryNotesService,
  createInMemoryTeamService,
};
