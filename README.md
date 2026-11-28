# Lead Relay

Lead Relay helps small service businesses track inbound enquiries, follow up with customers, and move leads toward a booking. The first demo uses a fictional cleaning business in Cape Town.

## What works today

- Capture a customer’s name, service, suburb, and enquiry.
- Review enquiries and recent activity in a three-panel workspace.
- Move leads through **New enquiry**, **Contacted**, **Follow-up due**, **Booked**, and **Closed**.
- See new enquiries and leads marked for follow-up in **Today**, or browse all stages in **Pipeline**.

## Where the AI fits

The planned LangGraph agent will read the enquiry, conversation history, and business rules before proposing a next action. It can ask for missing details, recommend a callback, propose an available slot, or hand the enquiry to a person. Customer-facing drafts will go to a teammate for review before simulated delivery. The backend will validate actions, prevent duplicate tasks when events are retried, and check booking availability.

For example, if Thandi asks for a deep clean in Bellville, the agent could draft a question about the number of bedrooms. A teammate reviews it, then a simulated customer reply gives the agent enough context to decide what to do next.

## Run locally

With Docker Compose installed, run:

```sh
git clone https://github.com/lungelooZi/lead-relay.git
cd lead-relay
docker compose up --build
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Compose starts the React frontend, FastAPI backend, and PostgreSQL database with fictional demo enquiries.

<details>
<summary>Run without Docker</summary>

Use Python 3.12 and Node.js 22 or newer. In one terminal, enter `api`, create and activate a virtual environment, install dependencies with `python -m pip install -r requirements.txt`, then run `python -m uvicorn main:app`. The API uses a local SQLite file by default. Set `SEED_DEMO=1` before starting the API to populate an empty database with sample leads.

In a second terminal, enter `web`, run `npm ci`, then run `npm run dev`.

</details>

**Try the Day 1 workflow.** Open Thandi’s enquiry or create one, change its stage, then find it in the matching **Pipeline** column. Reload to confirm the stage persisted.

## Seven-day roadmap

| Day | Milestone | Status |
| --- | --- | --- |
| 1 | Enquiry intake, lead workspace, and pipeline | Built |
| 2 | LangGraph agent that proposes the next action | Planned |
| 3 | Timed callbacks, overdue follow-ups, and retry-safe task creation | Planned |
| 4 | Human review of drafts and simulated customer replies | Planned |
| 5 | Availability checks and booking confirmation | Planned |
| 6 | Reusable cleaning and web design business templates | Planned |
| 7 | End-to-end tests, demo data, and portfolio release | Planned |
