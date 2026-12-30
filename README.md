# 🕵️ The Mystery Game

A multiplayer social deduction game where players investigate clues, analyze suspicious behavior, and work together to uncover the truth.

## 🎮 About the Game

The Mystery Game is designed for up to 10 players. Each player receives a hidden role, and players must use clues and strategic voting to identify the person who holds the truth.

## ✨ Features

- Multiplayer gameplay supporting up to 10 players.
- Three hidden roles: Holder, Helper, and Investigators.
- Secret word-based clue mechanism.
- Anonymous clue submissions.
- Multiple rounds of investigation and voting.
- Shortlisting and final voting to identify the Holder.
- Host-controlled game sessions.

## 🛠️ Tech Stack

**Frontend:** React.js, Vite, JavaScript, CSS

**Backend:** Python, FastAPI, REST APIs

## 📁 Project Structure

- `frontend/` — React and Vite application.
- `backend/` — FastAPI application and mystery data.

## 🚀 Run Locally

### Prerequisites
- Python
- Node.js and npm

### Backend (Windows PowerShell)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
py -m uvicorn main:app --reload
```

Backend runs at `http://127.0.0.1:8000`.

### Frontend (open a second terminal)

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open the local URL displayed in your terminal.

## 📝 Notes

- Do not commit `.env` files or virtual environments.
- The backend loads `mysteries.json` relative to `main.py`.
- Room data is currently stored in memory and is lost when the backend restarts.

## 👩‍💻 Author

GitHub: [rishikaagrawal826-bot](https://github.com/rishikaagrawal826-bot)
