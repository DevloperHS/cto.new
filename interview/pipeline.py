from __future__ import annotations

from typing import Callable, Iterable, List, Optional

from .models import PromptEvent, Topic
from .prompts import PromptBuilder
from .state_machine import InterviewStateMachine


class InterviewOrchestrator:
    """High-level service that orchestrates state transitions and prompt dispatching."""

    def __init__(
        self,
        topics: Iterable[Topic],
        prompt_builder: PromptBuilder,
        *,
        max_followups_per_level: int = 2,
        audio_dispatch: Optional[Callable[[PromptEvent], None]] = None,
    ) -> None:
        self._topics: List[Topic] = list(topics)
        self._prompt_builder = prompt_builder
        self._audio_dispatch = audio_dispatch
        self._machine = InterviewStateMachine(
            self._topics,
            prompt_builder,
            max_followups_per_level=max_followups_per_level,
        )

    @property
    def machine(self) -> InterviewStateMachine:
        """Expose the underlying state machine for inspection/testing."""

        return self._machine

    def start(self) -> PromptEvent:
        """Emit the very first interview question."""

        event = self._machine.step()
        self._dispatch(event)
        return event

    def handle_response(self, response: str) -> PromptEvent:
        """Feed a candidate response back into the state machine."""

        event = self._machine.step(response)
        self._dispatch(event)
        return event

    def _dispatch(self, event: PromptEvent) -> None:
        if self._audio_dispatch is not None and event.user_prompt:
            self._audio_dispatch(event)
