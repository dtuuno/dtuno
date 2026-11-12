# unoOnlineDevOps
Uno rewrite for DevOps course.

## Setup

### Setting up .env
For a simple working setup, simply copy the .env.example file to .env

For production, please update the .env file with your own values. To generate a auth secret you can use openssl:
```bash
openssl rand -base64 32
```

### Running the project

Run the db in docker-compose:
```bash
docker-compose up -d db
cd dtuno
npm install
npm run db:sync
npm run dev
```

## SPA navigation and state

The app uses Next.js client-side navigation between `/`, `/lobbies`, `/lobbies/{lobbyId}`, and `/game/{lobbyId}`. The root layout keeps the authentication and application-state providers mounted while those routes change, so navigation does not reload the document.

`dtuno/src/app/state/appState.tsx` is the shared reducer-backed state manager for lobby lists, the current lobby, and the current game snapshot. Screens load and update that state through the existing API routes. The server remains authoritative for authentication, lobby membership, and UNO rules; Socket.IO events refresh the client view when lobby or game data changes.
