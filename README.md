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

Use a dedicated free Supabase project. Apply schema.sql in the SQL editor. Create each login through Authentication > Users > Add user > Create new user with auto-confirm enabled. Grant family access using the commented update at the end of schema.sql, substituting the account email. Sign in again after granting membership. Disable public signups in Authentication settings. Only members can read and edit entries. For removal revoke membership and sessions. Already-issued access tokens can work until expiry.

Enable GitHub Pages from main, /docs. Set local environment variables SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to the project URL and browser publishable key. Never use a secret or service role key. Run npm ci --ignore-scripts and node build.mjs. Copy dist/index.html and dist/supabase.js into docs, commit and push main. The example workflow is optional for switching to Actions later. The hosted version refreshes once per minute while visible. Local SQLite and Supabase are independent.

Locations are optional free text. Opening a map link sends the location to Google Maps. Add a city or street address for more accurate results.

