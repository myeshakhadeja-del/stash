# Stash

A single-user personal vault for notes, links, credentials, codes and personal bits, kept behind a passcode. Next.js on top of Neon Postgres.

## How it works

- **Quick Dump**: type a note, paste a link, or paste a screenshot (or attach a file) in the big box on the home screen. No title, folder or tag needed; it lands in the Unsorted Pile.
- **Buckets**: Unsorted Pile, School, Study, Ideas and Personal. Drag a card onto a bucket, or open the item and use "Move to", whenever you feel like sorting.
- **Don't Forget**: give an item a "Don't forget on" date and it shows in the strip at the top when it is due today or in the next 7 days, with one-click Snooze and Done.
- **Search** covers titles, content, tags, file names and bucket names.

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
