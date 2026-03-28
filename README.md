# AI Decision Framework

An AI-powered decision framework that helps you choose between any set of life options — grad school offers, job offers, cities to live in, investment choices, or any complex decision. A team of 7 specialized AI agents researches, analyzes, challenges, and synthesizes a data-driven recommendation.

## What It Does

You describe your decision and options. A team of AI agents:

1. **Generates** a custom analytical framework tailored to YOUR situation (evaluation dimensions, scenarios, personality factors — all dynamically determined, nothing hardcoded)
2. **Researches** each option (official data + community sentiment)
3. **Runs** a quantitative model to rank your options by expected utility across multiple scenarios
4. **Challenges** the results (a critic agent stress-tests every assumption; a forecaster scores future trends)
5. **Delivers** a clear recommendation with tradeoffs, risks, and action items

## Quick Start (Web UI)

```bash
# 1. Make sure you have Python 3.8+
python --version

# 2. Start the server
python server.py

# 3. Open in browser
# http://localhost:3456
```

That's it. The web UI guides you through 4 steps:

1. **Describe** your decision (free text)
2. **Context** — the AI generates custom fields based on your decision type
3. **Options** — add your options with key facts, pros/cons
4. **Analyze** — an 8-step AI pipeline runs and delivers a full report

You need an API key from any supported provider: **OpenAI**, **DeepSeek**, **Gemini**, **Anthropic**, or any **OpenAI-compatible** endpoint.

## Alternative: Claude Code Mode

If you use [Claude Code](https://claude.ai/code), open the project and say "Help me decide". Claude reads `CLAUDE.md` and orchestrates the full 7-agent pipeline interactively in the terminal.

## The Agent Team

| Agent | Role | What It Does |
|-------|------|-------------|
| **ATLAS** | Leader | Orchestrates the entire pipeline, manages other agents |
| **ORACLE** | Researcher | Verifies official data (costs, policies, requirements) |
| **ECHO** | Sentiment | Collects real user opinions from Reddit, Zhihu, forums |
| **SAGE** | Forecaster | Predicts trends: job market, policy changes, industry outlook |
| **DEVIL** | Critic | Challenges assumptions, finds logical flaws, checks for bias |
| **NEXUS** | Architect | Integrates everything into the final recommendation |
| **MIRROR** | Reflector | Reviews the process quality and flags blind spots |

## The Pipeline

```
Step 1: FRAMEWORK    AI generates evaluation dimensions, scenarios, weights
        ↓            ← User review checkpoint: adjust weights & scenarios
Step 2: RESEARCH     ORACLE (official data) + ECHO (community) — parallel
        ↓
Step 3: MODEL        Quantitative scoring: audit layer + scenario analysis + utility function
        ↓
Step 4: CHALLENGE    DEVIL (stress-test) + SAGE (trend forecast) — parallel
        ↓
Step 5: SYNTHESIS    NEXUS (final recommendation) → MIRROR (process review)
```

8 total AI calls. Completed steps are cached — if the pipeline fails midway, it resumes from where it stopped.

## Key Design Principles

- **Nothing is hardcoded.** Evaluation dimensions, scenarios, personality factors, and forward-looking modules are ALL generated dynamically based on your specific situation.
- **Methodology over parameters.** The value is in the decision process (framework → research → model → challenge → synthesize), not in any preset configuration.
- **Privacy by design.** Your personal data stays in `input/` which is gitignored. The repo contains only the framework.
- **Full transparency.** Every agent's output is visible in the activity panel — you can see exactly what the AI did at each step.

## Project Structure

```
CLAUDE.md                  ← Master orchestrator (for Claude Code mode)
README.md                  ← You are here
index.html                 ← Web UI frontend
server.py                  ← Local HTTP server + LLM API proxy
prompts.js                 ← 8 agent prompt definitions
agents/                    ← Agent role definitions
  WORKFLOW.md              ← Information flow diagram
  ATLAS_leader.md
  ORACLE_researcher.md
  ECHO_sentiment.md
  SAGE_forecaster.md
  DEVIL_critic.md
  NEXUS_architect.md
  MIRROR_reflector.md
templates/                 ← Example input templates
  offers_template.yaml
  preferences_template.yaml
  example_offers.yaml      ← Fictional example
  example_preferences.yaml
input/                     ← YOUR data (gitignored, created at runtime)
data/                      ← Intermediate research (gitignored)
output/                    ← Final reports (gitignored)
```

## What the Report Includes

- **Recommendation**: `strong_recommend` / `same_tier` / `insufficient_data`
- **Ranking table** with dimension scores and blended utility
- **Scenario stress test**: How the ranking holds under different futures
- **Key tradeoffs**: If top options are close, what's the deciding factor?
- **Forward outlook**: Trend forecasts relevant to each option
- **Challenges addressed**: What the critic found and how it was handled
- **Process review**: Blind spots, data gaps, and overall confidence
- **Action items**: Deadlines, things to verify, next steps

## Requirements

- Python 3.8+ (standard library only — no pip install needed)
- A modern web browser
- An API key from any supported LLM provider (OpenAI, DeepSeek, Gemini, Anthropic, or OpenAI-compatible)
- Internet access (for API calls)

## License

MIT
