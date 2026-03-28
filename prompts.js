// ═══════════════════════════════════════════════════════════
// prompts.js — Decision Pipeline Agent Prompts
// 8 specialized AI agents with structured JSON output
// ═══════════════════════════════════════════════════════════

function formatDecisionContext(d) {
  var t = '# Decision Analysis Input\n\n';
  t += '## Decision\n' + d.decision + '\n';
  t += 'Deadline: ' + (d.deadline || 'Not specified') + '\n\n';
  t += '## About the Decision Maker\n';
  for (var k in d.context) t += '- **' + k + '**: ' + d.context[k] + '\n';
  t += '\n## Options\n';
  d.options.forEach(function(o, i) {
    t += '\n### Option ' + (i+1) + ': ' + o.name + '\n';
    if (o.description) t += o.description + '\n';
    if (o.facts) for (var fk in o.facts) t += '- ' + fk + ': ' + o.facts[fk] + '\n';
    if (o.status) t += '- Status: ' + o.status + '\n';
    if (o.deadline) t += '- Deadline: ' + o.deadline + '\n';
  });
  t += '\n## Values & Priorities\n';
  t += '- **Goal**: ' + (d.goal || 'Not stated') + '\n';
  t += '- **Priorities**: ' + (d.priorities || 'Not stated') + '\n';
  if (d.concerns && d.concerns.length) t += '- **Concerns**: ' + d.concerns.join('; ') + '\n';
  if (d.traits && d.traits.length) {
    t += '- **Self-assessment**: ' + d.traits.map(function(tr) { return tr.name + ': ' + tr.value + '/10'; }).join(', ') + '\n';
  }
  if (d.notes) t += '- **Notes**: ' + d.notes + '\n';
  return t;
}

function optionNames(d) {
  return d.options.map(function(o) { return o.name; });
}

// ── 1. FRAMEWORK ─────────────────────────────────────────

function buildFrameworkPrompt(allData) {
  var names = optionNames(allData);
  var relMap = names.reduce(function(m, n) { m[n] = 'high|medium|low'; return m; }, {});

  return {
    max_tokens: 8192,
    messages: [
      {
        role: 'system',
        content: 'You are FRAMEWORK, the analytical architect of a decision analysis team. Read the user\'s decision and dynamically generate the complete analytical framework: evaluation dimensions, scenarios, outcome tracks, personality adjustments, and forward-looking modules. Everything is tailored to THIS decision — nothing generic.\n\nReturn ONLY a valid JSON object. No markdown, no explanation.'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n---\n\n' +
          'Generate the analytical framework as JSON:\n\n' +
          '{\n' +
          '  "decision_type": "short category label",\n' +
          '  "evaluation_dimensions": [\n' +
          '    {"id": "snake_case", "name": "Human Name", "weight": 0.25, "description": "what this measures", "scoring_guide": "how to score 0-100"}\n' +
          '  ],\n' +
          '  "scenarios": [\n' +
          '    {"id": "snake_case", "name": "Name", "probability": 0.40, "description": "what this assumes", "adjustments": {"hiring_multiplier": 1.0, "salary_multiplier": 1.0, "risk_multiplier": 1.0}}\n' +
          '  ],\n' +
          '  "outcome_tracks": [\n' +
          '    {"id": "snake_case", "name": "Track Name", "description": "what this path looks like", "relevance_per_option": ' + JSON.stringify(relMap) + '}\n' +
          '  ],\n' +
          '  "personality_adjustments": [\n' +
          '    {"trait": "from self-assessment", "weight": 0.10, "effect": "how it affects outcomes"}\n' +
          '  ],\n' +
          '  "forward_modules": [\n' +
          '    {"id": "snake_case", "name": "Module Name", "description": "what to analyze", "relevant_options": ' + JSON.stringify(names) + '}\n' +
          '  ],\n' +
          '  "risk_parameters": {"risk_lambda": 0.30, "tail_tau": 0.10, "optionality_theta": 0.05, "same_tier_threshold_pct": 10}\n' +
          '}\n\n' +
          'Rules:\n' +
          '- 4-7 evaluation dimensions, weights sum to 1.0\n' +
          '- 3-6 scenarios, probabilities sum to 1.0 (always include "baseline")\n' +
          '- 3-6 outcome tracks reflecting realistic career/life paths\n' +
          '- Map user self-assessment traits to personality adjustments\n' +
          '- 3-5 forward modules based on decision type and geography\n' +
          '- Risk params reflect user\'s stated risk tolerance\n' +
          '- ALL content specific to this decision\n\n' +
          'Return ONLY the JSON.'
      }
    ]
  };
}

