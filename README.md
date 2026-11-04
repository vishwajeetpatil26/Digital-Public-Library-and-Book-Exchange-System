# 📚 Digital Public Library and Book Exchange System

An interactive web-based platform designed to connect community members and schools to manage book donations, borrowing, returns, and peer-to-peer (P2P) book exchange activities.

---

## 🌟 Key Features

1. **Integrated Book Catalog & Smart Discovery**:
   - Filter by genre, condition (New, Like New, Good, Fair), and share type (Public Library Loan vs. P2P Exchange).
   - Real-time search across titles, authors, and ISBNs.
   - **Auto-Fetch by ISBN**: Instant metadata fetching (Title, Author, Genre, Cover Image) via OpenLibrary API.

2. **Borrowing & Return Lifecycle**:
   - Digital loan reservation with custom durations (7, 14, 21 days).
   - Automated generation of a **Pickup / Handover Verification OTP code** (`OTP-XXXX`) for accountability.
   - One-click Return processing with automated inventory restoration.

3. **Peer-to-Peer (P2P) Book Exchange Hub**:
   - Propose direct 1-to-1 book swaps between community members.
   - Accept or decline swap requests with real-time status updates (`Pending`, `Accepted`, `Completed`).
   - Transfer of ownership upon completed handover.

4. **School Donation Drives & Wishlist Fulfillment**:
   - Schools publish urgent book wishlists categorized by grade level and priority.
   - Community donors can pledge single or batch book copies.
   - School librarians can verify received books and automatically index them into the public library catalog.

5. **Gamification & Green Impact Dashboard**:
   - **Book Credits & Reading Karma**: Earn credits by donating (+20), sharing (+5), and returning books on time (+2).
   - **Live Eco-Metrics**: Real-time counter of books circulated, trees preserved, and CO2 emissions averted.
   - **Multi-Persona Demo Switcher**: Instantly switch between Community Reader (Priya), Community Member (Rahul), and School Librarian (Greenwood High) to test all workflows.

---

## 🛠️ Technology Stack

- **Frontend**: Responsive Single-Page Application (React 18, Tailwind CSS, Lucide Icons, Canvas Confetti).
- **Backend**: Node.js & Express RESTful API.
- **Database**: Relational SQLite (`node:sqlite`) with foreign key constraints, pre-seeded realistic books, wishlists, and user profiles.
- **External Integrations**: OpenLibrary API for ISBN metadata resolution.

---

## 🚀 How to Run the Project

### Prerequisites
- Node.js (v18 or higher recommended; Node v22+ includes native SQLite support).

### Quick Start
Open a terminal in the project directory:

```bash
# Start the server (runs both backend API & serves the frontend)
node server/index.js
```

Then open your browser and navigate to:
👉 **`http://localhost:5000`**

---

## 📂 Project Structure

```
community-project/
├── server/
│   ├── index.js          # Express server entry point & static server
│   ├── database.js       # SQLite schema setup & realistic seed data
│   ├── library.db        # Persistent SQLite database file
│   ├── routes/
│   │   ├── books.js      # Book catalog, lookup, and creation APIs
│   │   ├── borrows.js    # Loan lifecycle and pickup OTP verification
│   │   ├── exchanges.js  # P2P book swap proposals and fulfillment
│   │   ├── donations.js  # School donation drives & wishlists
│   │   └── stats.js      # Impact stats & user persona profiles
│   └── public/
│       ├── index.html    # Web application layout & Tailwind setup
│       └── app.js        # React SPA with Catalog, Swaps, Donations, & Librarian Portal
├── package.json          # Root scripts
└── README.md             # Project documentation
```

---

## 🧪 Testing the User Flows

1. **Borrowing a Book**:
   - Switch persona to **Priya Sharma**.
   - In the **Catalog** tab, find "Pride and Prejudice" or "The Great Gatsby".
   - Click **Borrow Book (Free)**, choose 14 Days, and note the generated OTP code.
   - Go to **My Activity** to view the loan and mark it returned.
2. **Proposing a P2P Swap**:
   - Switch persona to **Rahul Verma**.
   - In **P2P Swaps**, find "To Kill a Mockingbird" (owned by Priya) and propose a swap with one of your listed books ("1984").
   - Switch back to Priya to accept the swap proposal!
3. **Pledging a Donation to a School**:
   - In **School Donations**, click **Pledge a Book Donation**.
   - Donate "Wings of Fire" to Greenwood Community High School.
   - Switch persona to **Greenwood Community High School** -> open the **Librarian Portal** tab -> click **Verify & Add to Catalog**!

