# CLAUDE.md - bsw

BioScience Writers' marketing site, https://bsw.dustin-edwards.workers.dev. Stack and layout are in README.md.

## Rules for this repo

- **Production.** Never deploy, tag, release or run production DDL from a session, except a table drop Dustin approved on a card with row counts; a merge deploys. Back up and restore D1 only with d1-dump.

## Commands

- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`.
