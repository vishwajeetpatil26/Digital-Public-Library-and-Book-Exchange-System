const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const dbPath = path.join(__dirname, 'library.db');
const db = new DatabaseSync(dbPath);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON;');

function initDatabase() {
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL DEFAULT 'reader',
      institution TEXT,
      credits INTEGER DEFAULT 10,
      avatar TEXT
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      isbn TEXT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      genre TEXT NOT NULL,
      condition TEXT NOT NULL DEFAULT 'Good',
      type TEXT NOT NULL DEFAULT 'library_borrow', -- library_borrow, p2p_exchange, donation
      status TEXT NOT NULL DEFAULT 'available', -- available, reserved, borrowed, exchanged
      owner_id INTEGER NOT NULL,
      school_id INTEGER,
      cover_url TEXT,
      description TEXT,
      location TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(owner_id) REFERENCES users(id),
      FOREIGN KEY(school_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS borrow_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL,
      borrower_id INTEGER NOT NULL,
      borrow_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      due_date DATETIME NOT NULL,
      return_date DATETIME,
      pickup_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active', -- active, returned, overdue
      FOREIGN KEY(book_id) REFERENCES books(id),
      FOREIGN KEY(borrower_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS exchanges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requester_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      requested_book_id INTEGER NOT NULL,
      offered_book_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', -- pending, accepted, rejected, completed
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(requester_id) REFERENCES users(id),
      FOREIGN KEY(receiver_id) REFERENCES users(id),
      FOREIGN KEY(requested_book_id) REFERENCES books(id),
      FOREIGN KEY(offered_book_id) REFERENCES books(id)
    );

    CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      donor_id INTEGER NOT NULL,
      school_id INTEGER NOT NULL,
      book_title TEXT NOT NULL,
      author TEXT NOT NULL,
      genre TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      condition TEXT NOT NULL DEFAULT 'Good',
      status TEXT NOT NULL DEFAULT 'pledged', -- pledged, received, verified
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(donor_id) REFERENCES users(id),
      FOREIGN KEY(school_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_id INTEGER NOT NULL,
      book_title TEXT NOT NULL,
      author TEXT,
      genre TEXT,
      grade_level TEXT,
      urgency TEXT DEFAULT 'medium', -- low, medium, high
      target_copies INTEGER DEFAULT 5,
      received_copies INTEGER DEFAULT 0,
      FOREIGN KEY(school_id) REFERENCES users(id)
    );
  `);
    // Add password_hash without deleting existing user records
  const userColumns = db.prepare('PRAGMA table_info(users)').all();

  if (!userColumns.some(column => column.name === 'password_hash')) {
    db.exec('ALTER TABLE users ADD COLUMN password_hash TEXT');
  }
   // Add account status for Admin freeze/unfreeze controls
  const hasAccountStatus = db.prepare(
  "PRAGMA table_info(users)"
  ).all().some(column => column.name === 'account_status');

  if (!hasAccountStatus) {
  db.exec(`
    ALTER TABLE users
    ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active'
   `);
  }

  // Store authenticated sessions in SQLite
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT UNIQUE NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_auth_sessions_token
    ON auth_sessions(token_hash);
  `);
  // Migrate existing school_admin accounts to librarian
  db.prepare(`
  UPDATE users
  SET role = 'librarian'
  WHERE role = 'school_admin'
  `).run();

  // Seed sample data if empty
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount === 0) {
    seedData();
  }
}

