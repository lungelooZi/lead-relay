# Lead Relay

I'm building Lead Relay to help small service businesses keep track of enquiries and turn more of them into bookings. In appointment setting, I've seen how easy it is to miss a callback when you're working through a long list of leads. I wanted one place to see who needs a follow-up, what the customer asked for, and what should happen next.

I'm building this over seven days, with a feature I can demo at the end of each day. I started with a fictional cleaning business in Cape Town so I could build around a real workflow using sample data.

## What I've built so far

On Day 1, I built the enquiry form, lead workspace, and pipeline. I can add a new enquiry, open the customer's message, and update their stage as it moves from **New enquiry** to **Booked** or **Closed**. The **Today** view brings new enquiries and leads marked for follow-up into one place.

## What I'm building next

I'm adding an AI agent that reads each enquiry, checks the lead's history and the business rules, and suggests what to do next. That might mean asking a question, scheduling a callback, proposing an available slot, or handing the enquiry to a teammate.

For example, if Thandi asks for a deep clean in Bellville and leaves out the bedroom count, the agent can draft a short question. A teammate can edit, approve, or reject it. When a simulated reply comes in, the agent can pick up the conversation and decide what to do next. I'll use the backend to check slot availability and make sure retrying an event doesn't create duplicate tasks.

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

**Try my Day 1 demo.** Open Thandi’s enquiry or create one, change its stage, then find it in the matching **Pipeline** column. Reload to confirm the stage persisted.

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