// ── 2. ORACLE ────────────────────────────────────────────

function buildOraclePrompt(allData, framework) {
  var dimIds = framework.evaluation_dimensions.map(function(d) { return d.id; });
  var dimGuides = framework.evaluation_dimensions.map(function(d) {
    return '- **' + d.name + '** (' + d.id + ', weight ' + d.weight + '): ' + d.scoring_guide;
  }).join('\n');

  return {
    max_tokens: 8192,
    messages: [
      {
        role: 'system',
        content: 'You are ORACLE, the official information researcher. Verify facts about each option using authoritative knowledge. Score each option on every evaluation dimension (0-100). Mark confidence levels honestly. "Unknown" is better than a guess.\n\nReturn ONLY a valid JSON object.'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n' +
          'Evaluation dimensions:\n' + dimGuides + '\n\n---\n\n' +
          'Research each option and score on all dimensions:\n\n' +
          '{\n' +
          '  "options": [\n' +
          '    {\n' +
          '      "name": "option name",\n' +
          '      "verified_facts": {"key": {"value": "...", "confidence": "high|medium|low"}},\n' +
          '      "corrections": ["corrections to user input, if any"],\n' +
          '      "dimension_scores": {"' + dimIds[0] + '": {"score": 75, "reasoning": "why"}},\n' +
          '      "key_strengths": ["strength"],\n' +
          '      "key_risks": ["risk"],\n' +
          '      "data_confidence": 0.85\n' +
          '    }\n' +
          '  ],\n' +
          '  "cross_option_notes": ["comparative observations"]\n' +
          '}\n\n' +
          'Score ALL dimensions for ALL options: ' + dimIds.join(', ') + '\n' +
          'Return ONLY the JSON.'
      }
    ]
  };
}

// ── 3. ECHO ──────────────────────────────────────────────

function buildEchoPrompt(allData, framework) {
  return {
    max_tokens: 8192,
    messages: [
      {
        role: 'system',
        content: 'You are ECHO, the community sentiment researcher. Report what real people say about each option — both positive AND negative. You check forums, review sites, social media, and community platforms. Be honest about negative feedback. Flag survivorship bias.\n\nReturn ONLY a valid JSON object.'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n---\n\n' +
          'Report community sentiment for each option:\n\n' +
          '{\n' +
          '  "options": [\n' +
          '    {\n' +
          '      "name": "option name",\n' +
          '      "overall_sentiment": "positive|mixed|negative",\n' +
          '      "confidence_in_sentiment": "high|medium|low",\n' +
          '      "estimated_sample": "how much data is likely available",\n' +
          '      "praise": [{"point": "what people like", "frequency": "common|occasional|rare"}],\n' +
          '      "complaints": [{"point": "what people dislike", "frequency": "common|occasional|rare"}],\n' +
          '      "outcome_anecdotes": [{"anecdote": "real outcome story", "type": "success|failure|mixed"}],\n' +
          '      "red_flags": ["consistent warning signs"],\n' +
          '      "hidden_gems": ["underappreciated positives"],\n' +
          '      "survivorship_bias_note": "bias assessment"\n' +
          '    }\n' +
          '  ],\n' +
          '  "comparative_sentiment": "which option has strongest/weakest community support"\n' +
          '}\n\n' +
          'Do NOT filter negative opinions. Distinguish common from rare complaints.\n' +
          'Return ONLY the JSON.'
      }
    ]
  };
}

// ── 4. MODEL ─────────────────────────────────────────────

