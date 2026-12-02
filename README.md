# backTrack

**Think. Code. Compete.**

backTrack is a competitive programming and coding contest platform where participants can solve programming problems, compete in timed contests, submit solutions for automated evaluation, and track their performance.

## Features

- Participant and administrator dashboards
- Create, manage, publish, and schedule coding contests
- Problem statements with sample and hidden test cases
- Browser-based coding workspace
- Support for Java, C++, Python, and JavaScript
- Code execution and evaluation through Judge0
- Draft autosave and submission history
- Contest results, scoring, and leaderboards
- Legacy events and black-box coding challenges

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Framer Motion, Lucide React, Monaco Editor
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT
- **Code Execution:** Judge0 CE

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- MongoDB database (Atlas or local)
- Judge0 CE endpoint (for coding contest execution)

### 1. Clone the repository

```bash
git clone https://github.com/neha-nupur/backTrack.git
cd backTrack
```

### 2. Install dependencies

```bash
npm run setup
```

Or install separately:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure environment variables

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_strong_jwt_secret
JWT_EXPIRES_IN=8h
FRONTEND_URL=http://localhost:5173

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password

ENABLE_PARTICIPANT_SIGNUP=false

JUDGE0_API_URL=https://ce.judge0.com
# JUDGE0_API_KEY=your_judge0_api_key
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Use your own credentials and connection strings. Never commit `.env` files or expose secrets in frontend variables.

### 4. Run the application

From the project root:

```bash
npm run dev
```

Or run the applications in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

### 5. Open the application

| Service | URL |
|---|---|
| Landing page | `http://localhost:5173` |
| Participant login | `http://localhost:5173/login` |
| Participant signup | `http://localhost:5173/signup` |
| Admin login | `http://localhost:5173/admin/login` |
| Backend health | `http://localhost:5000/api/health` |

## How It Works

1. Administrators create contests, configure questions, test cases, schedules, and scoring.
2. Participants browse contests, register, and start when eligible.
3. Participants solve problems in the coding workspace and run sample tests.
4. Submitted solutions are evaluated against hidden test cases through Judge0.
5. Scores, verdicts, results, and leaderboard rankings are available to participants and administrators.

## Build

Build the frontend for production:

```bash
npm run build
```

Or:

```bash
npm --prefix frontend run build
```

## Security

- Keep database credentials, JWT secrets, admin passwords, and Judge0 API keys private.
- Hidden test cases are kept on the backend and are not exposed to participants.
- Contest timing, eligibility, scoring, and finalization are validated by the backend.

---

Built for developers who love to solve problems.
