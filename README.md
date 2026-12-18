# World Wave Music Distribution & Submission

A mobile-friendly artist portal for free registration and free music submissions.

## Current features
- Artist registration and email/password login through Supabase Auth.
- Artist profile management.
- Music submission with private audio and artwork uploads.
- Submission statuses: submitted, in review, approved, rejected and distributed.
- Royalty statements in ZAR with database-generated 70% artist / 30% World Wave shares.
- Artist payout requests.
- Private administrator workspace for artist management, submission review, royalty statements and payout status updates.
- Installable PWA shell for supported mobile browsers.

## Technology
- Static frontend hosted by GitHub Pages.
- Supabase Auth, Postgres with row-level security, and private Supabase Storage.
- Supabase publishable key only in `config.js`. Never put a service-role or secret key in browser files.

## Supabase project
The frontend is configured for the World Wave Supabase project. Storage bucket: `world-wave-music` (private; 50 MB limit).

The database foundation and artist/admin RLS policies are managed in Supabase. The 70/30 share is calculated by generated database columns from the recorded distributable royalty amount.

## Publish with GitHub Pages
1. Open the repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/ (root)**, then Save.
4. Wait for GitHub Pages to publish. The site will be available at:
   https://fullgospelbethelfamily.github.io/world-wave-music-distribution/

## Create the first administrator
1. Register a normal artist account on the website using the email address that should become the World Wave administrator.
2. Confirm the email if Supabase asks for confirmation, then log in once.
3. In the Supabase SQL Editor for project `dkhhpqabwnytjhmajpmy`, run the following after replacing the email with the administrator's exact login email:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = lower('YOUR-ADMIN-EMAIL');
```

4. Sign out of the website and sign in again. The refreshed secure app metadata claim will reveal the administrator workspace.
5. Keep administrator access limited to trusted people. Do not use editable user profile metadata to assign administrator rights.

## Important launch checklist
- Confirm the administrator account and test it with a separate artist account.
- Test a small audio upload and confirm that the private bucket only allows authenticated owner/admin access.
- Agree and sign the complete artist distribution agreement before distributing any release. The 70/30 split is applied to distributable royalties recorded in the portal; it is not a promise of a fixed streaming payout.
- Configure the Supabase Auth email template and allowed redirect URLs for the final GitHub Pages URL.
- Review applicable music rights, licensing, tax, privacy and payout requirements before public launch.

## Repository files
- `index.html` — public website and account interface
- `styles.css` — responsive styling
- `app.js` — Supabase authentication and dashboard logic
- `config.js` — public Supabase URL and publishable key
- `manifest.webmanifest` and `service-worker.js` — PWA support