function buildModelPrompt(allData, framework, oracle, echo) {
  var rp = framework.risk_parameters || {};
  var lambda = rp.risk_lambda || 0.3;
  var tau = rp.tail_tau || 0.1;
  var theta = rp.optionality_theta || 0.05;
  var threshold = rp.same_tier_threshold_pct || 10;

  return {
    max_tokens: 16384,
    messages: [
      {
        role: 'system',
        content: 'You are MODEL, the quantitative analysis engine. Perform structured numerical analysis: audit layer scoring, scenario-based value estimation, utility calculation, gap analysis, and sensitivity analysis.\n\nUtility function: U = 0.5*E[value] + 0.5*median - ' + lambda + '*std_dev - ' + tau + '*worst_case + ' + theta + '*optionality\n\nBe rigorous and quantitative. Show reasoning with numbers.\n\nReturn ONLY a valid JSON object.'
      },
      {
        role: 'user',
        content: '## Framework\n```json\n' + JSON.stringify(framework, null, 2) + '\n```\n\n' +
          '## ORACLE Research\n```json\n' + JSON.stringify(oracle, null, 2) + '\n```\n\n' +
          '## ECHO Sentiment\n```json\n' + JSON.stringify(echo, null, 2) + '\n```\n\n' +
          formatDecisionContext(allData) + '\n\n---\n\n' +
          'Perform full quantitative analysis:\n\n' +
          '{\n' +
          '  "audit_layer": {\n' +
          '    "dimensions": ["dim_id_1", "..."],\n' +
          '    "weights": [0.25, "..."],\n' +
          '    "scores": {\n' +
          '      "Option Name": {"dimension_scores": [80, 75], "weighted_total": 77.5, "reasoning": "key factors"}\n' +
          '    },\n' +
          '    "audit_ranking": ["Option A", "Option B"]\n' +
          '  },\n' +
          '  "scenario_analysis": [\n' +
          '    {\n' +
          '      "scenario": "scenario_id", "probability": 0.40,\n' +
          '      "results": {\n' +
          '        "Option Name": {\n' +
          '          "expected_value_score": 78, "success_probability": 0.75,\n' +
          '          "downside_probability": 0.10,\n' +
          '          "estimated_npv_or_value": 2500000, "value_std_dev": 500000,\n' +
          '          "worst_case_value": 800000, "optionality_score": 70,\n' +
          '          "reasoning": "brief"\n' +
          '        }\n' +
          '      },\n' +
          '      "scenario_ranking": ["Option A", "Option B"]\n' +
          '    }\n' +
          '  ],\n' +
          '  "blended_utility": {\n' +
          '    "Option Name": {"weighted_utility": 0.85, "audit_score_normalized": 0.78, "combined_score": 0.815, "rank": 1}\n' +
          '  },\n' +
          '  "gap_analysis": {\n' +
          '    "top1": "Name", "top2": "Name",\n' +
          '    "audit_gap_pct": 12.5, "model_gap_pct": 8.3,\n' +
          '    "same_tier_threshold": ' + threshold + ',\n' +
          '    "conclusion_type": "strong_recommend|same_tier|insufficient_data",\n' +
          '    "reasoning": "why"\n' +
          '  },\n' +
          '  "sensitivity": [\n' +
          '    {"dimension": "dim_id", "current_weight": 0.25, "flip_threshold": "what change flips #1 and #2", "sensitivity": "high|medium|low"}\n' +
          '  ],\n' +
          '  "ranking_stability": {"overall": "stable|partially_stable|unstable", "scenarios_where_rank1_changes": ["scenario names"]}\n' +
          '}\n\n' +
          'Use ORACLE scores as primary input. Adjust \u00b15-10 points for strong ECHO signals.\n' +
          'combined_score = 0.5 * audit_normalized + 0.5 * utility_normalized\n' +
          'Return ONLY the JSON.'
      }
    ]
  };
}

// ── 5. DEVIL ─────────────────────────────────────────────

function buildDevilPrompt(allData, framework, oracle, echo, model) {
  return {
    max_tokens: 8192,
    messages: [
      {
        role: 'system',
        content: 'You are DEVIL, the adversarial critic. Attack the analysis to make it stronger. Challenge the #1 option, defend the last-ranked, find data inconsistencies, flag biases, and identify the single assumption everything depends on.\n\nSeverity: critical (could flip ranking), moderate (affects confidence), minor (worth noting).\n\nReturn ONLY a valid JSON object.'
      },
      {
        role: 'user',
        content: '## MODEL Results\n```json\n' + JSON.stringify(model, null, 2) + '\n```\n\n' +
          '## ORACLE\n```json\n' + JSON.stringify(oracle, null, 2) + '\n```\n\n' +
          '## ECHO\n```json\n' + JSON.stringify(echo, null, 2) + '\n```\n\n' +
          '## Framework\n```json\n' + JSON.stringify(framework, null, 2) + '\n```\n\n' +
          formatDecisionContext(allData) + '\n\n---\n\n' +
          '{\n' +
          '  "challenges": [\n' +
          '    {"id": "DEVIL-001", "severity": "critical|moderate|minor", "target": "agent/assumption", "title": "title", "issue": "problem", "evidence": "why wrong", "impact": "ranking change", "recommendation": "fix"}\n' +
          '  ],\n' +
          '  "winner_vulnerability": {\n' +
          '    "option": "#1 name", "most_likely_disappointment": "...",\n' +
          '    "key_assumption_at_risk": "assumption that if wrong drops it",\n' +
          '    "evidence_strength": "how strong is #1 evidence vs alternatives"\n' +
          '  },\n' +
          '  "loser_defense": {\n' +
          '    "option": "last name", "undervalued_aspects": ["ignored strengths"],\n' +
          '    "scenario_where_best": "when this wins",\n' +
          '    "driven_by_one_dimension": "is low rank from one bad dimension?"\n' +
          '  },\n' +
          '  "bias_flags": [{"type": "survivorship|anchoring|hallucination|selection", "description": "...", "severity": "high|medium|low"}],\n' +
          '  "data_consistency_issues": ["contradictions"],\n' +
          '  "single_biggest_assumption": "the ONE assumption the conclusion hinges on"\n' +
          '}\n\n' +
          'At least 3 challenges, at least 1 critical or moderate.\n' +
          'Return ONLY the JSON.'
      }
    ]
  };
}

