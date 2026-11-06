function createTeamRepository(pool) {
  async function initializeDatabase() {
    const query = `
      CREATE TABLE IF NOT EXISTS team_users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_workspaces (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        created_by INTEGER NOT NULL REFERENCES team_users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_workspace_members (
        workspace_id INTEGER NOT NULL REFERENCES team_workspaces(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES team_users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (workspace_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS team_projects (
        id SERIAL PRIMARY KEY,
        workspace_id INTEGER NOT NULL REFERENCES team_workspaces(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
        created_by INTEGER NOT NULL REFERENCES team_users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_notes (
        id SERIAL PRIMARY KEY,
        workspace_id INTEGER NOT NULL REFERENCES team_workspaces(id) ON DELETE CASCADE,
        project_id INTEGER REFERENCES team_projects(id) ON DELETE SET NULL,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        markdown_content TEXT,
        done BOOLEAN DEFAULT false,
        status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
        template_type VARCHAR(50),
        is_snippet BOOLEAN DEFAULT false,
        github_ref_type VARCHAR(20),
        github_ref_value VARCHAR(255),
        author_id INTEGER NOT NULL REFERENCES team_users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_note_tags (
        note_id INTEGER NOT NULL REFERENCES team_notes(id) ON DELETE CASCADE,
        tag VARCHAR(50) NOT NULL,
        PRIMARY KEY (note_id, tag)
      );

      CREATE TABLE IF NOT EXISTS team_note_comments (
        id SERIAL PRIMARY KEY,
        note_id INTEGER NOT NULL REFERENCES team_notes(id) ON DELETE CASCADE,
        author_id INTEGER NOT NULL REFERENCES team_users(id),
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_note_versions (
        id SERIAL PRIMARY KEY,
        note_id INTEGER NOT NULL REFERENCES team_notes(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        markdown_content TEXT,
        done BOOLEAN NOT NULL,
        status VARCHAR(20) NOT NULL,
        template_type VARCHAR(50),
        edited_by INTEGER NOT NULL REFERENCES team_users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_api_keys (
        id SERIAL PRIMARY KEY,
        workspace_id INTEGER NOT NULL REFERENCES team_workspaces(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        key_hash VARCHAR(128) NOT NULL,
        key_prefix VARCHAR(20) NOT NULL,
        revoked BOOLEAN DEFAULT false,
        created_by INTEGER NOT NULL REFERENCES team_users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS team_audit_logs (
        id SERIAL PRIMARY KEY,
        workspace_id INTEGER NOT NULL REFERENCES team_workspaces(id) ON DELETE CASCADE,
        actor_id INTEGER NOT NULL REFERENCES team_users(id),
        action VARCHAR(80) NOT NULL,
        entity_type VARCHAR(80) NOT NULL,
        entity_id VARCHAR(80) NOT NULL,
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_workspace_members(user_id);
      CREATE INDEX IF NOT EXISTS idx_team_projects_workspace ON team_projects(workspace_id);
      CREATE INDEX IF NOT EXISTS idx_team_notes_workspace ON team_notes(workspace_id);
      CREATE INDEX IF NOT EXISTS idx_team_notes_project ON team_notes(project_id);
      CREATE INDEX IF NOT EXISTS idx_team_note_tags_tag ON team_note_tags(tag);
      CREATE INDEX IF NOT EXISTS idx_team_comments_note ON team_note_comments(note_id);
      CREATE INDEX IF NOT EXISTS idx_team_versions_note ON team_note_versions(note_id);
      CREATE INDEX IF NOT EXISTS idx_team_audit_workspace ON team_audit_logs(workspace_id);
    `;

    await pool.query(query);
  }

  async function ensureUser({ name, email }) {
    const result = await pool.query(
      `
      INSERT INTO team_users (name, email)
      VALUES ($1, $2)
      ON CONFLICT (email)
      DO UPDATE SET name = EXCLUDED.name
      RETURNING *
    `,
      [name, email]
    );

    return result.rows[0];
  }

  async function createWorkspace({ name, slug, description, creatorUserId }) {
    const workspaceResult = await pool.query(
      `
      INSERT INTO team_workspaces (name, slug, description, created_by)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
      [name, slug, description, creatorUserId]
    );

    const workspace = workspaceResult.rows[0];

    await pool.query(
      `
      INSERT INTO team_workspace_members (workspace_id, user_id, role)
      VALUES ($1, $2, 'owner')
      ON CONFLICT (workspace_id, user_id) DO NOTHING
    `,
      [workspace.id, creatorUserId]
    );

    return workspace;
  }

  async function getWorkspaceById(workspaceId) {
    const result = await pool.query('SELECT * FROM team_workspaces WHERE id = $1', [workspaceId]);
    return result.rows[0] || null;
  }

  async function listWorkspacesByUser(userId) {
    const result = await pool.query(
      `
      SELECT w.*, m.role
      FROM team_workspaces w
      INNER JOIN team_workspace_members m ON m.workspace_id = w.id
      WHERE m.user_id = $1
      ORDER BY w.created_at DESC
    `,
      [userId]
    );

    return result.rows;
  }

  async function getMembership(workspaceId, userId) {
    const result = await pool.query(
      `
      SELECT m.role, w.*
      FROM team_workspace_members m
      INNER JOIN team_workspaces w ON w.id = m.workspace_id
      WHERE m.workspace_id = $1 AND m.user_id = $2
    `,
      [workspaceId, userId]
    );

    return result.rows[0] || null;
  }

  async function upsertMember({ workspaceId, userId, role }) {
    const result = await pool.query(
      `
      INSERT INTO team_workspace_members (workspace_id, user_id, role)
      VALUES ($1, $2, $3)
      ON CONFLICT (workspace_id, user_id)
      DO UPDATE SET role = EXCLUDED.role
      RETURNING *
    `,
      [workspaceId, userId, role]
    );

    return result.rows[0];
  }

  async function listMembers(workspaceId) {
    const result = await pool.query(
      `
      SELECT u.id, u.name, u.email, m.role, m.created_at
      FROM team_workspace_members m
      INNER JOIN team_users u ON u.id = m.user_id
      WHERE m.workspace_id = $1
      ORDER BY m.created_at ASC
    `,
      [workspaceId]
    );

    return result.rows;
  }

  async function createProject({ workspaceId, name, description, createdBy }) {
    const result = await pool.query(
      `
      INSERT INTO team_projects (workspace_id, name, description, created_by)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
      [workspaceId, name, description, createdBy]
    );

    return result.rows[0];
  }

  async function listProjects(workspaceId) {
    const result = await pool.query(
      'SELECT * FROM team_projects WHERE workspace_id = $1 ORDER BY created_at DESC',
      [workspaceId]
    );
    return result.rows;
  }

  async function getProjectById(projectId) {
    const result = await pool.query('SELECT * FROM team_projects WHERE id = $1', [projectId]);
    return result.rows[0] || null;
  }

  async function createNote(note) {
    const result = await pool.query(
      `
      INSERT INTO team_notes (
        workspace_id,
        project_id,
        title,
        content,
        markdown_content,
        done,
        status,
        template_type,
        is_snippet,
        github_ref_type,
        github_ref_value,
        author_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `,
      [
        note.workspaceId,
        note.projectId,
        note.title,
        note.content,
        note.markdownContent,
        note.done,
        note.status,
        note.templateType,
        note.isSnippet,
        note.githubRefType,
        note.githubRefValue,
        note.authorId,
      ]
    );

    return result.rows[0];
  }

  async function replaceNoteTags(noteId, tags) {
    await pool.query('DELETE FROM team_note_tags WHERE note_id = $1', [noteId]);

    if (!tags.length) {
      return;
    }

    const placeholders = [];
    const values = [];

    tags.forEach((tag, index) => {
      placeholders.push(`($1, $${index + 2})`);
      values.push(tag);
    });

    await pool.query(
      `INSERT INTO team_note_tags (note_id, tag) VALUES ${placeholders.join(', ')}`,
      [noteId, ...values]
    );
  }

  async function getNoteById(noteId) {
    const result = await pool.query('SELECT * FROM team_notes WHERE id = $1', [noteId]);
    return result.rows[0] || null;
  }

  async function listNoteTags(noteId) {
    const result = await pool.query(
      'SELECT tag FROM team_note_tags WHERE note_id = $1 ORDER BY tag ASC',
      [noteId]
    );
    return result.rows.map((row) => row.tag);
  }

  async function updateNote(noteId, updates) {
    const fields = [];
    const values = [];
    let index = 1;

    const updateMap = {
      title: 'title',
      content: 'content',
      markdownContent: 'markdown_content',
      done: 'done',
      status: 'status',
      templateType: 'template_type',
      isSnippet: 'is_snippet',
      githubRefType: 'github_ref_type',
      githubRefValue: 'github_ref_value',
      projectId: 'project_id',
    };

    for (const [inputKey, column] of Object.entries(updateMap)) {
      if (updates[inputKey] !== undefined) {
        fields.push(`${column} = $${index++}`);
        values.push(updates[inputKey]);
      }
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(noteId);

    const query = `
      UPDATE team_notes
      SET ${fields.join(', ')}
      WHERE id = $${index}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }

  async function saveNoteVersion({ noteId, note, editedBy }) {
    const result = await pool.query(
      `
      INSERT INTO team_note_versions (
        note_id, title, content, markdown_content, done, status, template_type, edited_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `,
      [
        noteId,
        note.title,
        note.content,
        note.markdown_content,
        note.done,
        note.status,
        note.template_type,
        editedBy,
      ]
    );

    return result.rows[0];
  }

  async function listNotes(workspaceId, filters) {
    const values = [workspaceId];
    const where = ['n.workspace_id = $1'];
    let index = 2;

    if (filters.projectId !== undefined) {
      where.push(`n.project_id = $${index++}`);
      values.push(filters.projectId);
    }

    if (filters.status !== undefined) {
      where.push(`n.status = $${index++}`);
      values.push(filters.status);
    }

    if (filters.done !== undefined) {
      where.push(`n.done = $${index++}`);
      values.push(filters.done);
    }

    if (filters.query !== undefined) {
      where.push(`(n.title ILIKE $${index} OR n.content ILIKE $${index} OR COALESCE(n.markdown_content, '') ILIKE $${index})`);
      values.push(`%${filters.query}%`);
      index += 1;
    }

    if (filters.tag !== undefined) {
      where.push(`EXISTS (SELECT 1 FROM team_note_tags t WHERE t.note_id = n.id AND t.tag = $${index++})`);
      values.push(filters.tag);
    }

    const result = await pool.query(
      `
      SELECT n.*
      FROM team_notes n
      WHERE ${where.join(' AND ')}
      ORDER BY n.created_at DESC
    `,
      values
    );

    return result.rows;
  }

  async function createComment({ noteId, authorId, content }) {
    const result = await pool.query(
      `
      INSERT INTO team_note_comments (note_id, author_id, content)
      VALUES ($1, $2, $3)
      RETURNING *
    `,
      [noteId, authorId, content]
    );

    return result.rows[0];
  }

  async function listComments(noteId) {
    const result = await pool.query(
      `
      SELECT c.*, u.name AS author_name, u.email AS author_email
      FROM team_note_comments c
      INNER JOIN team_users u ON u.id = c.author_id
      WHERE c.note_id = $1
      ORDER BY c.created_at ASC
    `,
      [noteId]
    );

    return result.rows;
  }

  async function listVersions(noteId) {
    const result = await pool.query(
      `
      SELECT v.*, u.name AS edited_by_name, u.email AS edited_by_email
      FROM team_note_versions v
      INNER JOIN team_users u ON u.id = v.edited_by
      WHERE v.note_id = $1
      ORDER BY v.created_at DESC
    `,
      [noteId]
    );

    return result.rows;
  }

  async function createApiKey({ workspaceId, name, keyHash, keyPrefix, createdBy }) {
    const result = await pool.query(
      `
      INSERT INTO team_api_keys (workspace_id, name, key_hash, key_prefix, created_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, workspace_id, name, key_prefix, revoked, created_by, created_at
    `,
      [workspaceId, name, keyHash, keyPrefix, createdBy]
    );

    return result.rows[0];
  }

  async function createAuditLog({ workspaceId, actorId, action, entityType, entityId, metadata }) {
    const result = await pool.query(
      `
      INSERT INTO team_audit_logs (workspace_id, actor_id, action, entity_type, entity_id, metadata)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `,
      [workspaceId, actorId, action, entityType, entityId, JSON.stringify(metadata || {})]
    );

    return result.rows[0];
  }

  async function listAuditLogs(workspaceId, limit) {
    const result = await pool.query(
      `
      SELECT a.*, u.name AS actor_name, u.email AS actor_email
      FROM team_audit_logs a
      INNER JOIN team_users u ON u.id = a.actor_id
      WHERE a.workspace_id = $1
      ORDER BY a.created_at DESC
      LIMIT $2
    `,
      [workspaceId, limit]
    );

    return result.rows;
  }

  async function exportWorkspaceData(workspaceId) {
    const workspace = await getWorkspaceById(workspaceId);
    const members = await listMembers(workspaceId);
    const projects = await listProjects(workspaceId);

    const notes = await listNotes(workspaceId, {});
    const notesWithDetails = [];

    for (const note of notes) {
      const tags = await listNoteTags(note.id);
      const comments = await listComments(note.id);
      notesWithDetails.push({
        ...note,
        tags,
        comments,
      });
    }

    return {
      workspace,
      members,
      projects,
      notes: notesWithDetails,
    };
  }

  return {
    initializeDatabase,
    ensureUser,
    createWorkspace,
    getWorkspaceById,
    listWorkspacesByUser,
    getMembership,
    upsertMember,
    listMembers,
    createProject,
    listProjects,
    getProjectById,
    createNote,
    replaceNoteTags,
    getNoteById,
    listNoteTags,
    updateNote,
    saveNoteVersion,
    listNotes,
    createComment,
    listComments,
    listVersions,
    createApiKey,
    createAuditLog,
    listAuditLogs,
    exportWorkspaceData,
  };
}

module.exports = {
  createTeamRepository,
};