function seedData() {
  console.log('Seeding initial community library dataset...');

  // 1. Insert Users
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, role, institution, credits, avatar)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertUser.run('Priya Sharma', 'priya@community.org', 'reader', null, 15, 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150');
  insertUser.run('Rahul Verma', 'rahul@reading.org', 'reader', null, 8, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150');
  insertUser.run('Greenwood Community High School', 'librarian@greenwood.edu', 'librarian', 'Greenwood High', 100, 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=150');
  insertUser.run('St. Jude Children Academy', 'library@stjude.edu', 'librarian', 'St. Jude Academy', 100, 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=150');
  insertUser.run('System Admin', 'admin@libraryexchange.org', 'admin', 'Central Library Board', 999, 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150');

  // 2. Insert Books
  const insertBook = db.prepare(`
    INSERT INTO books (isbn, title, author, genre, condition, type, status, owner_id, school_id, cover_url, description, location)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertBook.run(
    '9780141439518',
    'Pride and Prejudice',
    'Jane Austen',
    'Classic Literature',
    'Good',
    'library_borrow',
    'available',
    3,
    3,
    'https://covers.openlibrary.org/b/isbn/9780141439518-M.jpg',
    'A timeless romantic comedy set in 19th-century England exploring pride, class, and love.',
    'Greenwood High Library - Shelf A2'
  );

  insertBook.run(
    '9780743273565',
    'The Great Gatsby',
    'F. Scott Fitzgerald',
    'Classic Fiction',
    'Like New',
    'library_borrow',
    'available',
    3,
    3,
    'https://covers.openlibrary.org/b/isbn/9780743273565-M.jpg',
    'A portrait of the Jazz Age through the mysterious millionaire Jay Gatsby and his obsession with Daisy Buchanan.',
    'Greenwood High Library - Shelf B4'
  );

  insertBook.run(
    '9780061120084',
    'To Kill a Mockingbird',
    'Harper Lee',
    'Historical Fiction',
    'Good',
    'p2p_exchange',
    'available',
    1,
    null,
    'https://covers.openlibrary.org/b/isbn/9780061120084-M.jpg',
    'A gripping, heart-wrenching tale of coming-of-age in a South poisoned by virulent prejudice.',
    'Indiranagar Community Circle'
  );

  insertBook.run(
    '9780451524935',
    '1984',
    'George Orwell',
    'Dystopian / Sci-Fi',
    'New',
    'p2p_exchange',
    'available',
    2,
    null,
    'https://covers.openlibrary.org/b/isbn/9780451524935-M.jpg',
    'A haunting dystopian masterpiece that explores state surveillance, totalitarianism, and truth.',
    'Koramangala 4th Block'
  );

  insertBook.run(
    '9780547928227',
    'The Hobbit',
    'J.R.R. Tolkien',
    'Fantasy / Adventure',
    'Like New',
    'library_borrow',
    'available',
    4,
    4,
    'https://covers.openlibrary.org/b/isbn/9780547928227-M.jpg',
    'Bilbo Baggins is a hobbit who enjoys a comfortable, unambitious life until Gandalf invites him on a quest.',
    'St. Jude Academy - Junior Wing'
  );

  insertBook.run(
    '9780385504201',
    'The Da Vinci Code',
    'Dan Brown',
    'Mystery / Thriller',
    'Good',
    'p2p_exchange',
    'available',
    1,
    null,
    'https://covers.openlibrary.org/b/isbn/9780385504201-M.jpg',
    'A murder inside the Louvre museum reveals a sinister plot to uncover a secret protected since Christ.',
    'Indiranagar Community Circle'
  );

  insertBook.run(
    '9780132350884',
    'Clean Code',
    'Robert C. Martin',
    'Computer Science',
    'Fair',
    'p2p_exchange',
    'available',
    2,
    null,
    'https://covers.openlibrary.org/b/isbn/9780132350884-M.jpg',
    'A handbook of agile software craftsmanship for aspiring and professional software developers.',
    'HSR Layout Sector 1'
  );

  insertBook.run(
    '9780143127741',
    'A Brief History of Time',
    'Stephen Hawking',
    'Science / Non-Fiction',
    'Good',
    'library_borrow',
    'available',
    3,
    3,
    'https://covers.openlibrary.org/b/isbn/9780143127741-M.jpg',
    'Stephen Hawking explores the most profound questions: How did the universe begin? Can time run backwards?',
    'Greenwood High Library - Science Wing'
  );

  // 3. Insert Wishlists for schools
  const insertWishlist = db.prepare(`
    INSERT INTO wishlists (school_id, book_title, author, genre, grade_level, urgency, target_copies, received_copies)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertWishlist.run(3, 'Wings of Fire', 'A.P.J. Abdul Kalam', 'Biography / Inspiration', 'Grade 6-10', 'high', 10, 3);
  insertWishlist.run(3, 'Malgudi Days', 'R.K. Narayan', 'Indian Classics', 'Grade 5-8', 'medium', 8, 2);
  insertWishlist.run(4, 'Harry Potter and the Sorcerer Stone', 'J.K. Rowling', 'Fantasy / Fiction', 'Grade 4-9', 'high', 15, 6);
  insertWishlist.run(4, 'The Diary of a Young Girl', 'Anne Frank', 'History / Memoir', 'Grade 7-12', 'low', 5, 1);

  // 4. Insert Initial Donations
  const insertDonation = db.prepare(`
    INSERT INTO donations (donor_id, school_id, book_title, author, genre, quantity, condition, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertDonation.run(1, 3, 'Wings of Fire', 'A.P.J. Abdul Kalam', 'Biography', 2, 'Like New', 'verified');
  insertDonation.run(2, 4, 'Harry Potter and the Sorcerer Stone', 'J.K. Rowling', 'Fantasy', 3, 'Good', 'received');

  // 5. Insert an active borrow
  const insertBorrow = db.prepare(`
    INSERT INTO borrow_records (book_id, borrower_id, due_date, pickup_code, status)
    VALUES (?, ?, datetime('now', '+14 days'), ?, 'active')
  `);
  insertBorrow.run(1, 2, 'LIB-7842');

  // Update book status for the borrowed book
  db.prepare("UPDATE books SET status = 'borrowed' WHERE id = 1").run();

  console.log('Database initialized and seeded successfully.');
}

module.exports = {
  db,
  initDatabase
};

