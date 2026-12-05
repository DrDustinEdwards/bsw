# CLAUDE.md - bsw

BioScience Writers' marketing site, https://bsw.dustin-edwards.workers.dev. Stack and layout are in README.md.

## Rules for this repo

- **Mockup.** bsw is a mockup. Keep its claims (stats, endorsements, turnaround, guarantee, pricing) consistent with each other and add no new factual claim; don't ask Dustin to settle its copy, prices or contacts.
- **Production.** Never deploy, tag, release or run production DDL from a session, except a table drop Dustin approved on a card with row counts; a merge deploys. Back up and restore D1 only with d1-dump.

## Commands

- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`.
