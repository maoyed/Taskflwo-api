function createNotesRepository(pool) {
  async function initializeDatabase() {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS notes (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        done BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_notes_done ON notes(done);
    `;

    await pool.query(createTableQuery);
  }

  async function checkConnection() {
    await pool.query('SELECT 1');
  }

  async function list(doneFilter) {
    if (doneFilter === undefined) {
      const result = await pool.query('SELECT * FROM notes ORDER BY created_at DESC');
      return result.rows;
    }

    const result = await pool.query(
      'SELECT * FROM notes WHERE done = $1 ORDER BY created_at DESC',
      [doneFilter]
    );
    return result.rows;
  }

  async function getById(id) {
    const result = await pool.query('SELECT * FROM notes WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async function create(note) {
    const result = await pool.query(
      'INSERT INTO notes (title, content, done) VALUES ($1, $2, $3) RETURNING *',
      [note.title, note.content, note.done]
    );
    return result.rows[0];
  }

  async function update(id, updates) {
    const fields = [];
    const values = [];
    let index = 1;

    if (updates.title !== undefined) {
      fields.push(`title = $${index++}`);
      values.push(updates.title);
    }

    if (updates.content !== undefined) {
      fields.push(`content = $${index++}`);
      values.push(updates.content);
    }

    if (updates.done !== undefined) {
      fields.push(`done = $${index++}`);
      values.push(updates.done);
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const query = `
      UPDATE notes
      SET ${fields.join(', ')}
      WHERE id = $${index}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }

  async function remove(id) {
    const result = await pool.query('DELETE FROM notes WHERE id = $1 RETURNING *', [id]);
    return result.rows[0] || null;
  }

  return {
    initializeDatabase,
    checkConnection,
    list,
    getById,
    create,
    update,
    remove,
  };
}

module.exports = {
  createNotesRepository,
};
