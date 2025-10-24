from __future__ import annotations

from typing import Iterable, List

from interview.models import (
    DepthLevel,
    FollowUpPrompt,
    FollowUpReason,
    InterviewContext,
    PromptEvent,
    PromptType,
    Topic,
    TopicDepth,
)
from interview.pipeline import InterviewOrchestrator
from interview.prompts import PromptBuilder
from interview.state_machine import InterviewStateMachine


def _follow_ups() -> List[FollowUpPrompt]:
    return [
        FollowUpPrompt(
            reason=FollowUpReason.NO_RESPONSE,
            template=(
                "{candidate}, I'm still waiting to hear your thoughts on {topic}. "
                "Could you describe your approach to {question}?"
            ),
        ),
        FollowUpPrompt(
            reason=FollowUpReason.AMBIGUOUS,
            template=(
                "Thanks {candidate}. Could you expand on {question} so I understand your thinking for {topic}?"
            ),
        ),
    ]


def build_topics() -> List[Topic]:
    follow_ups = _follow_ups()
    return [
        Topic(
            name="System Design",
            summary="Designing scalable services",
            depth_levels=[
                TopicDepth(
                    level=DepthLevel.INTRODUCTORY,
                    question="How would you design a simple URL shortener service?",
                    success_keywords=["redirect", "database", "mapping"],
                    follow_ups=list(follow_ups),
                ),
                TopicDepth(
                    level=DepthLevel.EXPLORATORY,
                    question="How would you ensure high availability for that service?",
                    success_keywords=["replication", "load balancer", "failover"],
                    follow_ups=list(follow_ups),
                ),
            ],
            completion_statement="Thanks for sharing your system design approach!",
        ),
        Topic(
            name="Collaboration",
            summary="Teamwork and communication",
            depth_levels=[
                TopicDepth(
                    level=DepthLevel.INTRODUCTORY,
                    question="Tell me about a time you resolved a communication challenge within a team.",
                    success_keywords=["communication", "conflict", "team"],
                    follow_ups=list(follow_ups),
                ),
            ],
            completion_statement="Appreciate the collaboration insight!",
        ),
    ]


def build_machine(*, topics: Iterable[Topic] | None = None) -> InterviewStateMachine:
    topics = list(topics) if topics is not None else build_topics()
    context = InterviewContext(
        candidate_name="Jordan",
        role="Backend Engineer",
        organisation="Acme Corp",
    )
    builder = PromptBuilder(context)
    return InterviewStateMachine(topics, builder)


def test_topic_progression_through_depth_levels() -> None:
    machine = build_machine()

    first = machine.step()
    assert first.kind == PromptType.QUESTION
    assert "URL shortener" in (first.user_prompt or "")

    second = machine.step("I would map URLs in a database and handle redirects at the edge.")
    assert second.kind == PromptType.QUESTION
    assert "high availability" in (second.user_prompt or "")

    third = machine.step("Replication with load balancers keeps the service resilient.")
    assert third.kind == PromptType.QUESTION
    assert "communication challenge" in (third.user_prompt or "")

    closing = machine.step("Open communication helps resolve conflicts quickly.")
    assert closing.kind == PromptType.COMPLETE
    assert closing.done is True
    assert machine.is_complete
    assert machine.state.completion_announced is True


def test_no_response_follow_up_triggers_before_advancing() -> None:
    machine = build_machine()

    machine.step()  # initial question
    follow_up = machine.step("   ")

    assert follow_up.kind == PromptType.NO_RESPONSE
    assert follow_up.follow_up_reason == FollowUpReason.NO_RESPONSE
    assert machine.state.asked_questions[-1].kind == PromptType.NO_RESPONSE

    next_prompt = machine.step("I would store the mappings in a database and issue redirects.")
    assert next_prompt.kind == PromptType.QUESTION
    assert "high availability" in (next_prompt.user_prompt or "")


def test_ambiguous_answer_prompts_clarification() -> None:
    machine = build_machine()

    machine.step()  # initial question
    follow_up = machine.step("I'd handle it somehow.")

    assert follow_up.kind == PromptType.CLARIFICATION
    assert follow_up.follow_up_reason == FollowUpReason.AMBIGUOUS

    next_prompt = machine.step("I would use a database backed redirect service to manage mappings.")
    assert next_prompt.kind == PromptType.QUESTION
    assert "high availability" in (next_prompt.user_prompt or "")


def test_orchestrator_dispatches_prompts() -> None:
    topics = build_topics()
    context = InterviewContext(
        candidate_name="Riley",
        role="Platform Engineer",
        organisation="Globex",
    )
    builder = PromptBuilder(context)
    dispatched: List[PromptEvent] = []

    orchestrator = InterviewOrchestrator(
        topics,
        builder,
        audio_dispatch=dispatched.append,
    )

    first = orchestrator.start()
    assert dispatched[-1] is first

    second = orchestrator.handle_response(
        "I would use a database to map codes and redirect incoming requests."
    )
    assert dispatched[-1] is second
    assert second.kind == PromptType.QUESTION
