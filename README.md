# World Wave Music Distribution & Streaming

An independently operated music platform for artists, record labels and listeners.

## Current artist portal features
- Artist registration and email/password login through Supabase Auth.
- Artist profile management.
- Single, EP and multi-track album submissions.
- Multiple MP3, WAV, FLAC and M4A audio files per release.
- Private audio and artwork uploads.
- Upload progress feedback for each track.
- Per-file upload limit: 150 MB (subject to the Supabase project and account limits).
- Release statuses: submitted, in review, approved, rejected and distributed.
- Monthly royalty statements in ZAR using the agreed 80% artist / 20% World Wave split.
- Minimum artist payout request: R250.
- Artist payout requests.
- Private administrator workspace for artist management, submission review, royalty statements and payout status updates.
- Installable PWA shell for supported mobile browsers.

## Important distribution status
World Wave is an independent music distribution business. The website currently provides artist registration, release submission, review and royalty administration. Delivery to Spotify, Apple Music, YouTube Music, TikTok, Facebook/Instagram and other digital services requires approved direct store agreements or an authorised delivery partner. Do not mark a release as externally delivered until the actual delivery has been confirmed.

## Royalty model
For external distribution, the database calculates:
- Artist: 80% of Net Distributable Receipts.
- World Wave: 20% of Net Distributable Receipts.

Net Distributable Receipts must reflect cleared revenue actually received, less documented and contractually permitted third-party charges, platform adjustments, refunds and applicable withholding. The 80/20 split must not be represented as a percentage of gross platform revenue before those deductions.

The minimum payout request is R250. Statements and payment processing are intended to be monthly, subject to cleared receipts and verified payment details.

Streaming royalties generated directly on the World Wave website are separate and require a separate streaming royalty policy.

## Technology
- Static frontend hosted by GitHub Pages.
- Supabase Auth, Postgres with row-level security, and private Supabase Storage.
- Supabase publishable key only in `config.js`. Never put a service-role or secret key in browser files.
- Supabase project: `dkhhpqabwnytjhmajpmy`.
- Storage bucket: `world-wave-music` (private; configured file limit 150 MB).

## Publish with GitHub Pages
1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/ (root)**, then Save.
4. Website: https://fullgospelbethelfamily.github.io/world-wave-music-distribution/

## Create or manage the first administrator
1. Register a normal artist account using the email address that should become the World Wave administrator.
2. Confirm the email if Supabase asks for confirmation, then log in once.
3. In the Supabase SQL Editor for project `dkhhpqabwnytjhmajpmy`, assign the administrator role to the exact email using secure `app_metadata` (not editable user profile metadata).
4. Sign out and sign in again so the refreshed claim is available.
5. Keep administrator access limited to trusted people.

## Launch checklist
- Test with a separate artist account.
- Test multi-track upload and private file access.
- Review the artist distribution agreement with a South African music lawyer.
- Secure approved digital music delivery partnerships before promising external store delivery.
- Configure Supabase Auth email templates and allowed redirect URLs for the final website.
- Confirm payment, tax, copyright, licensing and POPIA processes before public launch.

## Repository files
- `index.html` — public website and account interface
- `styles.css` — responsive styling
- `app.js` — Supabase authentication and dashboard logic
- `config.js` — public Supabase URL and publishable key
- `manifest.webmanifest` and `service-worker.js` — PWA support
