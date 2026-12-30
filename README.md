# The Mystery Game

A React + Vite frontend and FastAPI backend in one repository.

## Project structure

- `frontend/` — React/Vite application
- `backend/` — FastAPI application and mystery data

## Run locally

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

If your package manager uses pnpm, you can instead run `pnpm install` and `pnpm dev`.

The local frontend API URL is configured in `frontend/.env` using `VITE_API_BASE_URL`.
For a deployed frontend, set that variable to the public HTTPS URL of the deployed backend.

## Notes

- Do not commit `.env` files or virtual environments.
- The backend loads `mysteries.json` relative to `main.py`.
- The backend currently uses in-memory room storage; rooms are lost when the server restarts.
