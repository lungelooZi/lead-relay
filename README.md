# Lead Relay

I'm building Lead Relay to help small service businesses keep track of enquiries and turn more of them into bookings. In appointment setting, I've seen how easy it is to miss a callback when you're working through a long list of leads. I wanted one place to see who needs a follow-up, what the customer asked for, and what should happen next.

I'm building this over seven days, with a feature I can demo at the end of each day. I started with a fictional cleaning business in Cape Town so I could build around a real workflow using sample data.

## Who I'm building it for

I'm starting with owner-operated service businesses and small appointment-setting teams. A setter needs to know who to call next and what was promised on the last call. The owner needs to see which enquiries are still open, which need attention, and which turned into bookings. For the first demo, I'm using a cleaning company that handles quote requests, callbacks, and booking confirmations.

## What I've built so far

On Day 1, I built the enquiry form, lead workspace, and pipeline. I can add a new enquiry, open the customer's message, and update their stage as it moves from **New enquiry** to **Booked** or **Closed**. The **Today** view brings new enquiries and leads marked for follow-up into one place. I also added search by name, service, or suburb, a stage filter, and a way to correct an enquiry without changing its pipeline stage.

On Day 2, I added a **Suggest next action** button to the lead workspace. My LangGraph workflow checks the enquiry, service, and stage against the cleaning demo's rules. It can draft a bedroom-count question, flag a callback request, hand an enquiry to a teammate for review, or show that a booked or closed enquiry needs no follow-up. This version uses rules and runs without a language model or API key.

I also added quote requests to the demo. If a customer asks how much a clean costs and includes the bedroom count, I get a quote review suggestion and a short reply I can use. If the bedroom count is missing, the assistant asks for it. When the customer asks for a call, I see that request first so I can follow up the way they asked.

## What I'm building next

I plan to add language-model interpretation and lead history to the assistant. That might mean asking a question, scheduling a callback, proposing an available slot, or handing the enquiry to a teammate.

For example, if Thandi asks for a deep clean in Bellville and leaves out the bedroom count, the agent can draft a short question. A teammate can edit, approve, or reject it. When a simulated reply comes in, the agent can pick up the conversation and decide what to do next. I'll use the backend to check slot availability and make sure retrying an event doesn't create duplicate tasks.

### How one enquiry would move through Lead Relay

| Step | What happens in the planned workflow |
| --- | --- |
| Capture the enquiry | Thandi asks for a Saturday deep clean in Bellville and prefers WhatsApp after 5 p.m. Her message and service details are saved on the lead. |
| Decide what to do next | The agent checks the cleaning template and spots that the bedroom count is missing. It drafts a question and records why it chose to ask. |
| Review the draft | A teammate checks the message and approves, edits, or rejects it. An approved draft can be delivered through the demo's simulated messaging flow. |
| Pick up the reply | Thandi says she has three bedrooms. The agent reads that reply alongside the original enquiry and proposes the next action. |
| Confirm the booking | Once Thandi confirms an available slot, the backend checks that it is still free, saves the booking, and updates the lead to **Booked**. |

### What the agent decides and what the backend checks

The agent will interpret customer messages and choose from a small set of actions. For example, it can turn “please call me tomorrow after 5” into a callback proposal. The backend will validate the date and time, record the task, and ensure that replaying the same enquiry doesn't create a second task. For messaging, I plan to save the draft and the review outcome so a teammate can see what happened on the lead. For bookings, the database will enforce slot availability when the booking is saved.

### How I'll reuse the workflow

I plan to put the services, qualification questions, business hours, and follow-up rules into a business template. A cleaning company might ask about bedrooms and property size. A web design agency might ask about project scope and the target launch date. I can use those two examples to check whether the same agent and CRM work when the business rules change.

## How the app is put together

| Layer | Technology | Role |
| --- | --- | --- |
| Workspace | React, TypeScript, Vite | Enquiry form, lead details, **Today** view, and pipeline. |
| API | Python, FastAPI | Validates enquiries and saves lead stage changes. |
| Data | SQLAlchemy, PostgreSQL, SQLite | PostgreSQL is configured for Docker Compose. SQLite supports a lighter local setup. |
| Assistant | LangGraph | Runs cleaning rules to suggest an action and explain why. |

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

**Try my Day 1 demo.** Open Thandi’s enquiry or create one, change its stage, then find it in the matching **Pipeline** column. Then search by suburb, open **Edit enquiry**, and correct a detail. Reload to confirm the stage and changes persisted.

**Try my Day 2 demo.** Open Thandi’s enquiry and click **Suggest next action** to see the bedroom-count draft. Edit the message to say “I have three bedrooms. Please call me after 5.” and run the assistant again to see the callback suggestion.

## Seven-day roadmap

| Day | Milestone | Status |
| --- | --- | --- |
| 1 | Enquiry intake, lead workspace, and pipeline | Built |
| 2 | LangGraph assistant that proposes the next action | Built |
| 3 | Timed callbacks, overdue follow-ups, and retry-safe task creation | Planned |
| 4 | Human review of drafts and simulated customer replies | Planned |
| 5 | Availability checks and booking confirmation | Planned |
| 6 | Reusable cleaning and web design business templates | Planned |
| 7 | End-to-end tests, demo data, and portfolio release | Planned |
