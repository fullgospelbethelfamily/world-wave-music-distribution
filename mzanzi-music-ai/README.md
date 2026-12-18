# Mzanzi Music AI — first web build

A responsive South African AI music creation studio interface.

## Current working features
- Responsive mobile/desktop music creation interface.
- South African genre, language, vocal, mood, tempo and duration selectors.
- Prompt composer with example prompt and character counter.
- Live settings summary and prompt validation.
- Instrumental/vocal mode selection.
- Provider-ready prompt assembly in the browser.

## Not yet active
This version does not generate audio yet. A real generation backend, paid provider API credentials, provider approval for a customer-facing music-generation product, authentication, storage and billing must be configured before enabling generation. The interface intentionally does not pretend to create audio.

## Important provider restriction
ElevenLabs Music API is a possible engine candidate. API access requires a paid subscription. Its current Music Terms restrict model resale and creation/distribution of music libraries unless expressly authorised in writing. Obtain written confirmation that a customer-facing, multi-user music-generation website is permitted before integrating it. Do not use an individual API key for public generation without that approval.

References:
- https://elevenlabs.io/docs/api-reference/music/compose
- https://elevenlabs.io/music-terms

## Hosting
This folder is hosted as a subpage of the existing GitHub Pages repository:
https://fullgospelbethelfamily.github.io/world-wave-music-distribution/mzanzi-music-ai/
