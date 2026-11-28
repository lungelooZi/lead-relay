# Lead Follow-Up

A CRM for small service businesses that turn inbound enquiries into booked appointments. The first milestone covers enquiry intake, lead selection, stage changes and pipeline views. All included customer records are fictional.

## Run Day 1

Run `docker compose up --build`, then open http://127.0.0.1:5173. Compose starts React/Vite, FastAPI and PostgreSQL. The demo is for local use.

To develop without Docker, use Python 3.12 and Node 22 or newer. In one terminal, enter `api`, install `requirements.txt` in a virtual environment, enable the optional `SEED_DEMO=1` environment variable, then run `python -m uvicorn main:app`. The API defaults to a local SQLite file. In a second terminal, enter `web`, run `npm ci` and `npm run dev`.

## Try it

Open Thandi’s seeded enquiry or create your own. Update its stage, then look for it in the matching Pipeline column. Reload to check that the change persisted.

## Roadmap

1. Lead intake, workspace and pipeline
2. LangGraph next-action selection
3. Timed follow-up queue and retry-safe automation
4. Human approvals and simulated customer replies
5. Booking and slot availability
6. Reusable business templates
7. End-to-end tests and portfolio release
