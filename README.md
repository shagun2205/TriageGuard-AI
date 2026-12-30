# 🛡️ TriageGuard AI
**Evidence-Based Open-Source Issue Triage Copilot**  
*Built for Hack The New Year 2027 (LGTM) — Challenge 3: "Works on My Machine"*

## 🚀 Overview
**TriageGuard AI** helps open-source maintainers quickly verify, categorize, and respond to incoming bug reports without wasting hours on vague or duplicate issues—or risking their machines by running untrusted code snippets.

### Core Principles
- **Verify First, Never Guess:** Strictly separates **Verified Facts** (backed by logs or live documentation) from **Unverified Hypotheses**.
- **Zero Blind Execution:** Scans stranger-submitted commands and scripts for dangerous patterns (`curl | bash`, `rm -rf`, etc.) and warns maintainers before running anything outside a sandbox.

## 🧠 Sponsor Integrations
1. **Tavily Search API (Live Grounding):** Searches live GitHub issues, release notes, and framework documentation for the reported error message and repository to surface potential duplicates or known version mismatches.
2. **Nebius Token Factory / OpenAI-Compatible LLM (Reasoning & Guardrails):** Evaluates report completeness (`0–100`), identifies missing environment details (OS, runtime, steps to reproduce), runs static safety checks on untrusted snippets, and drafts a polite maintainer response.

## 🛠️ Tech Stack
- **Frontend:** React, Vite, Lucide Icons
- **Backend:** Python, FastAPI, Pydantic, Tavily Python SDK, OpenAI SDK
