const path = require('path');
const express = require('express');
const morgan = require('morgan');
const { applySecurityMiddleware } = require('./middleware/security');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { createNotesController } = require('./controllers/notesController');
const { createSystemController } = require('./controllers/systemController');
const { createTeamController } = require('./controllers/teamController');
const { createNotesRouter } = require('./routes/notesRoutes');
const { createSystemRouter } = require('./routes/systemRoutes');
const { createTeamRouter } = require('./routes/teamRoutes');

function createApp({ config, notesService, teamService, version }) {
  const app = express();

  applySecurityMiddleware(app, config);

  app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const notesController = createNotesController(notesService);
  const teamController = createTeamController(teamService);
  const systemController = createSystemController({
    healthCheck: notesService.checkDatabaseHealth,
    version,
  });

  app.use('/', createSystemRouter(systemController));
  app.use('/notes', createNotesRouter(notesController));
  app.use('/team', createTeamRouter(teamController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
