const dotenv = require('dotenv');

dotenv.config();

const packageJson = require('../package.json');
const { getConfig } = require('./config/env');
const { createPool } = require('./db/pool');
const { createNotesRepository } = require('./repositories/notesRepository');
const { createTeamRepository } = require('./repositories/teamRepository');
const { createNotesService } = require('./services/notesService');
const { createTeamService } = require('./services/teamService');
const { createApp } = require('./app');

async function startServer() {
  const config = getConfig();

  if (!config.databaseUrl) {
    console.error('❌ متغير DATABASE_URL مطلوب لتشغيل الخادم');
    process.exit(1);
  }

  const pool = createPool(config);
  const notesRepository = createNotesRepository(pool);
  const teamRepository = createTeamRepository(pool);

  const notesService = createNotesService(notesRepository);
  const teamService = createTeamService(teamRepository);

  try {
    await notesService.checkDatabaseHealth();
    await notesService.initializeDatabase();
    await teamService.initializeDatabase();

    const app = createApp({
      config,
      notesService,
      teamService,
      version: packageJson.version,
    });

    const server = app.listen(config.port, () => {
      console.log(`🚀 الخادم يعمل على المنفذ ${config.port}`);
    });

    process.on('SIGTERM', async () => {
      console.log('🛑 جاري إيقاف الخادم...');
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    });

    process.on('SIGINT', async () => {
      console.log('\n🛑 جاري إيقاف الخادم...');
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    });
  } catch (error) {
    console.error('❌ فشل في بدء الخادم:', error.message);
    await pool.end();
    process.exit(1);
  }
}

module.exports = {
  startServer,
};
