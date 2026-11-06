const request = require('supertest');
const { createApp } = require('../src/app');
const { createInMemoryNotesService, createInMemoryTeamService } = require('./helpers');

function buildTestApp() {
  const config = {
    env: 'test',
    corsOrigins: [],
    rateLimitWindowMs: 60_000,
    rateLimitMaxRequests: 500,
  };

  const notesService = createInMemoryNotesService();
  const teamService = createInMemoryTeamService();

  return createApp({
    config,
    notesService,
    teamService,
    version: 'test',
  });
}

describe('Personal Notes API', () => {
  test('GET /health returns healthy response', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('healthy');
    expect(response.body.data.database).toBe('connected');
  });

  test('CRUD flow for /notes works as expected', async () => {
    const app = buildTestApp();

    const createResponse = await request(app)
      .post('/notes')
      .send({ title: 'عنوان', content: 'محتوى', done: false });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.success).toBe(true);
    expect(createResponse.body.data.id).toBe(1);

    const getResponse = await request(app).get('/notes/1');
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.data.title).toBe('عنوان');

    const updateResponse = await request(app)
      .put('/notes/1')
      .send({ done: true, title: 'عنوان محدث' });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.done).toBe(true);
    expect(updateResponse.body.data.title).toBe('عنوان محدث');

    const listCompletedResponse = await request(app).get('/notes?done=true');
    expect(listCompletedResponse.status).toBe(200);
    expect(listCompletedResponse.body.data).toHaveLength(1);
    expect(listCompletedResponse.body.meta.count).toBe(1);

    const deleteResponse = await request(app).delete('/notes/1');
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.success).toBe(true);

    const getDeletedResponse = await request(app).get('/notes/1');
    expect(getDeletedResponse.status).toBe(404);
  });

  test('invalid input returns 400 with standardized error', async () => {
    const app = buildTestApp();

    const response = await request(app).post('/notes').send({ title: '   ' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.message).toBe('العنوان والمحتوى مطلوبان');
  });

  test('team workspace flow supports projects, notes, comments, versions, and export', async () => {
    const app = buildTestApp();
    const ownerHeaders = {
      'x-user-email': 'owner@example.com',
      'x-user-name': 'Owner',
    };

    const workspaceResponse = await request(app)
      .post('/team/workspaces')
      .set(ownerHeaders)
      .send({
        name: 'Engineering Team',
        slug: 'engineering-team',
        description: 'Main engineering workspace',
      });

    expect(workspaceResponse.status).toBe(201);
    const workspaceId = workspaceResponse.body.data.id;

    const addMemberResponse = await request(app)
      .post(`/team/workspaces/${workspaceId}/members`)
      .set(ownerHeaders)
      .send({
        name: 'Dev Member',
        email: 'member@example.com',
        role: 'member',
      });

    expect(addMemberResponse.status).toBe(201);

    const projectResponse = await request(app)
      .post(`/team/workspaces/${workspaceId}/projects`)
      .set(ownerHeaders)
      .send({
        name: 'API Platform',
        description: 'Core services',
      });

    expect(projectResponse.status).toBe(201);
    const projectId = projectResponse.body.data.id;

    const noteResponse = await request(app)
      .post(`/team/workspaces/${workspaceId}/notes`)
      .set(ownerHeaders)
      .send({
        projectId,
        title: 'Release Checklist',
        content: 'Prepare release and validate CI',
        markdownContent: '## Release\n- [ ] CI\n- [ ] Docs',
        status: 'open',
        done: false,
        tags: ['release', 'backend'],
        isSnippet: false,
        templateType: 'postmortem',
        githubRefType: 'pr',
        githubRefValue: 'https://github.com/org/repo/pull/42',
      });

    expect(noteResponse.status).toBe(201);
    expect(noteResponse.body.data.tags).toContain('release');

    const noteId = noteResponse.body.data.id;

    const updateNoteResponse = await request(app)
      .patch(`/team/workspaces/${workspaceId}/notes/${noteId}`)
      .set(ownerHeaders)
      .send({
        status: 'resolved',
        done: true,
        tags: ['release', 'done'],
      });

    expect(updateNoteResponse.status).toBe(200);
    expect(updateNoteResponse.body.data.status).toBe('resolved');

    const commentResponse = await request(app)
      .post(`/team/workspaces/${workspaceId}/notes/${noteId}/comments`)
      .set(ownerHeaders)
      .send({ content: 'Great work @member, please verify deployment.' });

    expect(commentResponse.status).toBe(201);
    expect(commentResponse.body.data.mentions).toContain('member');

    const versionsResponse = await request(app)
      .get(`/team/workspaces/${workspaceId}/notes/${noteId}/versions`)
      .set(ownerHeaders);

    expect(versionsResponse.status).toBe(200);
    expect(versionsResponse.body.meta.count).toBe(1);

    const searchResponse = await request(app)
      .get(`/team/workspaces/${workspaceId}/notes?tag=done&q=release`)
      .set(ownerHeaders);

    expect(searchResponse.status).toBe(200);
    expect(searchResponse.body.meta.count).toBe(1);

    const apiKeyResponse = await request(app)
      .post(`/team/workspaces/${workspaceId}/api-keys`)
      .set(ownerHeaders)
      .send({ name: 'CI Integration Key' });

    expect(apiKeyResponse.status).toBe(201);
    expect(apiKeyResponse.body.data.rawKey.startsWith('tn_')).toBe(true);

    const exportResponse = await request(app)
      .get(`/team/workspaces/${workspaceId}/export`)
      .set(ownerHeaders);

    expect(exportResponse.status).toBe(200);
    expect(exportResponse.body.data.workspace.id).toBe(workspaceId);
    expect(exportResponse.body.data.projects).toHaveLength(1);
    expect(exportResponse.body.data.notes).toHaveLength(1);
  });

  test('viewer cannot create project', async () => {
    const app = buildTestApp();

    const ownerHeaders = {
      'x-user-email': 'owner-2@example.com',
      'x-user-name': 'Owner 2',
    };

    const viewerHeaders = {
      'x-user-email': 'viewer@example.com',
      'x-user-name': 'Viewer',
    };

    const workspaceResponse = await request(app)
      .post('/team/workspaces')
      .set(ownerHeaders)
      .send({
        name: 'Platform Team',
        slug: 'platform-team',
      });

    const workspaceId = workspaceResponse.body.data.id;

    await request(app)
      .post(`/team/workspaces/${workspaceId}/members`)
      .set(ownerHeaders)
      .send({
        name: 'Viewer User',
        email: 'viewer@example.com',
        role: 'viewer',
      });

    const forbiddenResponse = await request(app)
      .post(`/team/workspaces/${workspaceId}/projects`)
      .set(viewerHeaders)
      .send({
        name: 'Forbidden Project',
      });

    expect(forbiddenResponse.status).toBe(403);
    expect(forbiddenResponse.body.success).toBe(false);
  });
});