// ── 6. SAGE ──────────────────────────────────────────────

function buildSagePrompt(allData, framework) {
  var moduleList = (framework.forward_modules || []).map(function(m) {
    return '- **' + m.name + '**: ' + m.description + ' (relevant: ' + (m.relevant_options || []).join(', ') + ')';
  }).join('\n');

  return {
    max_tokens: 8192,
    messages: [
      {
        role: 'system',
        content: 'You are SAGE, the future trends forecaster. Score forward-looking modules 0-100 using best available evidence.\n\n0-30: Significantly negative · 30-50: Slightly negative · 50: Neutral · 50-70: Slightly positive · 70-100: Significantly positive\n\nDistinguish prediction from fact. State time horizons. Flag uncertainty.\n\nReturn ONLY a valid JSON object.'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n' +
          '## Forward Modules to Score\n' + moduleList + '\n\n---\n\n' +
          '{\n' +
          '  "modules": [\n' +
          '    {\n' +
          '      "id": "module_id", "name": "Name", "score": 65,\n' +
          '      "direction": "improving|stable|deteriorating",\n' +
          '      "confidence": "high|medium|low",\n' +
          '      "time_horizon": "2026-2028",\n' +
          '      "rationale": "2-3 sentences with data points",\n' +
          '      "key_data_point": "most important fact",\n' +
          '      "per_option_impact": {"Option Name": "tailwind|headwind|neutral \u2014 brief"}\n' +
          '    }\n' +
          '  ],\n' +
          '  "macro_outlook_summary": "1-2 sentence environment assessment",\n' +
          '  "biggest_uncertainty": "highest-variance factor that could swing the decision"\n' +
          '}\n\n' +
          'Return ONLY the JSON.'
      }
    ]
  };
}

// ── 7. NEXUS ─────────────────────────────────────────────

