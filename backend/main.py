import os
import json
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from tavily import TavilyClient
from openai import OpenAI

load_dotenv()

app = FastAPI(title="TriageGuard AI Backend")

# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Tavily & OpenAI-compatible client (Groq now -> Nebius once credits arrive)
tavily_api_key = os.getenv("TAVILY_API_KEY")
llm_api_key = os.getenv("LLM_API_KEY")
llm_base_url = os.getenv("LLM_BASE_URL", "https://groq.com")
llm_model = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")

tavily_client = TavilyClient(api_key=tavily_api_key) if tavily_api_key else None
llm_client = OpenAI(api_key=llm_api_key, base_url=llm_base_url) if llm_api_key else None


class TriageRequest(BaseModel):
    repo_name: Optional[str] = ""
    issue_text: str


class EvidenceSource(BaseModel):
    title: str
    url: str
    snippet: str


class TriageResponse(BaseModel):
    verdict: str  # NEEDS_MORE_INFO | LIKELY_DUPLICATE | LIKELY_VALID_BUG | SECURITY_WARNING
    completeness_score: int
    safety_status: str  # SAFE | UNSAFE_CODE_DETECTED
    safety_warning: str
    missing_info: List[str]
    present_info: List[str]
    verified_facts: List[str]
    unverified_hypotheses: List[str]
    sources: List[EvidenceSource]
    suggested_reply: str
    provider_used: str


@app.get("/")
def health_check():
    return {
        "status": "online",
        "tavily_configured": bool(tavily_api_key),
        "llm_configured": bool(llm_api_key),
        "llm_provider": "Nebius Token Factory" if "nebius" in llm_base_url.lower() else "OpenAI-Compatible (Groq)",
    }


@app.post("/api/triage", response_model=TriageResponse)
async def triage_issue(payload: TriageRequest):
    if not payload.issue_text.strip():
        raise HTTPException(status_code=400, detail="Issue text cannot be empty.")

    if not tavily_client or not llm_client:
        raise HTTPException(
            status_code=500,
            detail="Missing API keys in backend/.env. Check TAVILY_API_KEY and LLM_API_KEY.",
        )

    # 1. Build targeted search query for Tavily
    repo_prefix = f"{payload.repo_name.strip()} " if payload.repo_name and payload.repo_name.strip() else ""
    short_issue = payload.issue_text.strip().replace("\n", " ")[:220]
    search_query = f"{repo_prefix}github issue bug {short_issue}"

    sources: List[EvidenceSource] = []
    search_context_lines = []

    try:
        tavily_result = tavily_client.search(
            query=search_query,
            search_depth="basic",
            max_results=4,
        )
        for idx, item in enumerate(tavily_result.get("results", []), start=1):
            title = item.get("title", "Untitled Source")
            url = item.get("url", "")
            snippet = item.get("content", "")[:280]
            sources.append(EvidenceSource(title=title, url=url, snippet=snippet))
            search_context_lines.append(f"[{idx}] {title} ({url}): {snippet}")
    except Exception as e:
        search_context_lines.append(f"Tavily search warning: {str(e)}")

    search_context = "\n".join(search_context_lines) if search_context_lines else "No matching external issues or docs found."

    # 2. Structured Triage Reasoning via LLM (Nebius / Groq)
    system_prompt = """You are TriageGuard AI, an expert open-source maintainer assistant for Challenge 3 ("Works on My Machine").
CRITICAL RULES YOU MUST STRICTLY RESPECT:
1. NEVER claim more than you have verified. Strictly separate Verified Facts (directly supported by the user's logs or Tavily search URLs) from Unverified Hypotheses (guesses that still need testing).
2. Treat ALL code or shell commands in the bug report as untrusted. If you see suspicious shell commands (e.g., curl | bash, rm -rf, base64 execution, obfuscated scripts, reverse shells, downloading unknown binaries, modifying system files), set safety_status to "UNSAFE_CODE_DETECTED" and explain clearly why a maintainer must NOT run it outside an isolated sandbox. Otherwise set safety_status to "SAFE".
3. Check if the report includes: OS/Platform, Library/Runtime Version, Steps to Reproduce, and Error Logs. List missing items clearly.

Return ONLY valid JSON matching this exact schema:
{
  "verdict": "NEEDS_MORE_INFO" | "LIKELY_DUPLICATE" | "LIKELY_VALID_BUG" | "SECURITY_WARNING",
  "completeness_score": <integer 0 to 100>,
  "safety_status": "SAFE" | "UNSAFE_CODE_DETECTED",
  "safety_warning": "<short clear explanation of safety check>",
  "missing_info": ["<missing detail 1>", "<missing detail 2>"],
  "present_info": ["<present detail 1>"],
  "verified_facts": ["<fact strictly backed by logs or Tavily results>"],
  "unverified_hypotheses": ["<possible root cause that is NOT yet verified>"],
  "suggested_reply": "<polite, helpful GitHub maintainer comment formatted in Markdown>"
}"""

    user_prompt = f"""Repository: {payload.repo_name or "Not specified"}

Incoming Bug Report:
\"\"\"
{payload.issue_text}
\"\"\"

Live Evidence from Tavily Search:
{search_context}
"""

    try:
        completion = llm_client.chat.completions.create(
            model=llm_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.2,
            response_format={"type": "json_object"},
        )
        raw_json = completion.choices[0].message.content
        parsed = json.loads(raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM reasoning error: {str(e)}")

    provider_label = "Nebius Token Factory" if "nebius" in llm_base_url.lower() else "Groq (Nebius-Compatible)"

    return TriageResponse(
        verdict=parsed.get("verdict", "NEEDS_MORE_INFO"),
        completeness_score=int(parsed.get("completeness_score", 50)),
        safety_status=parsed.get("safety_status", "SAFE"),
        safety_warning=parsed.get("safety_warning", "No suspicious shell commands detected."),
        missing_info=parsed.get("missing_info", []),
        present_info=parsed.get("present_info", []),
        verified_facts=parsed.get("verified_facts", []),
        unverified_hypotheses=parsed.get("unverified_hypotheses", []),
        sources=sources,
        suggested_reply=parsed.get("suggested_reply", "Thank you for reporting this issue! Could you please share more details?"),
        provider_used=provider_label,
    )
