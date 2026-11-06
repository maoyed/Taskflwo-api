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
  };
}

module.exports = {
  createInMemoryNotesService,
};
