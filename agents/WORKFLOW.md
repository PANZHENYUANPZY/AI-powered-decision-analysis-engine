# Agent Workflow — Master Offer Decision Framework

## Agent Team

| Agent | Role | Model | Active In |
|---|---|---|---|
| ATLAS | Leader & Orchestrator | opus | All steps |
| ORACLE | Official Data Researcher | sonnet | Step 2 |
| ECHO | Community Sentiment Researcher | sonnet | Step 2 |
| SAGE | Future Trends Forecaster | sonnet | Step 4 |
| DEVIL | Critic & Fact-Checker | sonnet | Step 4 |
| NEXUS | Decision Architect | opus | Step 5 |
| MIRROR | Process Reflector | sonnet | Step 5 |

## Information Flow

```
User Input (2 YAML files)
      │
      ▼
   ATLAS ─── validates input
      │
      ├──parallel──→ ORACLE ──→ data/research_oracle.md
      │              ECHO   ──→ data/research_echo.md
      │
      ▼
   ATLAS ─── merges research + input
      │
      ▼
   MODEL ENGINE (Python) ──→ output/analysis_raw.json
      │
      ├──parallel──→ DEVIL ──→ data/challenge_devil.md
      │              SAGE  ──→ data/forecast_sage.md
      │
      ▼
   NEXUS ──→ output/decision_report.md
      │
      ▼
   MIRROR ──→ appends Process Review to report
      │
      ▼
   ATLAS ──→ presents final report to user
```

## Data Flow Specification

### Step 2 Outputs

**ORACLE** writes `data/research_oracle.md`:
```
## [Offer ID]: [Offer Name]
- Tuition: [verified figure] [VERIFIED/UPDATED/UNVERIFIED]
- STEM status: [status] [source URL]
- Visa: [post-grad work authorization details]
- Employment stats: [if available from official career reports]
- Data confidence: [high/medium/low]
- Sources: [URLs with access dates]
```

**ECHO** writes `data/research_echo.md`:
```
## [Offer ID]: [Offer Name]
- Overall sentiment: [positive/mixed/negative]
- Common praise: [bullet points]
- Common complaints: [bullet points]
- Employment anecdotes: [with survivorship bias caveat]
- Red flags: [if any]
- Sources: [platform names, approximate dates]
```

### Step 3 Output

Model writes `output/analysis_raw.json`:
```json
{
  "generated": "YYYY-MM-DD",
  "career_tracks_identified": ["track1", "track2", ...],
  "audit_layer": [{"offer_id": "...", "audit_score": 0.0, "audit_rank": 1, ...}],
  "model_layer": [{"offer_id": "...", "combined_score": 0.0, "mean_npv": 0, ...}],
  "gap_analysis": {"top1_vs_top2_audit_gap": 0.0, "top1_vs_top2_model_gap": 0.0},
  "conclusion_type": "strong_recommend|same_tier|insufficient_data",
  "scenario_checks": {"baseline": [...], "pessimistic": [...], "optimistic": [...]}
}
```

### Step 4 Outputs

**DEVIL** writes `data/challenge_devil.md`:
```
## Challenge 1: [Title] — Severity: [critical/moderate/minor]
[Description of the flaw/concern]
Recommendation: [what should change]

## Challenge 2: ...
```

**SAGE** writes `data/forecast_sage.md`:
```
## [Offer ID]: [Offer Name]
- Job outlook (0-100): [score] — [one-line rationale]
- Visa outlook (0-100): [score] — [one-line rationale]
- China recognition (0-100): [score] — [one-line rationale]
- Key trend: [most important forward-looking factor]
```

### Step 5 Output

**NEXUS** writes `output/decision_report.md` (see report template in CLAUDE.md)

**MIRROR** appends to `output/decision_report.md`:
```
## Process Review
- Information completeness: [assessment]
- Biggest blind spot: [what was missed]
- Agent output quality: [which agent added most/least value]
- Overall confidence: [sentence]
```
