from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional


class DepthLevel(str, Enum):
    """Represents how deep the interviewer should probe within a topic."""

    INTRODUCTORY = "introductory"
    EXPLORATORY = "exploratory"
    DEEP_DIVE = "deep_dive"


class FollowUpReason(str, Enum):
    """Reasons that trigger a follow-up prompt from the interviewer."""

    NO_RESPONSE = "no_response"
    AMBIGUOUS = "ambiguous"
    POSITIVE_SIGNAL = "positive_signal"


class PromptType(str, Enum):
    """Classifies the type of prompt being produced for the LLM."""

    QUESTION = "question"
    FOLLOW_UP = "follow_up"
    CLARIFICATION = "clarification"
    NO_RESPONSE = "no_response"
    COMPLETE = "complete"


@dataclass(frozen=True)
class FollowUpPrompt:
    """Template used when the interviewer needs to follow up on an answer."""

    reason: FollowUpReason
    template: str

    def render(self, *, topic: "Topic", depth: "TopicDepth", context: "InterviewContext") -> str:
        """Render the template with the available context."""

        return self.template.format(
            topic=topic.name,
            topic_summary=topic.summary,
            question=depth.question,
            level=depth.level.value,
            candidate=context.candidate_name,
            role=context.role,
            organisation=context.organisation,
        )


@dataclass
class TopicDepth:
    """Represents a single question (depth level) within a topic."""

    level: DepthLevel
    question: str
    success_keywords: List[str]
    follow_ups: List[FollowUpPrompt] = field(default_factory=list)
    max_followups: int = 2

    def evaluate_response(self, response: str) -> Optional[FollowUpReason]:
        """Determine whether the candidate's response satisfies the depth criteria.

        Returns ``None`` when the answer is sufficient and the interview can advance.
        Otherwise returns the follow-up reason that should be used.
        """

        trimmed = response.strip()
        if not trimmed:
            return FollowUpReason.NO_RESPONSE

        if not self.success_keywords:
            return None

        lowered = trimmed.lower()
        for keyword in self.success_keywords:
            if keyword.lower() in lowered:
                return None
        return FollowUpReason.AMBIGUOUS

    def select_follow_up(self, reason: FollowUpReason) -> Optional[FollowUpPrompt]:
        """Return a follow-up template that matches the given reason, if any."""

        for follow_up in self.follow_ups:
            if follow_up.reason == reason:
                return follow_up
        return None


@dataclass
class Topic:
    """An interview topic that the interviewer should cover."""

    name: str
    summary: str
    depth_levels: List[TopicDepth]
    completion_statement: Optional[str] = None

    def is_complete(self, depth_index: int) -> bool:
        """Return True when all depth levels have been satisfied."""

        return depth_index >= len(self.depth_levels)


@dataclass(frozen=True)
class InterviewContext:
    """High-level information that personalises prompt generation."""

    candidate_name: str
    role: str
    organisation: str


@dataclass
class TranscriptTurn:
    """A single entry in the interview transcript."""

    role: str
    content: str
    topic: Optional[str] = None
    depth: Optional[str] = None


@dataclass
class QuestionRecord:
    """Tracks each question that has been asked during the interview."""

    prompt: str
    topic: Optional[str]
    depth: Optional[str]
    kind: PromptType


@dataclass
class PromptEvent:
    """Represents the instructions that will be sent to the LLM."""

    system_prompt: str
    user_prompt: Optional[str]
    kind: PromptType
    topic: Optional[str]
    depth: Optional[str]
    follow_up_reason: Optional[FollowUpReason] = None
    done: bool = False
    metadata: Dict[str, str] = field(default_factory=dict)
