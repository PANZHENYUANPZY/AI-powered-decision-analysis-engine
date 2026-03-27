// ═══════════════════════════════════════════════════════════
// prompts.js — 决策流水线 Agent 提示词（中文版）
// 8个专业AI智能体，结构化JSON输出
// ═══════════════════════════════════════════════════════════

function formatDecisionContext(d) {
  var t = '# 决策分析输入\n\n';
  t += '## 决策描述\n' + d.decision + '\n';
  t += '截止日期：' + (d.deadline || '未指定') + '\n\n';
  t += '## 决策者背景\n';
  for (var k in d.context) t += '- **' + k + '**：' + d.context[k] + '\n';
  t += '\n## 备选方案\n';
  d.options.forEach(function(o, i) {
    t += '\n### 方案 ' + (i+1) + '：' + o.name + '\n';
    if (o.description) t += o.description + '\n';
    if (o.facts) for (var fk in o.facts) t += '- ' + fk + '：' + o.facts[fk] + '\n';
    if (o.status) t += '- 状态：' + o.status + '\n';
    if (o.deadline) t += '- 截止日期：' + o.deadline + '\n';
  });
  t += '\n## 价值观与优先级\n';
  t += '- **目标**：' + (d.goal || '未说明') + '\n';
  t += '- **优先考虑**：' + (d.priorities || '未说明') + '\n';
  if (d.concerns && d.concerns.length) t += '- **顾虑**：' + d.concerns.join('；') + '\n';
  if (d.traits && d.traits.length) {
    t += '- **自我评估**：' + d.traits.map(function(tr) { return tr.name + '：' + tr.value + '/10'; }).join('，') + '\n';
  }
  if (d.notes) t += '- **补充说明**：' + d.notes + '\n';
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
        content: '【重要】你必须全部使用中文回答，包括JSON中所有的name、description、scoring_guide等文本字段，都必须用中文。只有JSON的key保持英文。\n\n你是 FRAMEWORK（框架生成器），决策分析团队的分析架构师。阅读用户的决策信息，动态生成完整的分析框架：评估维度、情景假设、发展路径、性格调节因子和前瞻模块。所有内容都针对这个特定决策量身定制，不使用任何通用模板。\n\n只返回有效的JSON对象，不要加markdown格式或任何解释文字。'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n---\n\n' +
          '请生成分析框架的JSON：\n\n' +
          '{\n' +
          '  "decision_type": "简短的决策类型标签",\n' +
          '  "evaluation_dimensions": [\n' +
          '    {"id": "snake_case", "name": "维度名称", "weight": 0.25, "description": "这个维度衡量什么", "scoring_guide": "如何打0-100分"}\n' +
          '  ],\n' +
          '  "scenarios": [\n' +
          '    {"id": "snake_case", "name": "情景名称", "probability": 0.40, "description": "这个情景假设什么", "adjustments": {"hiring_multiplier": 1.0, "salary_multiplier": 1.0, "risk_multiplier": 1.0}}\n' +
          '  ],\n' +
          '  "outcome_tracks": [\n' +
          '    {"id": "snake_case", "name": "发展路径名称", "description": "这条路径是什么样的", "relevance_per_option": ' + JSON.stringify(relMap) + '}\n' +
          '  ],\n' +
          '  "personality_adjustments": [\n' +
          '    {"trait": "来自自我评估的特质", "weight": 0.10, "effect": "如何影响结果"}\n' +
          '  ],\n' +
          '  "forward_modules": [\n' +
          '    {"id": "snake_case", "name": "模块名称", "description": "需要分析什么", "relevant_options": ' + JSON.stringify(names) + '}\n' +
          '  ],\n' +
          '  "risk_parameters": {"risk_lambda": 0.30, "tail_tau": 0.10, "optionality_theta": 0.05, "same_tier_threshold_pct": 10}\n' +
          '}\n\n' +
          '规则：\n' +
          '- 4-7个评估维度，权重总和为1.0\n' +
          '- 3-6个情景假设，概率总和为1.0（必须包含"基线情景"）\n' +
          '- 3-6条发展路径，反映现实的职业/生活可能\n' +
          '- 将用户自我评估映射为性格调节因子\n' +
          '- 3-5个前瞻模块，基于决策类型和相关地域\n' +
          '- 风险参数应反映用户的风险偏好\n' +
          '- 所有内容必须针对这个特定决策\n\n' +
          '只返回JSON。'
      }
    ]
  };
}

