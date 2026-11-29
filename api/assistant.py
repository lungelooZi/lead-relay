import re
from typing import Literal, TypedDict

from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel

CleaningAction = Literal["ask_bedrooms", "propose_callback", "handoff", "no_action"]

CLEANING_SERVICES = {"deep cleaning", "move-out clean", "regular cleaning"}
BEDROOM_COUNT = re.compile(r"\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[- ]?\s*(?:bedrooms?|beds?)\b", re.IGNORECASE)
CALLBACK_REQUEST = re.compile(r"\b(?:call(?: me| us| back)|phone me|ring me|callback)\b", re.IGNORECASE)


class Suggestion(BaseModel):
    action: CleaningAction
    reason: str
    draft: str | None = None


class AssistantState(TypedDict):
    service: str
    message: str
    stage: str
    suggestion: Suggestion


def choose_action(state: AssistantState) -> CleaningAction:
    if state["stage"] in {"Booked", "Closed"}:
        return "no_action"
    if state["service"].strip().casefold() not in CLEANING_SERVICES:
        return "handoff"
    if not BEDROOM_COUNT.search(state["message"]):
        return "ask_bedrooms"
    if CALLBACK_REQUEST.search(state["message"]):
        return "propose_callback"
    return "handoff"


def ask_bedrooms(state: AssistantState):
    return {"suggestion": Suggestion(
        action="ask_bedrooms",
        reason="The cleaning enquiry does not include a bedroom count.",
        draft="Hi, thanks for getting in touch! How many bedrooms need cleaning?",
    )}


def propose_callback(state: AssistantState):
    return {"suggestion": Suggestion(
        action="propose_callback",
        reason="The enquiry mentions a phone call. Review the message to confirm the callback and the customer's preferred time.",
    )}


def handoff(state: AssistantState):
    return {"suggestion": Suggestion(
        action="handoff",
        reason="A teammate should review the enquiry and confirm the next step.",
    )}


def no_action(state: AssistantState):
    return {"suggestion": Suggestion(
        action="no_action",
        reason=f"This enquiry is already marked {state['stage'].lower()}.",
    )}


graph = StateGraph(AssistantState)
for node in (ask_bedrooms, propose_callback, handoff, no_action):
    graph.add_node(node)
    graph.add_edge(node.__name__, END)
graph.add_conditional_edges(START, choose_action)
assistant = graph.compile()
