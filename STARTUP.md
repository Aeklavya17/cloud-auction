# CloudBid Arena - Quick Start Guide

## Prerequisites

- Node.js (v16 or higher)
- npm (v8 or higher)
- PostgreSQL database (for production) - for development we'll use mock data

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run install-all
   ```

## Environment Setup

### Backend (.env)
Create a `.env` file in the `backend` directory:
```
PORT=5000
DATABASE_URL="postgresql://postgres:password@localhost:5432/cloud_auction?schema=public"
```

### Frontend (.env.local)
Create a `.env.local` file in the `frontend` directory:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

## Development

To start both frontend and backend concurrently:
```bash
npm run dev
```

This will start:
- Backend: http://localhost:5000
- Frontend: http://localhost:3000

To start them separately:
- Backend: `npm run dev:backend`
- Frontend: `npm run dev:frontend`

## Features Implemented

### Backend
- Node.js/Express server with Socket.io for real-time communication
- REST API endpoints for sessions, teams, auction items, bidding, and scoring
- Mock data storage (replace with Prisma/PostgreSQL in production)
- Basic bidding logic with validation

### Frontend
- Next.js 13+ app with TypeScript and Tailwind CSS
- Authentication context for team/session management
- Auction page with live bidding interface
- Teacher, student, and admin dashboard pages
- Socket.io integration for real-time updates

## Next Steps

1. Connect to a real PostgreSQL database
2. Implement actual Prisma models and database queries
3. Add proper authentication (teacher/admin login)
4. Implement the AI recommendation layer (Claude API)
5. Add real-time timer functionality for auctions
6. Implement scoring and leaderboard logic
7. Add case study upload and processing
8. Deploy to production (Vercel for frontend, Render/Railway for backend)

## License

MIT