
const express = require('express');
const router = express.Router();
const { pool } = require('../postgres');
const bookContents = require('../bookContents');

// GET /api/books - list books with optional filtering
router.get('/', async (req, res) => {
  try {
    const { search, genre, type, status, owner_id } = req.query;

    let query = `
      SELECT b.*, u.name AS owner_name,
             u.institution, u.role AS owner_role
      FROM books b
      JOIN users u ON b.owner_id = u.id
      WHERE 1=1
    `;

    const params = [];

    if (search) {
      params.push(`%${search}%`);
      const p = params.length;
      query += ` AND (
        b.title ILIKE $${p}
        OR b.author ILIKE $${p}
        OR b.isbn ILIKE $${p}
      )`;
    }

    if (genre && genre !== 'All') {
      params.push(genre);
      query += ` AND b.genre = $${params.length}`;
    }

    if (type && type !== 'All') {
      params.push(type);
      query += ` AND b.type = $${params.length}`;
    }

    if (status && status !== 'All') {
      params.push(status);
      query += ` AND b.status = $${params.length}`;
    }

    if (owner_id) {
      params.push(owner_id);
      query += ` AND b.owner_id = $${params.length}`;
    }

    query += ' ORDER BY b.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching books:', err);
    res.status(500).json({ error: 'Failed to fetch books' });
  }
});

// GET /api/books/:id - single book details
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT b.*, u.name AS owner_name,
             u.email AS owner_email, u.institution,
             u.role AS owner_role
      FROM books b
      JOIN users u ON b.owner_id = u.id
      WHERE b.id = $1
    `, [req.params.id]);

    const book = result.rows[0];

    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json(book);
  } catch (err) {
    console.error('Error fetching book details:', err);
    res.status(500).json({ error: 'Failed to fetch book details' });
  }
});

// POST /api/books - add a new book
router.post('/', async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      isbn,
      title,
      author,
      genre,
      condition = 'Good',
      type = 'library_borrow',
      owner_id,
      school_id,
      cover_url,
      description,
      location
    } = req.body;

    if (!title || !author || !genre || !owner_id) {
      return res.status(400).json({
        error: 'Title, author, genre, and owner_id are required'
      });
    }

    const defaultCover = cover_url || (
      isbn
        ? `https://covers.openlibrary.org/b/isbn/${isbn.replace(/[^0-9X]/gi, '')}-M.jpg`
        : 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300'
    );

    await client.query('BEGIN');

    const result = await client.query(`
      INSERT INTO books (
        isbn, title, author, genre, condition, type,
        status, owner_id, school_id, cover_url,
        description, location
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        'available', $7, $8, $9, $10, $11
      )
      RETURNING *
    `, [
      isbn || null,
      title,
      author,
      genre,
      condition,
      type,
      owner_id,
      school_id || null,
      defaultCover,
      description || '',
      location || 'Community Center Drop-box'
    ]);

    await client.query(
      'UPDATE users SET credits = credits + 5 WHERE id = $1',
      [owner_id]
    );

    await client.query('COMMIT');

    res.status(201).json(result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating book:', err);
    res.status(500).json({ error: 'Failed to add book' });
  } finally {
    client.release();
  }
});

// Helper route: Query external ISBN API
router.get('/lookup/isbn/:isbn', async (req, res) => {
  const isbn = req.params.isbn.replace(/[^0-9X]/gi, '');

  try {
    const response = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`
    );

    const data = await response.json();
    const key = `ISBN:${isbn}`;

    if (data && data[key]) {
      const bookData = data[key];

      const author = bookData.authors?.[0]?.name || 'Unknown';

      const cover = bookData.cover
        ? bookData.cover.large || bookData.cover.medium
        : `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg`;

      const subjects = bookData.subjects
        ? bookData.subjects.slice(0, 3).map(s => s.name).join(', ')
        : 'Fiction';

      return res.json({
        found: true,
        isbn,
        title: bookData.title,
        author,
        genre: subjects,
        cover_url: cover,
        publish_date: bookData.publish_date || ''
      });
    }

    res.json({
      found: false,
      message: 'No metadata found for this ISBN. You can enter details manually.'
    });
  } catch (err) {
    res.json({
      found: false,
      message: 'Could not fetch external ISBN metadata.'
    });
  }
});

// GET /api/books/:id/read - fetch readable book content
router.get('/:id/read', async (req, res) => {
  try {
    const bookId = parseInt(req.params.id, 10);

    const result = await pool.query(
      'SELECT * FROM books WHERE id = $1',
      [bookId]
    );

    const book = result.rows[0];

    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    if (bookContents[bookId]) {
      return res.json({
        book_id: book.id,
        title: book.title,
        author: book.author,
        cover_url: book.cover_url,
        genre: book.genre,
        ...bookContents[bookId]
      });
    }

    res.json({
      book_id: book.id,
      title: book.title,
      author: book.author,
      cover_url: book.cover_url,
      genre: book.genre,
      total_pages: 2,
      chapters: [
        {
          id: 1,
          title: `Chapter 1: Introduction to ${book.title}`,
          content: `${book.description || 'Welcome to this community-shared edition.'}

This copy of "${book.title}" was made available to the public digital library network by an active community member. Readers across the neighborhood are invited to read this edition online or arrange a physical swap at designated local drop points.

"A reader lives a thousand lives before he dies. The man who never reads lives only one." — George R.R. Martin`
        },
        {
          id: 2,
          title: 'Chapter 2: Community Reader Notes & Insights',
          content: `Condition: ${book.condition}
Location: ${book.location || 'Local Community Drop-box'}

Reading notes:
This volume is preserved in ${book.condition} condition. Members who borrow or exchange this book can leave their impressions in the community reader discussion forum. Happy reading!`
        }
      ]
    });
  } catch (err) {
    console.error('Error fetching book content:', err);
    res.status(500).json({ error: 'Failed to fetch readable content' });
  }
});

module.exports = router;
