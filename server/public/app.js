const { useState, useEffect, useRef } = React;

// ─── CONFIG ────────────────────────────────────────────────────────────────
// ⚠️  Replace this with your actual Google OAuth Client ID
// Get one free at: https://console.cloud.google.com → APIs & Services → Credentials

function LoginPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('reader');
  const [institution, setInstitution] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const endpoint = isRegister
        ? '/api/auth/register'
        : '/api/auth/login';

      const body = isRegister
        ? { name, email, password, role, institution}
        : { email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed.');
     }

      if (isRegister && role === 'librarian') {
          setSuccess(data.message || 'Your librarian application has been submitted. Please wait for System Admin approval.');
          setIsRegister(false);
          setPassword('');
          setRole('reader');
          setInstitution('');
          return;
      }

      onLogin(data.user);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900">
      <div className="absolute inset-0 opacity-10 pointer-events-none select-none overflow-hidden">
        <div className="text-white text-9xl leading-none flex flex-wrap gap-8 p-8">
          {['📖','📚','✏️','🔖','📜','🛠️','📕','📗','📘','📙'].map((e, i) => (
            <span key={i} className="opacity-50">{e}</span>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-12 relative z-10">
        <div className="w-full max-w-md">

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-tr from-emerald-400 to-teal-500 rounded-3xl shadow-2xl shadow-emerald-900/50 mb-4">
              <span className="text-4xl">📖</span>
            </div>

            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              LibriExchange
            </h1>

            <p className="text-emerald-300 text-sm font-medium mt-1">
              Digital Public Library & Book Exchange Network
            </p>

            <div className="flex items-center justify-center gap-4 mt-4 text-xs text-emerald-400">
              <span>📚 Community Books</span>
              <span>•</span>
              <span>🔄 P2P Swaps</span>
              <span>•</span>
              <span>🎓 School Donations</span>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl p-8">
            <h2 className="text-xl font-bold text-slate-900 text-center">
              {isRegister ? 'Create Your Account' : 'Welcome to the Library'}
            </h2>

            <p className="text-slate-500 text-sm text-center mt-1 mb-6">
              {isRegister
                ? 'Join the community and start sharing books.'
                : 'Sign in to read, borrow, exchange and share books.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">

              {isRegister && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength="2"
                    maxLength="80"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}
              {isRegister && (
                <>
                 <div>
                   <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Account Type
                   </label>
                   <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                   >
                      <option value="reader">Reader</option>
                      <option value="librarian">Librarian</option>
                   </select>
                 </div>

             {role === 'librarian' && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Institution Name
                 </label>
                 <input
                    type="text"
                    required
                    minLength="2"
                    maxLength="150"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="Enter your school or library name"
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                 />
                 <p className="text-xs text-amber-700 mt-2">
                    Librarian accounts require System Admin approval before access is granted.
                 </p>
               </div>
             )}
           </>
         )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  maxLength="254"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={isRegister ? 10 : undefined}
                  maxLength="128"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'Minimum 10 characters' : 'Enter your password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              {success && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700">
                  {success}
                </div>
              )}

              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-bold text-sm shadow-sm transition"
              >
                {isLoading
                  ? 'Please wait...'
                  : isRegister
                    ? 'Create Account'
                    : 'Sign In'}
              </button>
            </form>

            <div className="text-center mt-5">
              <p className="text-sm text-slate-500">
                {isRegister
                  ? 'Already have an account?'
                  : "Don't have an account?"}
                {' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(!isRegister);
                    setError('');
                  }}
                  className="font-bold text-emerald-700 hover:text-emerald-900"
                >
                  {isRegister ? 'Sign In' : 'Create Account'}
                </button>
              </p>
            </div>

            <p className="text-[11px] text-slate-400 text-center mt-5 leading-relaxed">
              By continuing, you agree to use this platform for community reading and book sharing.
              Readers can access their accounts immediately. Librarian accounts require System Admin approval.
            </p>
          </div>

          <div className="flex items-center justify-center gap-4 mt-6 text-emerald-400 text-xs">
            <span>🔒 Account Authentication</span>
            <span>•</span>
            <span>🌱 Free & Open Access</span>
          </div>

        </div>
      </div>
    </div>
  );
}


// ─── Main App Root Wrapper with Auth ─────────────────────────────────────────

function AppRoot() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'same-origin'
      });

      if (!response.ok) {
        setCurrentUser(null);
        return;
      }

      const data = await response.json();
      setCurrentUser(data.user);
    } catch (error) {
      console.error('Session check failed:', error);
      setCurrentUser(null);
    } finally {
      setIsCheckingSession(false);
    }
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
    } catch (error) {
      console.error('Logout failed:', error);
    }

    setCurrentUser(null);
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        Checking your library session...
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return <App googleUser={currentUser} onLogout={handleLogout} />;
}


