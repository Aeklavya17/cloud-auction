# CloudBid Arena

A gamified cloud provider & services auction portal for teaching cloud computing and security.

## Project Structure

- `backend/` runs Express, Socket.IO, and Firebase Admin on Node.js 22.
- `frontend/` runs Next.js with TypeScript and Tailwind CSS.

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

3. Enable Cloud Firestore in your Firebase project. Set `FIREBASE_SERVICE_ACCOUNT_JSON` in `backend/.env` to the service account JSON, or set `FIREBASE_SERVICE_ACCOUNT_PATH` to a local credentials file.

4. Run the development server:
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

## Production deployment

### Vercel Docker backend

Vercel runs this image on its beta Container runtime. The backend can sleep between classes. Firestore stores countdown deadlines and pending sales. While the auction page is open, it syncs live state over HTTP so browsers on different Vercel instances see the same bids and results. Socket.IO delivers immediate events when clients share an instance. If the container stops during final call, the next live-state read settles the overdue sale transactionally. Vercel can close WebSocket connections at its function duration limit, so the app rejoins on reconnect. [Vercel Docker setup](https://vercel.com/changelog/deploy-a-container-from-a-plain-dockerfile) · [Vercel WebSocket behavior](https://vercel.com/kb/guide/real-time-chat-websockets)

1. Push the migration to the Git branch you want to deploy. In the Vercel dashboard, select **Add New → Project**, import the CloudBid Arena repository as a second project, set **Root Directory** to `backend`, and use the **Container** framework preset. `backend/vercel.json` selects this preset for the existing Dockerfile. Keep the frontend project rooted at `frontend`.
2. Set these variables in the backend project before deploying. Reuse the existing Firebase project to preserve Firestore data. Enter secrets in Vercel’s environment settings.

   | Backend variable | Value |
   | --- | --- |
   | `FIREBASE_SERVICE_ACCOUNT_JSON` | Full Firebase service account JSON |
   | `TEACHER_PIN` | The private instructor PIN |
   | `CORS_ORIGINS` | Exact frontend URL origins, comma-separated, with no trailing slash. Add the staging frontend origin for the smoke test. |
   | `PORT` | `5000` |
   | `GROQ_API_KEY` | Your existing Groq key if using the default AI provider |
   | `AI_PROVIDER`, `OPENROUTER_API_KEY` | Set `AI_PROVIDER=openrouter` and supply its key if using OpenRouter |

3. Deploy the backend and check that `https://your-backend.vercel.app/health` returns HTTP 200. Set the variables below for a staging frontend deployment, then rebuild the frontend because Next.js bundles these variables at build time. Use a backend domain that student browsers can reach.

   | Variable | Example |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://your-backend.vercel.app/api` |
   | `NEXT_PUBLIC_SOCKET_URL` | `https://your-backend.vercel.app` |

4. Between classes, host a fresh test auction in one browser and join as a student in another. Start an item, place a bid, refresh the student tab during final call, verify one sale and one balance deduction, and finish the auction to verify results.
5. Apply the backend URLs to the frontend’s **Production** environment and redeploy. Repeat the smoke test on the production URL. Once it passes, suspend the CloudBid Arena service on Render and disable its keep-alive monitor. For rollback, resume Render and restore the previous frontend deployment as a pair.

To verify the backend image locally with Docker running, use `docker build -t cloud-auction-backend ./backend`. To run it, use `docker run --rm --env-file backend/.env -e CORS_ORIGINS=http://localhost:3000 -e PORT=5000 -p 5000:5000 cloud-auction-backend`. For this command, supply `FIREBASE_SERVICE_ACCOUNT_JSON` on one line and set `TEACHER_PIN` in the env file. Quote-free values work with Docker’s `--env-file`.

## Features

Students join with the classroom session code, team name, and member names. The browser that registers the team keeps its private bidding credential and can reopen the auction without another sign-in. Use one bidding browser per team. The auction link can open the catalog in another browser, and bidding stays with the registered browser.

Deploy frontend and backend authentication changes together between classes. Start a fresh classroom session after this upgrade so every team gets a bidding credential at registration.

- Real-time bidding with Socket.io
- AI-powered service recommendations through Groq or OpenRouter
- Team and session management
- Scoring and leaderboard
- Case study upload and processing

## Technologies

- Backend: Node.js, Express, Socket.IO, Firebase Admin, and Cloud Firestore
- Frontend: Next.js, React, TypeScript, and Tailwind CSS
- AI: Groq and OpenRouter

## License

MIT
