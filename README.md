# TechQuiz Pro

An interactive full-stack computer science quiz application covering **HTML & CSS**, **JavaScript**, **Database**, **Linux**, **Cyber Security**, and **Computer Fundamentals**, featuring timed quizzes, user accounts, quiz history, global leaderboard, and printable completion certificates.

## Live Demo (GitHub Pages)

- **GitHub Pages:** https://monalisasjana37-art.github.io/quiz_application_final/

> When hosted statically on GitHub Pages (or opened without the backend running), authentication, quiz history, and leaderboard automatically use browser `localStorage` so every feature works out of the box.

## Project Structure

- `index.html` — Root entry redirect for static hosting / GitHub Pages
- `frontend/` — Static HTML, CSS, and JavaScript application
  - `frontend/html/` — Pages (`index.html`, `login.html`, `register.html`, `category.html`, `quiz.html`, `result.html`, `history.html`, `certificate.html`)
  - `frontend/css/` — Stylesheets
  - `frontend/js/` — Quiz logic, question bank (`data.js`), and API/local fallback (`auth.js`)
- `backend/` — Optional Node.js + Express + MongoDB REST API for persistent multi-device accounts, history, and global leaderboard

## Running Locally with Backend

```bash
cd backend
npm install
# Create backend/.env with PORT, MONGODB_URI, and JWT_SECRET
npm run dev
```

Then serve the project root or `frontend/` over HTTP (e.g., `http://localhost:5500/frontend/html/index.html`).
