const { AppError } = require('../utils/errors');

function createNotesService(repository) {
  async function listNotes(doneFilter) {
    return repository.list(doneFilter);
  }

  async function getNoteById(id) {
    const note = await repository.getById(id);
    if (!note) {
      throw new AppError(404, 'الملاحظة غير موجودة');
    }

    return note;
  }

  async function createNote(input) {
    return repository.create({
      title: input.title,
      content: input.content,
      done: input.done,
    });
  }

  async function updateNote(id, updates) {
    await getNoteById(id);

    const note = await repository.update(id, updates);
    if (!note) {
      throw new AppError(500, 'فشل تحديث الملاحظة');
    }

    return note;
  }

  async function deleteNote(id) {
    const note = await repository.remove(id);

    if (!note) {
      throw new AppError(404, 'الملاحظة غير موجودة');
    }

    return note;
  }

  async function checkDatabaseHealth() {
    await repository.checkConnection();
  }

  async function initializeDatabase() {
    await repository.initializeDatabase();
  }

  return {
    listNotes,
    getNoteById,
    createNote,
    updateNote,
    deleteNote,
    checkDatabaseHealth,
    initializeDatabase,
  };
}

module.exports = {
  createNotesService,
};
