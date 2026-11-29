# Stash

A single-user personal vault for notes, links, credentials, codes and personal bits, kept behind a passcode. Next.js on top of Neon Postgres.

## Run it

1. In `.env.local`, change `VAULT_PASSCODE` from the placeholder to your own passcode.
2. Create the database table (once):

   ```bash
   npm run db:setup
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

Open http://localhost:3000 and enter your passcode.
