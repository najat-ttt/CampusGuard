# CampusGuard

A location-aware attendance prototype with a React portal, Node API, and PostgreSQL/PostGIS.

## Run locally

Copy `.env.example` to `.env`, set the secrets, then run:

```sh
docker compose up --build
docker compose exec api npm run migrate
Checks
npm install
npm test
npm run lint
