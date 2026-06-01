# AI Writing Platform

An AI-assisted writing platform with Markdown editor, document management, and Claude-powered AI tools (polish, continue, summarize, generate titles).

## Architecture

```
ai-writing-platform/
├── backend/                 # Python FastAPI server
│   ├── main.py              # App entry + CORS
│   ├── auth.py              # JWT + password hashing
│   ├── database.py          # SQLite via SQLAlchemy
│   ├── models.py            # User / Document models
│   ├── schemas.py           # Pydantic request/response
│   ├── routers/
│   │   ├── auth.py          # /api/auth/*
│   │   ├── documents.py     # /api/documents/* CRUD
│   │   └── ai.py            # /api/ai/* Claude proxy
│   ├── requirements.txt
│   └── .env.example
├── frontend/                # React + Vite + Tailwind
│   ├── src/
│   │   ├── api.js           # Axios + JWT interceptor
│   │   ├── context/AuthContext.jsx
│   │   ├── components/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Layout.jsx
│   │   │   ├── DocumentList.jsx
│   │   │   ├── Editor.jsx
│   │   │   ├── Preview.jsx
│   │   │   └── AIPanel.jsx
│   │   └── pages/
│   │       ├── Home.jsx
│   │       └── EditorPage.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── README.md
```

## Features

- **User Auth**: Register, login, JWT-based session management
- **Document CRUD**: Create, edit, delete Markdown documents with auto-save
- **Split Editor**: Left (edit) / Right (rendered preview) split view
- **AI Tools** (powered by Claude API):
  - **Polish**: Improve grammar, clarity, and style
  - **Continue**: Continue writing in the same tone
  - **Summarize**: Generate a concise summary
  - **Titles**: Suggest 3 title options

## Prerequisites

- Python 3.10+
- Node.js 18+
- An Anthropic API key (from https://console.anthropic.com)

## Quick Start

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env: set your ANTHROPIC_API_KEY
nano .env

# Run server
python main.py
# Or: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Backend runs at **http://localhost:8000**

API docs at **http://localhost:8000/docs**

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run dev server
npm run dev
```

Frontend runs at **http://localhost:5173**

### 3. Open the App

Visit **http://localhost:5173** in your browser.

1. Register a new account
2. Create a new document
3. Write Markdown content
4. Use the AI Tools panel on the right:
   - Click **Polish**, **Continue**, **Summarize**, or **Titles**
   - Review the result in the modal
   - Click **Apply** to insert into your document

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | (required) | Your Anthropic API key |
| `CLAUDE_MODEL` | `claude-sonnet-4-6` | Claude model to use |
| `SECRET_KEY` | `dev-secret-key-...` | JWT signing key |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | Token expiry (24h) |
| `DATABASE_URL` | `sqlite:///./writing_platform.db` | SQLite path |

## API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login, get JWT |
| GET | `/api/auth/me` | Yes | Current user info |
| GET | `/api/documents/` | Yes | List user's documents |
| POST | `/api/documents/` | Yes | Create document |
| GET | `/api/documents/{id}` | Yes | Get document |
| PUT | `/api/documents/{id}` | Yes | Update document |
| DELETE | `/api/documents/{id}` | Yes | Delete document |
| POST | `/api/ai/operation` | Yes | Run AI operation |
| GET | `/api/health` | No | Health check |
