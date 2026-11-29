# CampusGuard

CampusGuard provides a student and teacher web portal for attendance.
GitHub Actions checks CampusGuard on every push and pull request.

## Run locally

Copy `.env.example` to `.env`, set the secrets, then run:

```sh
docker compose up --build
docker compose exec api npm run migrate
Checks
npm install
npm test
npm run lint

