# Our family calendar

Run `node server.mjs` from this folder with Node 24. Open http://127.0.0.1:3000 and keep the process running. Run `node test.mjs` to test against a temporary database.

Choose a day to add plans or set all-day availability. Select an entry to edit or remove it. Use a distinct, consistent name per person. Times are shared wall-clock times without timezone conversion. Open calendars refresh every 15 seconds. Simultaneous edits use the last save.

## Share privately

On the host, create a local .env file with these settings, replacing the placeholder with a long random password.

    HOST=0.0.0.0
    FAMILY_PASSWORD=replace-me
    PORT=3000

Run `node --env-file=.env server.mjs`. Use the host's private VPN address on port 3000 with username `family` and the shared password. Restrict inbound traffic to the VPN using the host firewall. For an HTTPS reverse proxy on the same machine, omit HOST and proxy to 127.0.0.1:3000. Preserve the Authorization header. Never expose plain HTTP directly to the internet. Basic authentication needs encrypted transport.

Everyone with access can change any entry. Names are labels, not accounts. Stop the server before copying family.sqlite for backup. Set DB to an absolute path to store it elsewhere.

## GitHub Pages and Supabase

Use a dedicated free Supabase project. Apply schema.sql and then family-access.sql in the SQL editor. Create the first confirmed user in Authentication and insert their UUID into public.family_access with is_owner=true. Deploy create-family-user.ts as create-family-user with the appropriate site origin. It validates the bearer token with Auth and checks ownership before using admin privileges. Keep service keys server-side.

Choose Manage family to create sign-ins or add existing confirmed users. Give each person a unique password privately. Removing access preserves plans and the login account but blocks new database access. Previously loaded information may remain on the device. Participant names and availability are shared labels, independent of accounts.

Enable GitHub Pages from main, /docs. Set local environment variables SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to the project URL and browser publishable key. Never use a secret or service role key. Run npm ci --ignore-scripts and node build.mjs. Copy dist/index.html and dist/supabase.js into docs, commit and push main. The example workflow is optional for switching to Actions later. The hosted version refreshes once per minute while visible. Local SQLite and Supabase are independent.

Locations are optional free text. Opening a map link sends the location to Google Maps. Add a city or street address for more accurate results.

