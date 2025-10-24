from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

from .models import (
    FollowUpReason,
    PromptEvent,
    PromptType,
    QuestionRecord,
    Topic,
    TopicDepth,
    TranscriptTurn,
)
from .prompts import PromptBuilder


@dataclass
class InterviewState:
    """Mutable state backing the interview state machine."""

    topic_index: int = 0
    depth_index: int = 0
    follow_up_reason: Optional[FollowUpReason] = None
    follow_up_counts: Dict[FollowUpReason, int] = field(default_factory=dict)
    asked_questions: List[QuestionRecord] = field(default_factory=list)
    transcript: List[TranscriptTurn] = field(default_factory=list)
    last_prompt: Optional[QuestionRecord] = None
    completed: bool = False
    completion_announced: bool = False
    completion_event: Optional[PromptEvent] = None

    def current_topic(self, topics: List[Topic]) -> Optional[Topic]:
        if self.topic_index >= len(topics):
            return None
        return topics[self.topic_index]

    def current_depth(self, topics: List[Topic]) -> Optional[TopicDepth]:
        topic = self.current_topic(topics)
        if topic is None:
            return None
        if self.depth_index >= len(topic.depth_levels):
            return None
        return topic.depth_levels[self.depth_index]

    def register_followup(self, reason: FollowUpReason) -> int:
        count = self.follow_up_counts.get(reason, 0) + 1
        self.follow_up_counts[reason] = count
        self.follow_up_reason = reason
        return count

    def reset_followups(self) -> None:
        self.follow_up_reason = None
        self.follow_up_counts = {}

    def record_interviewer_turn(
        self,
        event: PromptEvent,
        topic: Optional[Topic],
        depth: Optional[TopicDepth],
    ) -> None:
        prompt_text = event.user_prompt or ""
        record = QuestionRecord(
            prompt=prompt_text,
            topic=topic.name if topic else None,
            depth=depth.level.value if depth else None,
            kind=event.kind,
        )
        self.asked_questions.append(record)
        self.last_prompt = record
        self.transcript.append(
            TranscriptTurn(
                role="interviewer",
                content=prompt_text,
                topic=record.topic,
                depth=record.depth,
            )
        )

    def record_candidate_turn(self, response: str) -> None:
        if self.last_prompt is None:
            raise RuntimeError("Cannot record a candidate response before a question has been asked.")
        self.transcript.append(
            TranscriptTurn(
                role="candidate",
                content=response,
                topic=self.last_prompt.topic,
                depth=self.last_prompt.depth,
            )
        )


class InterviewStateMachine:
    """Controls topic progression and follow-up logic for the interview."""

    def __init__(
        self,
        topics: List[Topic],
        prompt_builder: PromptBuilder,
        *,
        max_followups_per_level: int = 2,
    ) -> None:
        if not topics:
            raise ValueError("At least one topic must be provided to start an interview.")

        self._topics = topics
        self._prompt_builder = prompt_builder
        self._max_followups = max_followups_per_level
        self.state = InterviewState()

    @property
    def is_complete(self) -> bool:
        return self.state.completed

    def step(self, response: Optional[str] = None) -> PromptEvent:
        """Advance the interview state and produce the next prompt for the LLM."""

        if response is not None:
            self._consume_response(response)

        if self.is_complete:
            if not self.state.completion_announced:
                event = self._prompt_builder.build_completion_prompt(self.state)
                self.state.record_interviewer_turn(event, None, None)
                self.state.completion_event = event
                self.state.completion_announced = True
                return event
            return self.state.completion_event  # type: ignore[return-value]

        prompt_text, kind, topic, depth, follow_reason = self._next_prompt_components()
        event = self._prompt_builder.build_prompt(
            self.state,
            prompt_text=prompt_text,
            kind=kind,
            topic=topic,
            depth=depth,
            follow_up_reason=follow_reason,
        )
        self.state.record_interviewer_turn(event, topic, depth)
        return event

    def _consume_response(self, response: str) -> None:
        if self.state.completion_announced:
            # Transcript still tracks the answer, but no further evaluation is required.
            self.state.record_candidate_turn(response)
            return

        if self.state.last_prompt is None:
            raise RuntimeError("Received a candidate response before issuing any prompt.")

        current_topic = self.state.current_topic(self._topics)
        current_depth = self.state.current_depth(self._topics)

        self.state.record_candidate_turn(response)

        if current_topic is None or current_depth is None:
            return

        reason = current_depth.evaluate_response(response)
        if reason is None:
            self.state.reset_followups()
            self._advance_depth(current_topic)
            return

        attempt = self.state.register_followup(reason)
        if attempt >= min(self._max_followups, current_depth.max_followups):
            self.state.reset_followups()
            self._advance_depth(current_topic)
            return

    def _advance_depth(self, topic: Topic) -> None:
        self.state.depth_index += 1
        if topic.is_complete(self.state.depth_index):
            self.state.topic_index += 1
            self.state.depth_index = 0
            if self.state.topic_index >= len(self._topics):
                self.state.completed = True

    def _next_prompt_components(self) -> Tuple[str, PromptType, Topic, TopicDepth, Optional[FollowUpReason]]:
        topic = self.state.current_topic(self._topics)
        depth = self.state.current_depth(self._topics)
        if topic is None or depth is None:
            raise RuntimeError("Attempted to build a prompt after topics were exhausted without completion.")

        if self.state.follow_up_reason is not None:
            reason = self.state.follow_up_reason
            follow_up = depth.select_follow_up(reason)
            if follow_up is not None:
                prompt_text = follow_up.render(topic=topic, depth=depth, context=self._prompt_builder.context)
            else:
                prompt_text = self._default_follow_up(topic, depth, reason)
            prompt_kind = self._map_reason_to_prompt_type(reason)
            return prompt_text, prompt_kind, topic, depth, reason

        return depth.question, PromptType.QUESTION, topic, depth, None

    @staticmethod
    def _map_reason_to_prompt_type(reason: FollowUpReason) -> PromptType:
        if reason == FollowUpReason.NO_RESPONSE:
            return PromptType.NO_RESPONSE
        if reason == FollowUpReason.AMBIGUOUS:
            return PromptType.CLARIFICATION
        return PromptType.FOLLOW_UP

    def _default_follow_up(self, topic: Topic, depth: TopicDepth, reason: FollowUpReason) -> str:
        candidate = self._prompt_builder.context.candidate_name
        if reason == FollowUpReason.NO_RESPONSE:
            return (
                f"{candidate}, I didn't catch a response. Could you share your approach to {topic.name.lower()}? "
                f"Specifically, {depth.question}"
            )
        if reason == FollowUpReason.AMBIGUOUS:
            return (
                f"Thanks {candidate}. Could you clarify your answer regarding {topic.name.lower()}? "
                f"I'm especially interested in: {depth.question}"
            )
        return f"Could you elaborate further on {topic.name.lower()}?"