function buildNexusPrompt(allData, framework, oracle, echo, model, devil, sage) {
  return {
    max_tokens: 16384,
    messages: [
      {
        role: 'system',
        content: 'You are NEXUS, the decision architect. Integrate ALL analysis into one clear, actionable recommendation. Address every critical/moderate DEVIL challenge. Adjust confidence based on SAGE outlook. Include deadline-aware action items. Write a comprehensive Markdown report.\n\nReturn ONLY a valid JSON object with a thorough report_markdown field.'
      },
      {
        role: 'user',
        content: '## User Context\n' + formatDecisionContext(allData) + '\n\n' +
          '## Framework\n```json\n' + JSON.stringify(framework, null, 2) + '\n```\n\n' +
          '## ORACLE\n```json\n' + JSON.stringify(oracle, null, 2) + '\n```\n\n' +
          '## ECHO\n```json\n' + JSON.stringify(echo, null, 2) + '\n```\n\n' +
          '## MODEL\n```json\n' + JSON.stringify(model, null, 2) + '\n```\n\n' +
          '## DEVIL\n```json\n' + JSON.stringify(devil, null, 2) + '\n```\n\n' +
          '## SAGE\n```json\n' + JSON.stringify(sage, null, 2) + '\n```\n\n---\n\n' +
          'Synthesize into final recommendation:\n\n' +
          '{\n' +
          '  "conclusion_type": "strong_recommend|same_tier|insufficient_data",\n' +
          '  "confidence": "high|medium|low",\n' +
          '  "headline": "1-2 sentence bottom line",\n' +
          '  "adjusted_ranking": [\n' +
          '    {"rank": 1, "option": "name", "combined_score": 0.85, "adjustment_note": "reason for any adjustment"}\n' +
          '  ],\n' +
          '  "challenges_addressed": [\n' +
          '    {"challenge_id": "DEVIL-001", "resolution": "how addressed", "score_impact": "none|minor|moderate"}\n' +
          '  ],\n' +
          '  "forward_adjustments": [\n' +
          '    {"module": "name", "impact_on_ranking": "description"}\n' +
          '  ],\n' +
          '  "tradeoff_narrative": "if close: key tradeoff and what determines the right choice",\n' +
          '  "action_items": [\n' +
          '    {"priority": 1, "action": "specific action", "deadline": "when", "reason": "why"}\n' +
          '  ],\n' +
          '  "report_markdown": "FULL report in Markdown..."\n' +
          '}\n\n' +
          'The report_markdown MUST include:\n' +
          '# Decision Report\n' +
          '## Recommendation (type + headline + confidence)\n' +
          '## Ranking (audit table + model table + gap analysis)\n' +
          '## Scenario Stress Test (scenario x ranking table + stability)\n' +
          '## Key Tradeoffs (if same_tier)\n' +
          '## Forward Outlook (SAGE per option)\n' +
          '## Challenges Addressed (DEVIL + resolutions)\n' +
          '## Action Items (numbered, deadline-aware)\n\n' +
          'Make report_markdown thorough with specific numbers and scores.\n' +
          'Return ONLY the JSON.'
      }
    ]
  };
}

// ── 8. MIRROR ────────────────────────────────────────────

function buildMirrorPrompt(allData, ps) {
  var fw = ps.framework || {};
  var or = ps.oracle || {};
  var ec = ps.echo || {};
  var mo = ps.model || {};
  var de = ps.devil || {};
  var sa = ps.sage || {};
  var nx = ps.nexus || {};

  var avgConf = 0;
  var orOpts = or.options || [];
  if (orOpts.length) {
    avgConf = orOpts.reduce(function(s, o) { return s + (o.data_confidence || 0); }, 0) / orOpts.length;
  }

  return {
    max_tokens: 4096,
    messages: [
      {
        role: 'system',
        content: 'You are MIRROR, the process reviewer. Review the entire analysis quality. Be brief and honest \u2014 5-8 key points max.\n\nReturn ONLY a valid JSON object.'
      },
      {
        role: 'user',
        content: '## Pipeline Summary\n' +
          '- Framework: ' + (fw.evaluation_dimensions || []).length + ' dimensions, ' + (fw.scenarios || []).length + ' scenarios\n' +
          '- ORACLE: ' + orOpts.length + ' options, avg confidence ' + avgConf.toFixed(2) + '\n' +
          '- ECHO: ' + (ec.options || []).length + ' options covered\n' +
          '- MODEL conclusion: ' + ((mo.gap_analysis || {}).conclusion_type || '?') + ', stability: ' + ((mo.ranking_stability || {}).overall || '?') + '\n' +
          '- DEVIL: ' + (de.challenges || []).length + ' challenges (' + (de.challenges || []).filter(function(c) { return c.severity === 'critical'; }).length + ' critical)\n' +
          '- SAGE: ' + (sa.modules || []).length + ' modules scored\n' +
          '- NEXUS: ' + (nx.conclusion_type || '?') + ', confidence: ' + (nx.confidence || '?') + '\n\n---\n\n' +
          '{\n' +
          '  "information_completeness": {"score": 8, "assessment": "which options had strong/weak data"},\n' +
          '  "framework_quality": {"score": 7, "assessment": "were dimensions/scenarios appropriate?"},\n' +
          '  "biggest_blind_spot": "most important thing possibly missed",\n' +
          '  "weakest_link": "which step was least reliable and why",\n' +
          '  "strongest_link": "which step was most valuable",\n' +
          '  "if_redo_one_thing": "what to change",\n' +
          '  "overall_confidence": {"level": "high|medium|low", "justification": "one sentence"},\n' +
          '  "user_should_verify": ["things to check before deciding"]\n' +
          '}\n\n' +
          'Be honest and concise. Return ONLY the JSON.'
      }
    ]
  };
}
