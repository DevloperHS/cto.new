# Interview Orchestrator

This repository contains a lightweight state machine and prompt orchestration layer for running AI-driven technical interviews. It models interview topics, depth levels, follow-up prompts, and provides services for interacting with large language models (LLMs) in chat or audio pipelines.

## Key modules

- `interview/models.py` — Core dataclasses that describe interview topics, depth levels, follow-up prompts, transcript turns, and prompt payloads.
- `interview/prompts.py` — Prompt builder that crafts system messages and interviewer prompts with contextual memory for Gemini or similar LLMs.
- `interview/state_machine.py` — Stateful engine that tracks topic progression, evaluates candidate answers, and determines when to trigger follow-ups or move on.
- `interview/pipeline.py` — High-level orchestrator that wires the state machine into chat or audio workflows.
- `tests/test_state_machine.py` — Behavioural tests that simulate interview flows, covering progression, no-response handling, and ambiguous answers.

The project is configured with `pyproject.toml` for dependency management and uses `pytest` for its test suite.
