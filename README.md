# CloudBid Arena

A gamified cloud provider & services auction portal for teaching cloud computing and security.

## Project Structure

- `backend/`: Node.js/Express + Socket.io server with Prisma ORM
- `frontend/`: Next.js 13+ app with TypeScript and Tailwind CSS

## Getting Started

### Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up your database (PostgreSQL) and update the `.env` file with your DATABASE_URL.

4. Generate Prisma client:
   ```bash
   npx prisma generate
   ```

5. Run the development server:
   ```bash
   npm run dev
   ```

### Frontend

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

## Features

- Real-time bidding with Socket.io
- AI-powered service recommendations (using Claude API)
- Team and session management
- Scoring and leaderboard
- Case study upload and processing

## Technologies

- Backend: Node.js, Express, Socket.io, PostgreSQL, Prisma
- Frontend: Next.js 13+, React, TypeScript, Tailwind CSS
- AI: Anthropic Claude API
- Database: PostgreSQL (via Supabase or self-hosted)
- Real-time: Socket.io
- Caching/Locks: Upstash Redis (planned)

## License

MIT