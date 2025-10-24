from __future__ import annotations

from typing import Dict, Iterable, Optional, TYPE_CHECKING

from .models import (
    FollowUpReason,
    InterviewContext,
    PromptEvent,
    PromptType,
    Topic,
    TopicDepth,
)

if TYPE_CHECKING:  # pragma: no cover - used for type hints only
    from .models import TranscriptTurn
    from .state_machine import InterviewState

BASE_SYSTEM_PROMPT = (
    "You are Gemini, an expert technical interviewer representing {organisation}.\n"
    "You are speaking with {candidate}, a candidate for the {role} role.\n"
    "Leverage the conversation memory to stay context-aware:\n"
    "{memory}\n"
    "Guidelines:\n"
    "- Ask one question at a time and wait for the candidate's response.\n"
    "- Use follow-up prompts when answers are missing detail or are unclear.\n"
    "- Reference prior answers when it helps build rapport.\n"
    "- Maintain a professional and encouraging tone."
)


class PromptBuilder:
    """Factory that produces consistently formatted prompts for the LLM."""

    def __init__(
        self,
        context: InterviewContext,
        *,
        base_system_template: str = BASE_SYSTEM_PROMPT,
        memory_turns: int = 6,
    ) -> None:
        self._context = context
        self._base_system_template = base_system_template
        self._memory_turns = memory_turns

    @property
    def context(self) -> InterviewContext:
        """Expose the interview context for downstream consumers."""

        return self._context

    def build_prompt(
        self,
        state: "InterviewState",
        *,
        prompt_text: Optional[str],
        kind: PromptType,
        topic: Optional[Topic],
        depth: Optional[TopicDepth],
        follow_up_reason: Optional[FollowUpReason] = None,
        done: bool = False,
        metadata: Optional[Dict[str, str]] = None,
    ) -> PromptEvent:
        """Produce a prompt event ready to be dispatched to the LLM runner."""

        memory = self._render_memory(state.transcript)
        system_prompt = self._base_system_template.format(
            organisation=self._context.organisation,
            candidate=self._context.candidate_name,
            role=self._context.role,
            memory=memory,
        )

        resolved_metadata: Dict[str, str] = metadata.copy() if metadata else {}
        if topic is not None:
            resolved_metadata.setdefault("topic", topic.name)
        if depth is not None:
            resolved_metadata.setdefault("depth", depth.level.value)

        return PromptEvent(
            system_prompt=system_prompt,
            user_prompt=prompt_text,
            kind=kind,
            topic=topic.name if topic else None,
            depth=depth.level.value if depth else None,
            follow_up_reason=follow_up_reason,
            done=done,
            metadata=resolved_metadata,
        )

    def build_completion_prompt(self, state: "InterviewState", *, final_statement: Optional[str] = None) -> PromptEvent:
        """Craft a closing prompt summarising the end of the interview."""

        closing_text = final_statement or (
            f"Thank you {self._context.candidate_name}. "
            f"This concludes the interview for the {self._context.role} role at {self._context.organisation}."
        )
        return self.build_prompt(
            state,
            prompt_text=closing_text,
            kind=PromptType.COMPLETE,
            topic=None,
            depth=None,
            follow_up_reason=None,
            done=True,
        )

    def _render_memory(self, transcript: Iterable["TranscriptTurn"]) -> str:
        """Render a short summary of the latest transcript turns."""

        turns = list(transcript)
        if not turns:
            return "(no prior conversation yet)"
        recent = turns[-self._memory_turns :]
        rendered = []
        for turn in recent:
            topic = turn.topic or "general"
            depth = turn.depth or "n/a"
            role = turn.role.capitalize()
            rendered.append(f"- {role} [{topic} | {depth}]: {turn.content}")
        return "\n".join(rendered)