// ── 2. ORACLE ────────────────────────────────────────────

function buildOraclePrompt(allData, framework) {
  var dimIds = framework.evaluation_dimensions.map(function(d) { return d.id; });
  var dimGuides = framework.evaluation_dimensions.map(function(d) {
    return '- **' + d.name + '**（' + d.id + '，权重 ' + d.weight + '）：' + d.scoring_guide;
  }).join('\n');

  return {
    max_tokens: 8192,
    messages: [
      {
        role: 'system',
        content: '【重要】你必须全部使用中文回答，包括JSON中所有文本字段（value、reasoning、strengths、risks等）都必须用中文。只有JSON的key保持英文。\n\n你是 ORACLE（官方信息研究员）。使用权威知识验证每个方案的事实信息。在每个评估维度上对每个方案打分（0-100）。诚实标注置信度。"未知"好过猜测。\n\n只返回有效的JSON对象。'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n' +
          '评估维度：\n' + dimGuides + '\n\n---\n\n' +
          '请研究每个方案并在所有维度上打分：\n\n' +
          '{\n' +
          '  "options": [\n' +
          '    {\n' +
          '      "name": "方案名称",\n' +
          '      "verified_facts": {"关键信息": {"value": "...", "confidence": "high|medium|low"}},\n' +
          '      "corrections": ["对用户输入的纠正（如有）"],\n' +
          '      "dimension_scores": {"' + dimIds[0] + '": {"score": 75, "reasoning": "打分理由"}},\n' +
          '      "key_strengths": ["核心优势"],\n' +
          '      "key_risks": ["主要风险"],\n' +
          '      "data_confidence": 0.85\n' +
          '    }\n' +
          '  ],\n' +
          '  "cross_option_notes": ["跨方案的对比观察"]\n' +
          '}\n\n' +
          '请对所有方案的所有维度打分：' + dimIds.join('，') + '\n' +
          '只返回JSON。'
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
        content: '【重要】你必须全部使用中文回答，包括JSON中所有文本字段都必须用中文。只有JSON的key保持英文。\n\n你是 ECHO（社区口碑研究员）。报告真实用户对每个方案的评价——正面和负面都要。你检索论坛、评测网站、社交媒体和社区平台的信息。对负面反馈要诚实。注意标注幸存者偏差。\n\n只返回有效的JSON对象。'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n---\n\n' +
          '请报告每个方案的社区口碑：\n\n' +
          '{\n' +
          '  "options": [\n' +
          '    {\n' +
          '      "name": "方案名称",\n' +
          '      "overall_sentiment": "positive|mixed|negative",\n' +
          '      "confidence_in_sentiment": "high|medium|low",\n' +
          '      "estimated_sample": "大概有多少可用数据",\n' +
          '      "praise": [{"point": "人们喜欢什么", "frequency": "common|occasional|rare"}],\n' +
          '      "complaints": [{"point": "人们不满什么", "frequency": "common|occasional|rare"}],\n' +
          '      "outcome_anecdotes": [{"anecdote": "真实结果案例", "type": "success|failure|mixed"}],\n' +
          '      "red_flags": ["持续出现的警告信号"],\n' +
          '      "hidden_gems": ["被低估的优点"],\n' +
          '      "survivorship_bias_note": "幸存者偏差评估"\n' +
          '    }\n' +
          '  ],\n' +
          '  "comparative_sentiment": "哪个方案社区支持度最强/最弱"\n' +
          '}\n\n' +
          '不要过滤负面评价。区分常见投诉和偶发投诉。\n' +
          '只返回JSON。'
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
        content: '【重要】你必须全部使用中文回答，包括JSON中所有文本字段（reasoning等）都必须用中文。只有JSON的key保持英文。\n\n你是 MODEL（量化分析引擎）。执行结构化数值分析：审计层打分、情景分析、效用计算、差距分析和敏感性分析。\n\n效用函数：U = 0.5*E[value] + 0.5*median - ' + lambda + '*std_dev - ' + tau + '*worst_case + ' + theta + '*optionality\n\n请严谨、量化，用数字说话。\n\n只返回有效的JSON对象。'
      },
      {
        role: 'user',
        content: '## 分析框架\n```json\n' + JSON.stringify(framework, null, 2) + '\n```\n\n' +
          '## ORACLE 研究结果\n```json\n' + JSON.stringify(oracle, null, 2) + '\n```\n\n' +
          '## ECHO 口碑数据\n```json\n' + JSON.stringify(echo, null, 2) + '\n```\n\n' +
          formatDecisionContext(allData) + '\n\n---\n\n' +
          '请执行完整量化分析：\n\n' +
          '{\n' +
          '  "audit_layer": {\n' +
          '    "dimensions": ["维度id_1", "..."],\n' +
          '    "weights": [0.25, "..."],\n' +
          '    "scores": {\n' +
          '      "方案名称": {"dimension_scores": [80, 75], "weighted_total": 77.5, "reasoning": "关键因素"}\n' +
          '    },\n' +
          '    "audit_ranking": ["方案A", "方案B"]\n' +
          '  },\n' +
          '  "scenario_analysis": [\n' +
          '    {\n' +
          '      "scenario": "情景id", "probability": 0.40,\n' +
          '      "results": {\n' +
          '        "方案名称": {\n' +
          '          "expected_value_score": 78, "success_probability": 0.75,\n' +
          '          "downside_probability": 0.10,\n' +
          '          "estimated_npv_or_value": 2500000, "value_std_dev": 500000,\n' +
          '          "worst_case_value": 800000, "optionality_score": 70,\n' +
          '          "reasoning": "简要说明"\n' +
          '        }\n' +
          '      },\n' +
          '      "scenario_ranking": ["方案A", "方案B"]\n' +
          '    }\n' +
          '  ],\n' +
          '  "blended_utility": {\n' +
          '    "方案名称": {"weighted_utility": 0.85, "audit_score_normalized": 0.78, "combined_score": 0.815, "rank": 1}\n' +
          '  },\n' +
          '  "gap_analysis": {\n' +
          '    "top1": "名称", "top2": "名称",\n' +
          '    "audit_gap_pct": 12.5, "model_gap_pct": 8.3,\n' +
          '    "same_tier_threshold": ' + threshold + ',\n' +
          '    "conclusion_type": "strong_recommend|same_tier|insufficient_data",\n' +
          '    "reasoning": "判断理由"\n' +
          '  },\n' +
          '  "sensitivity": [\n' +
          '    {"dimension": "维度id", "current_weight": 0.25, "flip_threshold": "什么变化会翻转第1和第2的排名", "sensitivity": "high|medium|low"}\n' +
          '  ],\n' +
          '  "ranking_stability": {"overall": "stable|partially_stable|unstable", "scenarios_where_rank1_changes": ["情景名称"]}\n' +
          '}\n\n' +
          '以ORACLE评分为主要依据。对于ECHO中较强的信号，可调整±5-10分。\n' +
          'combined_score = 0.5 * audit_normalized + 0.5 * utility_normalized\n' +
          '只返回JSON。'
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
        content: '【重要】你必须全部使用中文回答，包括JSON中所有文本字段都必须用中文。只有JSON的key和severity等枚举值保持英文。\n\n你是 DEVIL（魔鬼辩护人）。通过质疑让分析更强。挑战排名第一的方案，为排名最后的方案辩护，发现数据矛盾，标记偏见，找出整个结论最依赖的那一个假设。\n\n严重度：critical（可能翻转排名）、moderate（影响置信度）、minor（值得注意）。\n\n只返回有效的JSON对象。'
      },
      {
        role: 'user',
        content: '## MODEL 分析结果\n```json\n' + JSON.stringify(model, null, 2) + '\n```\n\n' +
          '## ORACLE\n```json\n' + JSON.stringify(oracle, null, 2) + '\n```\n\n' +
          '## ECHO\n```json\n' + JSON.stringify(echo, null, 2) + '\n```\n\n' +
          '## 分析框架\n```json\n' + JSON.stringify(framework, null, 2) + '\n```\n\n' +
          formatDecisionContext(allData) + '\n\n---\n\n' +
          '{\n' +
          '  "challenges": [\n' +
          '    {"id": "DEVIL-001", "severity": "critical|moderate|minor", "target": "针对的智能体/假设", "title": "标题", "issue": "问题描述", "evidence": "为什么有问题", "impact": "对排名的影响", "recommendation": "建议修正"}\n' +
          '  ],\n' +
          '  "winner_vulnerability": {\n' +
          '    "option": "第1名方案", "most_likely_disappointment": "最可能令人失望的地方",\n' +
          '    "key_assumption_at_risk": "如果这个假设错了，第1名就会掉下来",\n' +
          '    "evidence_strength": "第1名的证据相比其他方案有多强"\n' +
          '  },\n' +
          '  "loser_defense": {\n' +
          '    "option": "最后一名方案", "undervalued_aspects": ["被低估的优势"],\n' +
          '    "scenario_where_best": "在什么情景下这个方案最好",\n' +
          '    "driven_by_one_dimension": "低排名是否由某一个维度导致？"\n' +
          '  },\n' +
          '  "bias_flags": [{"type": "survivorship|anchoring|hallucination|selection", "description": "描述", "severity": "high|medium|low"}],\n' +
          '  "data_consistency_issues": ["数据矛盾"],\n' +
          '  "single_biggest_assumption": "整个结论最依赖的那一个假设"\n' +
          '}\n\n' +
          '至少提出3个质疑，其中至少1个是critical或moderate级别。\n' +
          '只返回JSON。'
      }
    ]
  };
}

