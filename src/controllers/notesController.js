const { sendSuccess } = require('../utils/responses');

function createNotesController(notesService) {
  async function listNotes(req, res) {
    const notes = await notesService.listNotes(req.doneFilter);

    return sendSuccess(res, {
      data: notes,
      meta: {
        count: notes.length,
      },
    });
  }

  async function getNote(req, res) {
    const note = await notesService.getNoteById(req.noteId);
    return sendSuccess(res, { data: note });
  }

  async function createNote(req, res) {
    const note = await notesService.createNote(req.validatedBody);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'تم إضافة الملاحظة بنجاح',
      data: note,
    });
  }

  async function updateNote(req, res) {
    const note = await notesService.updateNote(req.noteId, req.validatedBody);
    return sendSuccess(res, {
      message: 'تم تحديث الملاحظة بنجاح',
      data: note,
    });
  }

  async function deleteNote(req, res) {
    const note = await notesService.deleteNote(req.noteId);
    return sendSuccess(res, {
      message: 'تم حذف الملاحظة بنجاح',
      data: note,
    });
  }

  return {
    listNotes,
    getNote,
    createNote,
    updateNote,
    deleteNote,
  };
}

module.exports = {
  createNotesController,
};
