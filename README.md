# TOURIST RUSH — Biro Battle

A real mobile-friendly pixel-style multiplayer browser game for seven tourist-guide cocurriculum teams. Players scan the room QR, pick their biro, wait in a lobby, and race to escort tourists to star-marked destinations.

## Gameplay
- 7 teams: Biro Protokol dan Aktiviti, Biro Keselamatan dan Tugas Khas, Biro Multimedia dan Siaraya, Biro Peralatan dan Teknikal, Biro Makanan, Biro Hadiah dan Cenderahati, Majlis Tertinggi.
- Each participant controls their own character on a shared 11×10 map using touch buttons or arrow keys.
- Move onto a tourist (🧍), then move to any destination (⭐) to score 100 team points.
- Buildings block movement. Players have 120 seconds per round.
- Team leaderboard sums every player's points. All teams play simultaneously.
- Host creates a room, shares a QR code, starts and ends rounds, and can reset the room.
- Refresh polling every ~1.2 seconds; not Supabase Realtime subscriptions. Each player movement is sent to the server.

## Publish to Netlify (Git deployment required)
1. Create a free Supabase project at https://supabase.com/dashboard.
2. Open its SQL Editor and run the complete contents of `schema.sql`.
3. In Supabase Project Settings > API, copy **Project URL** and **service_role** secret key. NEVER put the service_role key in browser code or a public Git repository.
4. Upload this entire project folder to a **private or public GitHub repository**. Do not add secrets to Git.
5. In Netlify, choose **Add new project > Import an existing project**, select GitHub and your repo. Netlify detects `netlify.toml`; publish directory is `.` and functions are `netlify/functions`.
6. In Netlify **Site configuration > Environment variables**, create:
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = Supabase service_role key
   - `ADMIN_PASSWORD` = a strong admin password of your choice (you can use the password you requested, but change it before a public event)
7. Deploy/redeploy after saving variables. Open your Netlify site URL.
8. Click **HOST / ADMIN**, username `admin`, enter your ADMIN_PASSWORD. Click **CREATE NEW ROOM**. Share the generated QR code with participants.
9. Players scan, enter a nickname, choose a biro, join the lobby. Host presses **START ROUND**. The team with the most total points wins.

## Local development
Install Node.js 20+, then run `npm install` and `npx netlify dev`. Set environment variables in a local `.env` file (do not commit it).

## Security and event limitations
- Host password is checked server-side, never shipped in the HTML. The browser temporarily holds the password while the host tab is open; use HTTPS and a dedicated host device.
- Player identity uses a random per-player token, stored only in that browser session. This is a friendly-event MVP, not a cheat-proof tournament system.
- The server checks team names, room state, movement and walls. However, fast scripted movements and replaying API requests are not rate-limited. Add server-side movement throttling and session controls for prize competitions.
- Anyone with the QR code can join a room during lobby. Room codes are not secret. The host should monitor players and start once ready.
- Reset removes players and returns the room to lobby. Players must join again. The game cannot be restarted without reset.
- The host controls start/finish, but automatic expiry is evaluated when clients fetch state or move; room status remains 'playing' in the database until the host finishes or resets. Players see finished after 120 seconds.
- Scores are aggregated by summing player scores; teams with more players have an advantage by design.
- QR code rendering uses a public CDN. Internet access is needed for the QR generator, Netlify and Supabase.
- This is a lightweight shared-map pixel game, not a fully animated MMO. Positions are updated through polling, so other players may appear to jump between tiles.

## Files
- `index.html`: complete responsive game UI and pixel map
- `netlify/functions/api.mjs`: server API for rooms, host actions, player movement and scores
- `schema.sql`: Supabase database tables with RLS enabled and no public access policies
- `netlify.toml`: Netlify function and redirect configuration
- `package.json`: Supabase JavaScript SDK dependency