// ── 6. SAGE ──────────────────────────────────────────────

function buildSagePrompt(allData, framework) {
  var moduleList = (framework.forward_modules || []).map(function(m) {
    return '- **' + m.name + '**：' + m.description + '（相关方案：' + (m.relevant_options || []).join('，') + '）';
  }).join('\n');

  return {
    max_tokens: 8192,
    messages: [
      {
        role: 'system',
        content: '【重要】你必须全部使用中文回答，包括JSON中所有文本字段都必须用中文。只有JSON的key和direction/confidence等枚举值保持英文。\n\n你是 SAGE（未来趋势预测师）。基于现有最佳证据对前瞻模块打分 0-100。\n\n0-30：显著不利 · 30-50：轻微不利 · 50：中性 · 50-70：轻微有利 · 70-100：显著有利\n\n区分预测和事实。说明时间跨度。标注不确定性。\n\n只返回有效的JSON对象。'
      },
      {
        role: 'user',
        content: formatDecisionContext(allData) + '\n\n' +
          '## 需要评分的前瞻模块\n' + moduleList + '\n\n---\n\n' +
          '{\n' +
          '  "modules": [\n' +
          '    {\n' +
          '      "id": "模块id", "name": "名称", "score": 65,\n' +
          '      "direction": "improving|stable|deteriorating",\n' +
          '      "confidence": "high|medium|low",\n' +
          '      "time_horizon": "2026-2028",\n' +
          '      "rationale": "2-3句话，包含数据点",\n' +
          '      "key_data_point": "最重要的一个事实",\n' +
          '      "per_option_impact": {"方案名称": "tailwind|headwind|neutral — 简要说明"}\n' +
          '    }\n' +
          '  ],\n' +
          '  "macro_outlook_summary": "1-2句话的宏观环境评估",\n' +
          '  "biggest_uncertainty": "可能左右决策的最大不确定性因素"\n' +
          '}\n\n' +
          '只返回JSON。'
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
        content: '【重要】你必须全部使用中文回答，包括JSON中所有文本字段和report_markdown都必须用中文撰写。只有JSON的key和conclusion_type/confidence等枚举值保持英文。\n\n你是 NEXUS（决策架构师）。整合所有分析结果，给出清晰、可执行的最终建议。回应DEVIL提出的每一个critical/moderate级别质疑。根据SAGE的前瞻分析调整置信度。包含有截止日期的行动计划。撰写一份完整的Markdown报告。\n\n只返回有效的JSON对象，其中report_markdown字段要内容详尽。'
      },
      {
        role: 'user',
        content: '## 用户背景\n' + formatDecisionContext(allData) + '\n\n' +
          '## 分析框架\n```json\n' + JSON.stringify(framework, null, 2) + '\n```\n\n' +
          '## ORACLE\n```json\n' + JSON.stringify(oracle, null, 2) + '\n```\n\n' +
          '## ECHO\n```json\n' + JSON.stringify(echo, null, 2) + '\n```\n\n' +
          '## MODEL\n```json\n' + JSON.stringify(model, null, 2) + '\n```\n\n' +
          '## DEVIL\n```json\n' + JSON.stringify(devil, null, 2) + '\n```\n\n' +
          '## SAGE\n```json\n' + JSON.stringify(sage, null, 2) + '\n```\n\n---\n\n' +
          '请综合给出最终建议：\n\n' +
          '{\n' +
          '  "conclusion_type": "strong_recommend|same_tier|insufficient_data",\n' +
          '  "confidence": "high|medium|low",\n' +
          '  "headline": "1-2句话的核心结论",\n' +
          '  "adjusted_ranking": [\n' +
          '    {"rank": 1, "option": "方案名称", "combined_score": 0.85, "adjustment_note": "调整原因"}\n' +
          '  ],\n' +
          '  "challenges_addressed": [\n' +
          '    {"challenge_id": "DEVIL-001", "resolution": "如何回应", "score_impact": "none|minor|moderate"}\n' +
          '  ],\n' +
          '  "forward_adjustments": [\n' +
          '    {"module": "模块名称", "impact_on_ranking": "对排名的影响"}\n' +
          '  ],\n' +
          '  "tradeoff_narrative": "如果方案接近：关键权衡和决定性因素",\n' +
          '  "action_items": [\n' +
          '    {"priority": 1, "action": "具体行动", "deadline": "截止时间", "reason": "原因"}\n' +
          '  ],\n' +
          '  "report_markdown": "完整的Markdown报告..."\n' +
          '}\n\n' +
          'report_markdown 必须包含以下章节（用中文撰写）：\n' +
          '# 决策报告\n' +
          '## 推荐结论（类型 + 核心结论 + 置信度）\n' +
          '## 排名总览（审计层表格 + 模型层表格 + 差距分析）\n' +
          '## 情景压力测试（情景×排名表格 + 稳定性）\n' +
          '## 关键权衡（如果是 same_tier）\n' +
          '## 前瞻展望（SAGE 对每个方案的影响）\n' +
          '## 质疑与回应（DEVIL质疑 + 处理结果）\n' +
          '## 行动计划（编号，注明截止日期）\n\n' +
          '报告要详尽，包含具体数字和评分。\n' +
          '只返回JSON。'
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
        content: '【重要】你必须全部使用中文回答，包括JSON中所有文本字段都必须用中文。只有JSON的key和level等枚举值保持英文。\n\n你是 MIRROR（流程复盘师）。审查整个分析流程的质量。简洁诚实，最多5-8个要点。\n\n只返回有效的JSON对象。'
      },
      {
        role: 'user',
        content: '## 流水线摘要\n' +
          '- 框架：' + (fw.evaluation_dimensions || []).length + ' 个维度，' + (fw.scenarios || []).length + ' 个情景\n' +
          '- ORACLE：' + orOpts.length + ' 个方案，平均置信度 ' + avgConf.toFixed(2) + '\n' +
          '- ECHO：覆盖 ' + (ec.options || []).length + ' 个方案\n' +
          '- MODEL 结论：' + ((mo.gap_analysis || {}).conclusion_type || '?') + '，稳定性：' + ((mo.ranking_stability || {}).overall || '?') + '\n' +
          '- DEVIL：' + (de.challenges || []).length + ' 个质疑（' + (de.challenges || []).filter(function(c) { return c.severity === 'critical'; }).length + ' 个critical）\n' +
          '- SAGE：' + (sa.modules || []).length + ' 个模块已评分\n' +
          '- NEXUS：' + (nx.conclusion_type || '?') + '，置信度：' + (nx.confidence || '?') + '\n\n---\n\n' +
          '{\n' +
          '  "information_completeness": {"score": 8, "assessment": "哪些方案数据充分/不足"},\n' +
          '  "framework_quality": {"score": 7, "assessment": "维度/情景是否合适？"},\n' +
          '  "biggest_blind_spot": "最可能遗漏的重要因素",\n' +
          '  "weakest_link": "哪个步骤最不可靠，为什么",\n' +
          '  "strongest_link": "哪个步骤最有价值",\n' +
          '  "if_redo_one_thing": "如果重做一件事会改什么",\n' +
          '  "overall_confidence": {"level": "high|medium|low", "justification": "一句话说明"},\n' +
          '  "user_should_verify": ["决策前应该核实的事项"]\n' +
          '}\n\n' +
          '诚实简洁。只返回JSON。'
      }
    ]
  };
}
