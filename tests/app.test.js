const request = require('supertest');
const { createApp } = require('../src/app');
const { createInMemoryNotesService } = require('./helpers');

function buildTestApp() {
  const config = {
    env: 'test',
    corsOrigins: [],
    rateLimitWindowMs: 60_000,
    rateLimitMaxRequests: 500,
  };

  const notesService = createInMemoryNotesService();
  return createApp({ config, notesService, version: 'test' });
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
});
