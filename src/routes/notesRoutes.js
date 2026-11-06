const express = require('express');
const { asyncHandler } = require('../middleware/asyncHandler');
const {
  validateDoneQuery,
  validateNoteId,
  validateCreateNote,
  validateUpdateNote,
} = require('../middleware/validators');

function createNotesRouter(notesController) {
  const router = express.Router();

  router.get('/', validateDoneQuery, asyncHandler(notesController.listNotes));
  router.get('/:id', validateNoteId, asyncHandler(notesController.getNote));
  router.post('/', validateCreateNote, asyncHandler(notesController.createNote));
  router.put('/:id', validateNoteId, validateUpdateNote, asyncHandler(notesController.updateNote));
  router.delete('/:id', validateNoteId, asyncHandler(notesController.deleteNote));

  return router;
}

module.exports = {
  createNotesRouter,
};