function App({ googleUser, onLogout }) {
  // Current user / Persona
  const [users, setUsers] = useState([]);
  // System Admin user management
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminSearch, setAdminSearch] = useState('');
  const [isLoadingAdminUsers, setIsLoadingAdminUsers] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  // Core Data
  const [books, setBooks] = useState([]);
  const [stats, setStats] = useState(null);
  const [wishlists, setWishlists] = useState([]);
  const [myBorrows, setMyBorrows] = useState([]);
  const [myExchanges, setMyExchanges] = useState([]);
  const [schoolDonations, setSchoolDonations] = useState([]);

  // Navigation & Filtering
  const [activeTab, setActiveTab] = useState(
  googleUser?.role === 'admin' ? 'admin_dashboard' : 'reading_room'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Digital E-Reader State
  const [readingBook, setReadingBook] = useState(null);
  const [readerData, setReaderData] = useState(null);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [readerTheme, setReaderTheme] = useState('sepia'); // 'light', 'sepia', 'dark'
  const [readerFontSize, setReaderFontSize] = useState(18); // 15 to 24
  const [readerFontFamily, setReaderFontFamily] = useState('serif'); // 'serif' | 'sans'
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [savedBookmarks, setSavedBookmarks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('libri_bookmarks') || '{}');
    } catch (e) {
      return {};
    }
  });

  // Modals
  const [borrowModalBook, setBorrowModalBook] = useState(null);
  const [exchangeModalBook, setExchangeModalBook] = useState(null);
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [isAddBookModalOpen, setIsAddBookModalOpen] = useState(false);

  // Notification Toast
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const triggerCelebration = () => {
    if (window.confetti) {
      window.confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  // Initial Data Fetch
  useEffect(() => {
    loadUsers();
    loadStats();
    loadWishlists();
  }, []);

  useEffect(() => {
    loadBooks();
  }, [searchQuery, selectedGenre, selectedType, selectedStatus]);

  useEffect(() => {
  if (currentUser) {
    loadUserData();

    if (
      currentUser.role === 'admin' &&
      activeTab === 'admin_dashboard'
    ) {
      loadAdminUsers();
    }
  }
}, [currentUser?.id, activeTab]);
  // Handle SpeechSynthesis cleanup
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [readingBook, currentChapterIndex]);

 const loadUsers = async () => {
  // The authenticated account comes from /api/auth/me.
  // Never select another user from the database as a fallback.
  setCurrentUser(googleUser);
};
// Load all registered users for System Admin only
const loadAdminUsers = async () => {
  if (currentUser?.role !== 'admin') return;

  setIsLoadingAdminUsers(true);

  try {
    const response = await fetch('/api/stats/users', {
      credentials: 'same-origin'
    });

    if (!response.ok) {
      throw new Error(`Failed to load users: ${response.status}`);
    }

    const data = await response.json();
    setAdminUsers(data);
  } catch (error) {
    console.error('Admin user loading failed:', error);
    showToast('Unable to load registered users', 'error');
  } finally {
    setIsLoadingAdminUsers(false);
  }
};

const updateUserStatus = async (userId, currentStatus) => {
  const nextStatus = currentStatus === 'frozen' ? 'active' : 'frozen';

  const action = nextStatus === 'frozen' ? 'freeze' : 'unfreeze';

  if (!window.confirm(`Are you sure you want to ${action} this account?`)) {
    return;
  }

  try {
    const response = await fetch(`/api/stats/users/${userId}/status`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        account_status: nextStatus
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Unable to update account status.');
    }

    showToast(result.message, 'success');
    await loadAdminUsers();
  } catch (error) {
    console.error('Account status update failed:', error);
    showToast(error.message, 'error');
  }
};

  const loadStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadBooks = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (selectedGenre !== 'All') params.append('genre', selectedGenre);
      if (selectedType !== 'All') params.append('type', selectedType);
      if (selectedStatus !== 'All') params.append('status', selectedStatus);

      const res = await fetch(`/api/books?${params.toString()}`);
      const data = await res.json();
      setBooks(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadWishlists = async () => {
    try {
      const res = await fetch('/api/donations/wishlists/all');
      const data = await res.json();
      setWishlists(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadUserData = async () => {
    if (!currentUser) return;
    try {
      const userRes = await fetch(`/api/stats/users/${currentUser.id}`);
      const userData = await userRes.json();
      setCurrentUser(userData);

      const borrowsRes = await fetch(`/api/borrows?borrower_id=${currentUser.id}`);
      setMyBorrows(await borrowsRes.json());

      const exchangesRes = await fetch(`/api/exchanges?user_id=${currentUser.id}`);
      setMyExchanges(await exchangesRes.json());

      if (currentUser.role === 'librarian' || currentUser.role === 'admin') {
        const donationsRes = await fetch(`/api/donations?school_id=${currentUser.id}`);
        setSchoolDonations(await donationsRes.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Open Online Digital Reader
  const openBookReader = async (book) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    setReadingBook(book);
    setIsLoadingContent(true);

    try {
      const res = await fetch(`/api/books/${book.id}/read`);
      const data = await res.json();
      setReaderData(data);

      const savedIndex = savedBookmarks[book.id];
      if (savedIndex !== undefined && savedIndex < (data.chapters || []).length) {
        setCurrentChapterIndex(savedIndex);
      } else {
        setCurrentChapterIndex(0);
      }
    } catch (err) {
      showToast('Failed to load book text', 'error');
    } finally {
      setIsLoadingContent(false);
    }
  };

  const closeBookReader = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setReadingBook(null);
    setReaderData(null);
  };

  const saveBookmark = () => {
    if (!readingBook) return;
    const updated = { ...savedBookmarks, [readingBook.id]: currentChapterIndex };
    setSavedBookmarks(updated);
    try {
      localStorage.setItem('libri_bookmarks', JSON.stringify(updated));
    } catch (e) {}
    showToast(`Bookmark saved at Chapter ${currentChapterIndex + 1}!`);
  };

  // Text-To-Speech (Audiobook Narration)
  const toggleSpeechNarration = () => {
    if (!('speechSynthesis' in window)) {
      showToast('Text-to-Speech is not supported by your browser', 'error');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    if (!readerData || !readerData.chapters || !readerData.chapters[currentChapterIndex]) {
      return;
    }

    const currentText = readerData.chapters[currentChapterIndex].content;
    const utterance = new SpeechSynthesisUtterance(currentText);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
    showToast('Audiobook voice started 🔊');
  };

  // Actions
  const handleBorrow = async (durationDays) => {
    if (!borrowModalBook || !currentUser) return;
    try {
      const res = await fetch('/api/borrows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          book_id: borrowModalBook.id,
          borrower_id: currentUser.id,
          duration_days: durationDays
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Book borrowed successfully! Your pickup OTP is: ${data.pickup_code}`);
        triggerCelebration();
        setBorrowModalBook(null);
        loadBooks();
        loadStats();
        loadUserData();
      } else {
        showToast(data.error || 'Failed to borrow book', 'error');
      }
    } catch (err) {
      showToast('Borrow request failed', 'error');
    }
  };

  const handleReturn = async (borrowId) => {
    try {
      const res = await fetch(`/api/borrows/${borrowId}/return`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        triggerCelebration();
        loadBooks();
        loadStats();
        loadUserData();
      } else {
        showToast(data.error || 'Failed to return book', 'error');
      }
    } catch (err) {
      showToast('Return processing failed', 'error');
    }
  };

  const handleExchange = async (offeredBookId) => {
    if (!exchangeModalBook || !currentUser) return;
    try {
      const res = await fetch('/api/exchanges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requester_id: currentUser.id,
          requested_book_id: exchangeModalBook.id,
          offered_book_id: offeredBookId
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        triggerCelebration();
        setExchangeModalBook(null);
        loadUserData();
      } else {
        showToast(data.error || 'Failed to propose exchange', 'error');
      }
    } catch (err) {
      showToast('Exchange proposal failed', 'error');
    }
  };

  const handleRespondExchange = async (exchangeId, status) => {
    try {
      const res = await fetch(`/api/exchanges/${exchangeId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        loadBooks();
        loadUserData();
      }
    } catch (err) {
      showToast('Failed to respond to exchange', 'error');
    }
  };

  const handleCompleteExchange = async (exchangeId) => {
    try {
      const res = await fetch(`/api/exchanges/${exchangeId}/complete`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        triggerCelebration();
        loadBooks();
        loadStats();
        loadUserData();
      }
    } catch (err) {
      showToast('Failed to complete exchange', 'error');
    }
  };

  const handleVerifyDonation = async (donationId) => {
    try {
      const res = await fetch(`/api/donations/${donationId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'verified' })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        triggerCelebration();
        loadBooks();
        loadStats();
        loadUserData();
      }
    } catch (err) {
      showToast('Failed to verify donation', 'error');
    }
  };

  const genres = ['All', 'Classic Literature', 'Classic Fiction', 'Historical Fiction', 'Dystopian / Sci-Fi', 'Fantasy / Adventure', 'Mystery / Thriller', 'Computer Science', 'Science / Non-Fiction', 'Biography'];

  const currentChapter = readerData && readerData.chapters ? readerData.chapters[currentChapterIndex] : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-white transition-all transform animate-bounce ${
          toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
        }`}>
          <span className="text-xl">{toast.type === 'error' ? '⚠️' : '🎉'}</span>
          <p className="font-medium text-sm">{toast.message}</p>
        </div>
      )}

      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18 py-3">
            {/* Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('reading_room')}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-200">
                <span className="text-2xl font-bold">📖</span>
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight flex items-center gap-2">
                  LibriExchange
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold uppercase tracking-wider">
                    Digital Public Library
                  </span>
                </h1>
                <p className="text-xs text-slate-500 font-medium">Read All Books Online Free & Community Exchange</p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="hidden md:flex items-center space-x-1">
              {currentUser && (currentUser.role === 'reader' || currentUser.role === 'librarian') && (
                <>
              
              <button
                
                onClick={() => setActiveTab('reading_room')}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-1.5 ${
                  activeTab === 'reading_room'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-700 hover:text-emerald-700 hover:bg-slate-100'
                }`}
              >
                <span>📖</span>
                <span>Reading Room</span>
                <span className="px-1.5 py-0.2 bg-amber-400 text-slate-900 text-[10px] font-extrabold rounded-full">
                  FREE READ
                </span>
              </button>

              <button
                onClick={() => setActiveTab('catalog')}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  activeTab === 'catalog'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                📚 Catalog & Physical Loans
              </button>

              <button
                onClick={() => setActiveTab('exchanges')}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  activeTab === 'exchanges'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                🔄 P2P Swaps
              </button>

              <button
                onClick={() => setActiveTab('donations')}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  activeTab === 'donations'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                🎁 School Drives
              </button>

              <button
                onClick={() => setActiveTab('my_activity')}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  activeTab === 'my_activity'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                📋 My Activity
                {myBorrows.filter(b => b.status === 'active').length > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 text-xs bg-emerald-600 text-white rounded-full">
                    {myBorrows.filter(b => b.status === 'active').length}
                  </span>
                )}
              </button>
              </>
            )}

              {currentUser && currentUser.role === 'librarian' && (
                <button
                  onClick={() => setActiveTab('librarian_portal')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                    activeTab === 'librarian_portal'
                      ? 'bg-purple-50 text-purple-700'
                      : 'text-purple-600 hover:text-purple-900 hover:bg-purple-50'
                  }`}
                >
                  🏫 Librarian Portal
                </button>
              )}
              {currentUser && currentUser.role === 'admin' && (
               <button
                  onClick={() => setActiveTab('admin_dashboard')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                    activeTab === 'admin_dashboard'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50'
                  }`}
                >
                 🛡️ System Admin
                </button>
               )}
            </nav>

            {/* Right: Add Book + Account Info + Sign Out */}
            <div className="flex items-center gap-3">
              {currentUser && (currentUser.role === 'reader' || currentUser.role === 'librarian') && (
              <button
                onClick={() => setIsAddBookModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg shadow-sm shadow-emerald-200 transition"
              >
                <span>➕</span>
                <span>Share a Book</span>
              </button>
              )}

              {/* Signed-in Account */}
              <div className="relative group">
                {/* Google User Badge */}
                <div className="flex items-center gap-2.5 p-1.5 pr-3 bg-slate-100 hover:bg-slate-200 rounded-full cursor-pointer transition">
                  <img
                    src={googleUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                    alt={googleUser.name}
                    className="w-8 h-8 rounded-full object-cover border-2 border-emerald-400 shadow-sm"
                    onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'; }}
                  />
                  <div className="text-left hidden lg:block">
                    <p className="text-xs font-bold text-slate-800 leading-tight">{googleUser.name}</p>
                    <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <span className="capitalize">{currentUser?.role || 'reader'}</span>
                      {currentUser && <span className="ml-1">• ✨ {currentUser.credits} Credits</span>}
                    </p>
                  </div>
                  <span className="text-xs text-slate-400">▼</span>
                </div>

                {/* Dropdown Menu */}
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-2xl p-3 hidden group-hover:block z-50">
                  {/* Google Profile Header */}
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-2">
                    <img
                      src={googleUser.avatar}
                      className="w-10 h-10 rounded-full object-cover border-2 border-emerald-300"
                      onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'; }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{googleUser.name}</p>
                      <p className="text-xs text-slate-500 truncate">{googleUser.email}</p>
                      <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                        {googleUser.isGoogleUser ? '✅ Signed in with Google' : '🚀 Demo Session'}
                      </p>
                    </div>
                  </div>

                  

                  {/* Sign Out Button */}
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <button
                      onClick={onLogout}
                      className="w-full py-2 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                    >
                      <span>🚪</span>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Community Impact Statistics Bar */}
      {stats && (
        <section className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 text-white py-3.5 px-4 sm:px-6 shadow-inner">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">🌐</span>
              <div>
                <p className="text-xs text-emerald-200 font-medium">Public Digital Library Open Access</p>
                <p className="text-sm font-bold tracking-tight">Read All Books Online Free • No Sign-up Required</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold text-emerald-300">{stats.totalBooks}</span>
                <span className="text-xs text-slate-300">Books Available Online</span>
              </div>
              <div className="hidden sm:flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold text-amber-300">{stats.activeBorrows}</span>
                <span className="text-xs text-slate-300">Physical Loans</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold text-teal-300">{stats.totalDonations}</span>
                <span className="text-xs text-slate-300">School Donations</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold text-emerald-400">🌳 {stats.treesPreserved}</span>
                <span className="text-xs text-slate-300">Trees Saved</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Tab 0: Digital Reading Room (Primary Digital Library View) */}
        {activeTab === 'reading_room' && (
          <div>
            <div className="bg-gradient-to-r from-emerald-700 via-teal-800 to-cyan-900 rounded-3xl p-8 text-white mb-8 shadow-xl relative overflow-hidden">
              <div className="relative z-10 max-w-2xl">
                <span className="px-3 py-1 bg-amber-400 text-slate-900 rounded-full text-xs font-black uppercase tracking-wider shadow-sm">
                  ⚡ 100% Free Public Digital Library
                </span>
                <h2 className="text-3xl font-extrabold tracking-tight mt-3">
                  Read Any Book Directly In Your Browser
                </h2>
                <p className="text-emerald-100 text-sm mt-2 leading-relaxed">
                  Welcome to our open public library reading room. Select any book below to open the built-in reader with custom fonts, reading themes, bookmarks, and text-to-speech audio narration.
                </p>
                <div className="flex flex-wrap gap-3 mt-5">
                  <button
                    onClick={() => {
                      if (books.length > 0) openBookReader(books[0]);
                    }}
                    className="px-5 py-2.5 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl font-bold text-sm shadow-md transition flex items-center gap-2"
                  >
                    <span>📖</span>
                    <span>Start Reading: Pride and Prejudice</span>
                  </button>
                  <button
                    onClick={() => {
                      if (books.length > 1) openBookReader(books[1]);
                    }}
                    className="px-5 py-2.5 bg-emerald-600/60 hover:bg-emerald-600 text-white rounded-xl font-bold text-sm backdrop-blur-md transition flex items-center gap-2"
                  >
                    <span>✨</span>
                    <span>Read The Great Gatsby</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <span>📚</span> Digital Library Stacks — Ready to Read
                </h3>
                <p className="text-xs text-slate-500">Instant digital access • Click "Read Online" on any title</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {books.map(book => (
                <div
                  key={book.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col group border-t-4 border-t-emerald-600"
                >
                  <div className="relative h-64 bg-slate-100 flex items-center justify-center overflow-hidden">
                    <img
                      src={book.cover_url}
                      alt={book.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                      <button
                        onClick={() => openBookReader(book)}
                        className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-1.5"
                      >
                        <span>📖</span>
                        <span>Open Reader</span>
                      </button>
                    </div>
                    <span className="absolute top-3 left-3 px-2 py-0.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold rounded-md">
                      {book.genre}
                    </span>
                    <span className="absolute top-3 right-3 px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full shadow-sm">
                      Full Text
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-base leading-snug line-clamp-1" title={book.title}>
                        {book.title}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">by {book.author}</p>
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        {book.description || 'Complete digital chapters available to read online.'}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2">
                      <button
                        onClick={() => openBookReader(book)}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-sm transition flex items-center justify-center gap-2"
                      >
                        <span>📖</span>
                        <span>Read Book Online</span>
                      </button>
                      <div className="flex gap-2">
                        {book.status === 'available' ? (
                          <button
                            onClick={() => setBorrowModalBook(book)}
                            className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition"
                          >
                            📦 Borrow Physical
                          </button>
                        ) : (
                          <span className="flex-1 py-1.5 bg-slate-50 text-slate-400 text-[11px] font-medium text-center rounded-lg">
                            Physical: {book.status}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 1: Catalog & Physical Loans */}
        {activeTab === 'catalog' && (
          <div>
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 mb-8">
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    🔍
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by title, author, or ISBN..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-slate-400 hover:text-slate-600"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="All">All Share Types</option>
                    <option value="library_borrow">Public Library Loans</option>
                    <option value="p2p_exchange">P2P Member Swaps</option>
                  </select>

                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="All">All Statuses</option>
                    <option value="available">Available for Pickup</option>
                    <option value="borrowed">Currently Loaned Out</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pt-4 mt-3 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap mr-1">Genres:</span>
                {genres.map(g => (
                  <button
                    key={g}
                    onClick={() => setSelectedGenre(g)}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                      selectedGenre === g
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {books.map(book => (
                <div
                  key={book.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col group"
                >
                  <div className="relative h-60 bg-slate-100 flex items-center justify-center overflow-hidden">
                    <img
                      src={book.cover_url}
                      alt={book.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300';
                      }}
                    />
                    <span className="absolute top-3 left-3 px-2 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold rounded-md uppercase tracking-wider">
                      {book.condition}
                    </span>
                    <span className={`absolute top-3 right-3 px-2.5 py-1 text-[11px] font-bold rounded-full shadow-sm ${
                      book.type === 'library_borrow' ? 'bg-indigo-600 text-white' : 'bg-amber-600 text-white'
                    }`}>
                      {book.type === 'library_borrow' ? '🏛️ Library' : '🔄 Swap'}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-emerald-700">{book.genre}</span>
                        {book.isbn && <span className="text-[10px] text-slate-400">ISBN: {book.isbn.slice(-4)}</span>}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-1" title={book.title}>
                        {book.title}
                      </h3>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">by {book.author}</p>
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        {book.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                      <button
                        onClick={() => openBookReader(book)}
                        className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 transition flex items-center justify-center gap-1.5"
                      >
                        <span>📖</span>
                        <span>Read Online (Free)</span>
                      </button>

                      {book.status === 'available' ? (
                        book.type === 'library_borrow' ? (
                          <button
                            onClick={() => setBorrowModalBook(book)}
                            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2"
                          >
                            <span>📥</span>
                            <span>Borrow Physical Copy</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setExchangeModalBook(book)}
                            className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2"
                          >
                            <span>🔄</span>
                            <span>Propose P2P Swap</span>
                          </button>
                        )
                      ) : (
                        <div className="w-full py-2 bg-slate-100 text-slate-500 text-xs font-semibold rounded-xl text-center capitalize border border-slate-200">
                          ⏳ Loaned Out (Read Online Available)
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: P2P Book Swaps */}
        {activeTab === 'exchanges' && (
          <div>
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-6 text-white mb-8 shadow-sm">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-extrabold tracking-tight">Peer-to-Peer Book Exchange Hub</h2>
                <p className="text-amber-100 text-sm mt-2 leading-relaxed">
                  Swap books directly with your neighborhood readers without spending money! Propose a trade, hand over books at designated community drop-boxes, and earn reading karma credits.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <span>🔄</span> Books Currently Open for Swap
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {books.filter(b => b.type === 'p2p_exchange').map(book => (
                    <div key={book.id} className="bg-white p-4 rounded-xl border border-slate-200 flex gap-4 shadow-sm">
                      <img src={book.cover_url} className="w-20 h-28 object-cover rounded-lg shadow-sm" />
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">{book.genre}</span>
                          <h4 className="font-bold text-sm text-slate-900 mt-1 line-clamp-1">{book.title}</h4>
                          <p className="text-xs text-slate-500">by {book.author}</p>
                          <p className="text-[11px] text-slate-400 mt-1">Owner: {book.owner_name}</p>
                        </div>
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={() => openBookReader(book)}
                            className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                          >
                            Read
                          </button>
                          {book.status === 'available' ? (
                            <button
                              onClick={() => setExchangeModalBook(book)}
                              className="py-1 px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition"
                            >
                              Swap
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 capitalize font-medium">⏳ {book.status}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <span>📬</span> Your Swap Proposals
                </h3>
                <div className="space-y-4">
                  {myExchanges.length === 0 ? (
                    <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-500 text-xs">
                      No active swap proposals. Choose a book from the left to start a trade!
                    </div>
                  ) : (
                    myExchanges.map(ex => (
                      <div key={ex.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                            ex.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                            ex.status === 'accepted' ? 'bg-blue-100 text-blue-700' :
                            ex.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {ex.status}
                          </span>
                          <span className="text-slate-400 text-[10px]">{ex.created_at.slice(0, 10)}</span>
                        </div>
                        <div className="text-xs space-y-1">
                          <p className="font-semibold text-slate-800">
                            Requested: <span className="text-emerald-700">{ex.requested_book_title}</span>
                          </p>
                          <p className="font-semibold text-slate-800">
                            Offered: <span className="text-amber-700">{ex.offered_book_title}</span>
                          </p>
                          <p className="text-slate-500 text-[11px]">With: {ex.receiver_name}</p>
                        </div>

                        {currentUser && currentUser.id === ex.receiver_id && ex.status === 'pending' && (
                          <div className="flex gap-2 pt-2 border-t border-slate-100">
                            <button
                              onClick={() => handleRespondExchange(ex.id, 'accepted')}
                              className="flex-1 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                            >
                              Accept Swap
                            </button>
                            <button
                              onClick={() => handleRespondExchange(ex.id, 'rejected')}
                              className="flex-1 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                            >
                              Decline
                            </button>
                          </div>
                        )}

                        {ex.status === 'accepted' && (
                          <button
                            onClick={() => handleCompleteExchange(ex.id)}
                            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                          >
                            🤝 Confirm Handover & Complete (+5 Credits)
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: School Donations */}
        {activeTab === 'donations' && (
          <div>
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-6 text-white mb-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="max-w-xl">
                <span className="px-2.5 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold">Empower Local Education</span>
                <h2 className="text-2xl font-extrabold tracking-tight mt-2">School Book Donation Drives</h2>
                <p className="text-emerald-100 text-sm mt-1 leading-relaxed">
                  Support public school libraries and underprivileged students. Fulfil verified reading wishlists, donate unused textbooks or novels, and earn donor badges.
                </p>
              </div>
              <button
                onClick={() => setIsDonateModalOpen(true)}
                className="px-5 py-3 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl font-bold text-sm shadow-md transition whitespace-nowrap"
              >
                🎁 Pledge a Book Donation
              </button>
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span>🎯</span> Active School Library Wishlists
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {wishlists.map(w => (
                <div key={w.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        w.urgency === 'high' ? 'bg-rose-100 text-rose-700' :
                        w.urgency === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {w.urgency} Urgency
                      </span>
                      <span className="text-xs text-slate-400 font-medium">{w.grade_level}</span>
                    </div>
                    <h4 className="font-bold text-base text-slate-900 leading-snug">{w.book_title}</h4>
                    <p className="text-xs text-slate-600 mt-0.5">by {w.author || 'Various Authors'}</p>
                    <p className="text-xs text-emerald-700 font-semibold mt-1">🏫 {w.school_name}</p>
                    
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>Copies Received</span>
                        <span className="font-bold">{w.received_copies} / {w.target_copies}</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (w.received_copies / w.target_copies) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsDonateModalOpen(true)}
                    className="mt-5 w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl transition"
                  >
                    Donate This Book
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: My Activity */}
        {activeTab === 'my_activity' && (
          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <span>📖</span> My Currently Borrowed Physical Books
              </h3>
              {myBorrows.filter(b => b.status === 'active').length === 0 ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
                  You have no active physical book loans. Browse the catalog to borrow one or read online in the Reading Room!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myBorrows.filter(b => b.status === 'active').map(borrow => (
                    <div key={borrow.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex gap-4">
                      <img src={borrow.cover_url} className="w-20 h-28 object-cover rounded-xl shadow-sm" />
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              Due: {borrow.due_date.slice(0, 10)}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 text-sm mt-1">{borrow.book_title}</h4>
                          <p className="text-xs text-slate-500">by {borrow.book_author}</p>
                          <div className="mt-2 p-2 bg-slate-50 rounded-lg border border-slate-200 inline-block">
                            <p className="text-[10px] text-slate-500">Pickup / Verification Code:</p>
                            <p className="text-xs font-mono font-bold text-indigo-700">{borrow.pickup_code}</p>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => openBookReader({ id: borrow.book_id, title: borrow.book_title, author: borrow.book_author, cover_url: borrow.cover_url })}
                            className="py-1.5 px-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200"
                          >
                            Read Online
                          </button>
                          <button
                            onClick={() => handleReturn(borrow.id)}
                            className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition"
                          >
                            Mark Returned (+2 Credits)
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: School Librarian Portal */}
        {activeTab === 'librarian_portal' && currentUser?.role === 'librarian' && (
          <div className="space-y-8">
            <div className="bg-purple-900 rounded-2xl p-6 text-white shadow-sm flex items-center justify-between">
              <div>
                <span className="px-2.5 py-1 bg-white/20 rounded-full text-xs font-semibold">Institutional Dashboard</span>
                <h2 className="text-2xl font-extrabold tracking-tight mt-2">{currentUser.institution || currentUser.name}</h2>
                <p className="text-purple-200 text-sm mt-1">Manage school book donations, verify incoming inventory, and track library assets.</p>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <span>📦</span> Incoming Community Book Donations (Requires Verification)
              </h3>
              {schoolDonations.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">
                  No pending book donations for your school right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {schoolDonations.map(d => (
                    <div key={d.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            d.status === 'verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {d.status}
                          </span>
                          <span className="text-xs text-slate-400">Qty: {d.quantity}</span>
                        </div>
                        <h4 className="font-bold text-base text-slate-900">{d.book_title}</h4>
                        <p className="text-xs text-slate-600">by {d.author}</p>
                        <p className="text-xs text-purple-700 font-medium mt-1">Donor: {d.donor_name}</p>
                        <p className="text-xs text-slate-500 mt-2">Condition: <span className="font-semibold">{d.condition}</span></p>
                      </div>

                      {d.status !== 'verified' ? (
                        <button
                          onClick={() => handleVerifyDonation(d.id)}
                          className="mt-4 w-full py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition"
                        >
                          Verify & Add to Catalog (+20 pts to donor)
                        </button>
                      ) : (
                        <div className="mt-4 py-2 bg-emerald-50 text-emerald-700 text-xs font-bold text-center rounded-xl">
                          ✓ Cataloged in School Library
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* System Admin Dashboard */}
        {activeTab === 'admin_dashboard' && currentUser?.role === 'admin' && (
          <div className="space-y-8">

            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-800 rounded-2xl p-7 text-white shadow-lg">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                Platform Administration
              </span>
              <h2 className="text-3xl font-extrabold mt-2">
                System Admin Dashboard
              </h2>
              <p className="text-indigo-200 text-sm mt-2">
                Manage users and monitor the Digital Public Library platform.
              </p>
            </div>

            {/* User Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  label: 'Total Users',
                  count: adminUsers.length,
                  color: 'indigo'
                },
                {
                  label: 'Readers',
                  count: adminUsers.filter(u => u.role === 'reader').length,
                  color: 'emerald'
                },
                {
                  label: 'Librarians',
                  count: adminUsers.filter(u => u.role === 'librarian').length,
                  color: 'purple'
                },
                {
                  label: 'Administrators',
                  count: adminUsers.filter(u => u.role === 'admin').length,
                  color: 'amber'
                }
              ].map(item => (
                <div
                  key={item.label}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
                >
                  <p className="text-sm font-medium text-slate-500">
                    {item.label}
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">
                    {item.count}
                  </p>
                </div>
              ))}
            </div>

            {/* User Management */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    User Management
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    View registered Readers, Librarians and Administrators.
                  </p>
                </div>

                <button
                  onClick={loadAdminUsers}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold"
                >
                  Refresh Users
                </button>
              </div>

              <div className="p-5">
                <input
                  type="text"
                  value={adminSearch}
                  onChange={e => setAdminSearch(e.target.value)}
                  placeholder="Search by name, email or role..."
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />

                {isLoadingAdminUsers ? (
                  <p className="text-center py-10 text-slate-500">
                    Loading registered users...
                  </p>
                ) : (
                  <div className="overflow-x-auto mt-5">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Name</th>
                          <th className="p-3">Email</th>
                          <th className="p-3">Role</th>
                          <th className="p-3">Institution</th>
                          <th className="p-3">Credits</th>
                          <th className="p-3">Account Status</th>
                          <th className="p-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {adminUsers
                          .filter(user => {
                            const query = adminSearch.toLowerCase();
                            return (
                              (user.name || '').toLowerCase().includes(query) ||
                              (user.email || '').toLowerCase().includes(query) ||
                              (user.role || '').toLowerCase().includes(query)
                            );
                          })
                          .map(user => (
                            <tr key={user.id} className="hover:bg-slate-50">
                              <td className="p-3">{user.id}</td>
                              <td className="p-3 font-semibold text-slate-900">
                                {user.name}
                              </td>
                              <td className="p-3 text-slate-600">
                                {user.email}
                              </td>
                              <td className="p-3">
                                <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold capitalize">
                                  {user.role}
                                </span>
                              </td>
                              <td className="p-3 text-slate-600">
                                {user.institution || '—'}
                              </td>
                              <td className="p-3">{user.credits ?? 0}</td>
                              <td className="p-3">
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                  user.account_status === 'frozen'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-green-100 text-green-700'
                                }`}>
                                  {user.account_status === 'frozen' ? 'Frozen' : 'Active'}
                                </span>
                              </td>

                              <td className="p-3">
                                {user.role !== 'admin' && (
                                  <button
                                    onClick={() => updateUserStatus(user.id, user.account_status)}
                                    className={`px-3 py-2 rounded-lg text-xs font-semibold text-white ${
                                      user.account_status === 'frozen'
                                        ? 'bg-green-600 hover:bg-green-700'
                                        : 'bg-red-600 hover:bg-red-700'
                                  }`}
                                >
                                  {user.account_status === 'frozen' ? 'Unfreeze' : 'Freeze'}
                                </button>
                              )}
                            </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>

                    {adminUsers.length === 0 && (
                      <p className="text-center py-8 text-slate-500">
                        No registered users found.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        
      </main>

      {/* ============================================================ */}
      {/* 📖 FULL DIGITAL BOOK READER MODAL / READING ROOM VIEWER */}
      {/* ============================================================ */}
      {readingBook && (
        <div className={`fixed inset-0 z-50 flex flex-col ${
          readerTheme === 'light' ? 'bg-white text-slate-900' :
          readerTheme === 'sepia' ? 'bg-[#fbf0d9] text-[#5f4b32]' :
          'bg-[#0f172a] text-[#e2e8f0]'
        }`}>
          {/* Top Reader Controls Header */}
          <div className={`px-4 sm:px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
            readerTheme === 'light' ? 'bg-slate-50 border-slate-200' :
            readerTheme === 'sepia' ? 'bg-[#f4e4c1] border-[#e8d2a6]' :
            'bg-[#1e293b] border-slate-800'
          }`}>
            {/* Book Info */}
            <div className="flex items-center gap-3">
              <button
                onClick={closeBookReader}
                className={`p-2 rounded-xl transition ${
                  readerTheme === 'dark' ? 'hover:bg-slate-700 text-slate-300' : 'hover:bg-slate-200 text-slate-700'
                }`}
                title="Exit Reader"
              >
                ← Exit
              </button>
              <div>
                <h3 className="text-sm font-bold leading-tight">{readingBook.title}</h3>
                <p className="text-[11px] opacity-75">by {readingBook.author}</p>
              </div>
            </div>

            {/* Chapter Selector Dropdown */}
            {readerData && readerData.chapters && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold opacity-75 hidden sm:inline">Chapter:</span>
                <select
                  value={currentChapterIndex}
                  onChange={(e) => {
                    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                    setIsSpeaking(false);
                    setCurrentChapterIndex(parseInt(e.target.value));
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold focus:outline-none ${
                    readerTheme === 'dark'
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'bg-white text-slate-900 border border-slate-300'
                  }`}
                >
                  {readerData.chapters.map((ch, idx) => (
                    <option key={ch.id || idx} value={idx}>
                      {ch.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Reader Settings: Themes, Font Size, Audio, Bookmark */}
            <div className="flex items-center gap-2">
              {/* Text-To-Speech Audio Narration */}
              <button
                onClick={toggleSpeechNarration}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  isSpeaking
                    ? 'bg-rose-600 text-white animate-pulse'
                    : readerTheme === 'dark' ? 'bg-slate-800 text-emerald-400 border border-slate-700' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                }`}
                title="Listen to this chapter"
              >
                <span>{isSpeaking ? '⏹️ Stop Voice' : '🔊 Read Aloud'}</span>
              </button>

              {/* Theme Buttons */}
              <div className="flex items-center rounded-xl overflow-hidden border border-slate-300/40 p-0.5">
                <button
                  onClick={() => setReaderTheme('light')}
                  className={`px-2 py-1 text-xs font-bold ${readerTheme === 'light' ? 'bg-white text-slate-900 shadow-sm rounded-lg' : 'opacity-60'}`}
                  title="Day Mode (Light)"
                >
                  ☀️
                </button>
                <button
                  onClick={() => setReaderTheme('sepia')}
                  className={`px-2 py-1 text-xs font-bold ${readerTheme === 'sepia' ? 'bg-[#ebd6ad] text-[#5f4b32] shadow-sm rounded-lg' : 'opacity-60'}`}
                  title="Sepia Mode (Warm Paper)"
                >
                  📜
                </button>
                <button
                  onClick={() => setReaderTheme('dark')}
                  className={`px-2 py-1 text-xs font-bold ${readerTheme === 'dark' ? 'bg-slate-900 text-white shadow-sm rounded-lg' : 'opacity-60'}`}
                  title="Night Mode (Dark)"
                >
                  🌙
                </button>
              </div>

              {/* Font Size Controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setReaderFontSize(Math.max(14, readerFontSize - 2))}
                  className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-xs ${
                    readerTheme === 'dark' ? 'bg-slate-800 hover:bg-slate-700' : 'bg-black/5 hover:bg-black/10'
                  }`}
                  title="Smaller font"
                >
                  A-
                </button>
                <button
                  onClick={() => setReaderFontSize(Math.min(26, readerFontSize + 2))}
                  className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-xs ${
                    readerTheme === 'dark' ? 'bg-slate-800 hover:bg-slate-700' : 'bg-black/5 hover:bg-black/10'
                  }`}
                  title="Larger font"
                >
                  A+
                </button>
              </div>

              {/* Font Family Toggle */}
              <button
                onClick={() => setReaderFontFamily(readerFontFamily === 'serif' ? 'sans' : 'serif')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  readerTheme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-black/5 hover:bg-black/10 text-slate-700'
                }`}
                title="Toggle font style"
              >
                {readerFontFamily === 'serif' ? 'Serif' : 'Sans'}
              </button>

              {/* Bookmark Button */}
              <button
                onClick={saveBookmark}
                className={`p-1.5 rounded-lg text-sm transition ${
                  readerTheme === 'dark' ? 'hover:bg-slate-700 text-amber-400' : 'hover:bg-black/10 text-amber-600'
                }`}
                title="Bookmark current chapter"
              >
                🔖
              </button>
            </div>
          </div>

          {/* Reader Body Text Container */}
          <div className="flex-1 overflow-y-auto px-4 py-8 custom-scrollbar">
            <div className="max-w-2xl mx-auto">
              {isLoadingContent ? (
                <div className="text-center py-24">
                  <span className="text-4xl animate-bounce inline-block">📖</span>
                  <p className="mt-3 text-sm font-semibold opacity-75">Loading digital edition...</p>
                </div>
              ) : currentChapter ? (
                <div>
                  {/* Chapter Header */}
                  <div className="text-center mb-8 pb-6 border-b border-current/15">
                    <p className="text-xs uppercase tracking-widest font-bold opacity-60">
                      Public Digital Library Collection
                    </p>
                    <h2 className={`text-2xl sm:text-3xl font-extrabold mt-2 leading-tight ${readerFontFamily === 'serif' ? 'font-reader-serif' : 'font-reader-sans'}`}>
                      {currentChapter.title}
                    </h2>
                    <p className="text-xs mt-1 opacity-70">by {readingBook.author}</p>
                  </div>

                  {/* Chapter Content Paragraphs */}
                  <div
                    className={`leading-relaxed space-y-5 text-justify ${
                      readerFontFamily === 'serif' ? 'font-reader-serif' : 'font-reader-sans'
                    }`}
                    style={{ fontSize: `${readerFontSize}px`, lineHeight: 1.8 }}
                  >
                    {currentChapter.content.split('\n\n').map((para, i) => (
                      <p key={i} className="first-letter:text-2xl first-letter:font-bold">
                        {para}
                      </p>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-20">
                  <p className="text-sm opacity-75">No chapter text available.</p>
                </div>
              )}
            </div>
          </div>

          {/* Reader Footer Navigation */}
          {readerData && readerData.chapters && (
            <div className={`px-6 py-3 border-t flex items-center justify-between text-xs font-semibold ${
              readerTheme === 'light' ? 'bg-slate-50 border-slate-200' :
              readerTheme === 'sepia' ? 'bg-[#f4e4c1] border-[#e8d2a6]' :
              'bg-[#1e293b] border-slate-800'
            }`}>
              <button
                disabled={currentChapterIndex === 0}
                onClick={() => {
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                  setIsSpeaking(false);
                  setCurrentChapterIndex(Math.max(0, currentChapterIndex - 1));
                }}
                className={`px-4 py-2 rounded-xl transition ${
                  currentChapterIndex === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-black/10'
                }`}
              >
                ← Previous Chapter
              </button>

              <div className="text-center">
                <span>
                  Chapter {currentChapterIndex + 1} of {readerData.chapters.length}
                </span>
                <span className="opacity-60 ml-2">
                  ({Math.round(((currentChapterIndex + 1) / readerData.chapters.length) * 100)}%)
                </span>
              </div>

              <button
                disabled={currentChapterIndex >= readerData.chapters.length - 1}
                onClick={() => {
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                  setIsSpeaking(false);
                  setCurrentChapterIndex(Math.min(readerData.chapters.length - 1, currentChapterIndex + 1));
                }}
                className={`px-4 py-2 rounded-xl transition ${
                  currentChapterIndex >= readerData.chapters.length - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-black/10'
                }`}
              >
                Next Chapter →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Borrow Confirmation Modal */}
      {borrowModalBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-slate-900">Borrow Physical Copy</h3>
              <button onClick={() => setBorrowModalBook(null)} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
            </div>
            <div className="flex gap-4 mt-4 p-3 bg-slate-50 rounded-2xl">
              <img src={borrowModalBook.cover_url} className="w-16 h-24 object-cover rounded-xl" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm leading-snug">{borrowModalBook.title}</h4>
                <p className="text-xs text-slate-500">by {borrowModalBook.author}</p>
                <p className="text-xs text-emerald-700 font-semibold mt-1">📍 {borrowModalBook.location}</p>
              </div>
            </div>
            <div className="mt-4">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">Loan Duration</label>
              <div className="grid grid-cols-3 gap-2">
                {[7, 14, 21].map(days => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => handleBorrow(days)}
                    className="py-2.5 bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-800 text-xs font-bold rounded-xl transition"
                  >
                    {days} Days
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-4 text-center">
              A pickup verification OTP will be issued immediately. Show it at the drop point to collect your book.
            </p>
          </div>
        </div>
      )}

      {/* Exchange Proposal Modal */}
      {exchangeModalBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-slate-900">Propose P2P Book Swap</h3>
              <button onClick={() => setExchangeModalBook(null)} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Select one of your books to offer in exchange for <strong className="text-slate-800">{exchangeModalBook.title}</strong>:
            </p>
            <div className="mt-4 space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
              {books.filter(b => b.owner_id === currentUser.id && b.id !== exchangeModalBook.id).length === 0 ? (
                <div className="text-center p-4 bg-slate-50 rounded-xl text-xs text-slate-500">
                  You don't have any books listed to offer. Click "Share a Book" in the top bar to list one first!
                </div>
              ) : (
                books.filter(b => b.owner_id === currentUser.id && b.id !== exchangeModalBook.id).map(myBook => (
                  <div
                    key={myBook.id}
                    onClick={() => handleExchange(myBook.id)}
                    className="p-3 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 border border-slate-200 rounded-xl flex items-center gap-3 cursor-pointer transition"
                  >
                    <img src={myBook.cover_url} className="w-10 h-14 object-cover rounded-lg" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{myBook.title}</p>
                      <p className="text-[11px] text-slate-500">by {myBook.author}</p>
                    </div>
                    <span className="text-xs text-amber-600 font-bold">Offer This →</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Donate Modal */}
      {isDonateModalOpen && (
        <DonateModal
          currentUser={currentUser}
          users={users}
          onClose={() => setIsDonateModalOpen(false)}
          onSuccess={(msg) => {
            showToast(msg);
            triggerCelebration();
            setIsDonateModalOpen(false);
            loadStats();
            loadUserData();
          }}
        />
      )}

      {/* Add Book Modal with ISBN Lookup */}
      {isAddBookModalOpen && (
        <AddBookModal
          currentUser={currentUser}
          onClose={() => setIsAddBookModalOpen(false)}
          onSuccess={(msg) => {
            showToast(msg);
            triggerCelebration();
            setIsAddBookModalOpen(false);
            loadBooks();
            loadStats();
            loadUserData();
          }}
        />
      )}
    </div>
  );
}

// Subcomponent: Add Book Modal with ISBN Auto-Discovery
function AddBookModal({ currentUser, onClose, onSuccess }) {
  const [isbn, setIsbn] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('Classic Literature');
  const [condition, setCondition] = useState('Good');
  const [type, setType] = useState('p2p_exchange');
  const [location, setLocation] = useState('Indiranagar Community Circle');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const lookupISBN = async (inputIsbn) => {
    const code = inputIsbn || isbn;
    if (!code) return;
    setIsSearching(true);
    try {
      const res = await fetch(`/api/books/lookup/isbn/${code}`);
      const data = await res.json();
      if (data.found) {
        setTitle(data.title || '');
        setAuthor(data.author || '');
        setGenre(data.genre || 'Fiction');
        setCoverUrl(data.cover_url || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const sampleISBNs = [
    { label: 'The Hobbit', isbn: '9780547928227' },
    { label: 'Pride and Prejudice', isbn: '9780141439518' },
    { label: 'Clean Code', isbn: '9780132350884' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !author) return;

    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isbn,
          title,
          author,
          genre,
          condition,
          type,
          owner_id: currentUser.id,
          location,
          description,
          cover_url: coverUrl
        })
      });
      const data = await res.json();
      if (res.ok) {
        onSuccess('Book added to community catalog! Available to read and borrow.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">List a Book for Sharing</h3>
            <p className="text-xs text-slate-500">Auto-fetch metadata using ISBN or enter details manually.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
        </div>

        <div className="mt-4 p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
          <label className="text-xs font-bold text-emerald-900 block mb-1">⚡ Auto-Fetch by ISBN</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              placeholder="e.g. 9780141439518"
              className="flex-1 px-3 py-1.5 rounded-xl border border-emerald-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => lookupISBN(isbn)}
              disabled={isSearching}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
            >
              {isSearching ? 'Fetching...' : 'Lookup'}
            </button>
          </div>
          <div className="flex items-center gap-1.5 mt-2">
            <span className="text-[10px] text-emerald-800 font-semibold">Try sample:</span>
            {sampleISBNs.map(s => (
              <button
                key={s.isbn}
                type="button"
                onClick={() => {
                  setIsbn(s.isbn);
                  lookupISBN(s.isbn);
                }}
                className="text-[10px] underline text-emerald-700 hover:text-emerald-900"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Book Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Author *</label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Genre</label>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="New">New</option>
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Listing Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="p2p_exchange">P2P Member Swap</option>
                <option value="library_borrow">Public Library Loan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Physical Location / Pickup Spot</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Short Description</label>
            <textarea
              rows="2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What makes this book worth reading?"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
            ></textarea>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition"
          >
            Publish Book to Community (+5 Credits)
          </button>
        </form>
      </div>
    </div>
  );
}

// Subcomponent: Donate Modal
function DonateModal({ currentUser, users, onClose, onSuccess }) {
  const [schoolId, setSchoolId] = useState(users.find(u => u.role === 'librarian')?.id || 3);
  const [bookTitle, setBookTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('Children / Fiction');
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState('Like New');

  const schools = users.filter(u => u.role === 'librarian');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!bookTitle || !author) return;

    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donor_id: currentUser.id,
          school_id: schoolId,
          book_title: bookTitle,
          author,
          genre,
          quantity: parseInt(quantity),
          condition
        })
      });
      const data = await res.json();
      if (res.ok) {
        onSuccess(data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Pledge School Donation</h3>
            <p className="text-xs text-slate-500">Every book donated supports children's literacy.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Recipient School *</label>
            <select
              value={schoolId}
              onChange={(e) => setSchoolId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              {schools.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.institution})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Book Title *</label>
            <input
              type="text"
              required
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="e.g. Wings of Fire"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Author *</label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. A.P.J. Abdul Kalam"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Copies (Qty)</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Genre</label>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="New">New</option>
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition mt-2"
          >
            Submit Donation Pledge (+20 Credits on receipt)
          </button>
        </form>
      </div>
    </div>
  );
}

// Render Root — uses AppRoot which handles Google Auth gating
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<AppRoot />);
