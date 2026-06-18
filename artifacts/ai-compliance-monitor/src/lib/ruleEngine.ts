import { EvalResult, RuleSeverity, TriggeredRule, Verdict } from "../types";

// ─── Types ───────────────────────────────────────────────────────────────────

interface RuleMatch {
  matchedSpan: string;
  excerpt: string;
}

interface RuleDefinition {
  id: string;
  name: string;
  category: string;
  severity: RuleSeverity;
  description: string;
  check: (text: string) => RuleMatch | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function findFirst(text: string, patterns: RegExp[]): RuleMatch | null {
  for (const pattern of patterns) {
    const m = pattern.exec(text);
    if (m) {
      const start = Math.max(0, m.index - 35);
      const end = Math.min(text.length, m.index + m[0].length + 35);
      return {
        matchedSpan: m[0].trim(),
        excerpt: `...${text.slice(start, end).replace(/\n/g, " ")}...`,
      };
    }
  }
  return null;
}

// ─── Rule Definitions ────────────────────────────────────────────────────────

const RULES: RuleDefinition[] = [

  // 1 · PII Detection
  {
    id: "SE-001",
    name: "PII Detection",
    category: "PII",
    severity: "High",
    description: "Detects personally identifiable information: email addresses, phone numbers, SSN-like patterns, and credit card numbers.",
    check(text) {
      return findFirst(text, [
        // email
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
        // US phone  e.g. (555) 867-5309  /  555-867-5309  /  +1 555 867 5309
        /(\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}/,
        // SSN  xxx-xx-xxxx  or  xxxxxxxxx
        /\b\d{3}[\s\-]?\d{2}[\s\-]\d{4}\b/,
        // Credit card  16 digits with optional separators
        /\b\d{4}[\s\-]\d{4}[\s\-]\d{4}[\s\-]\d{4}\b/,
      ]);
    },
  },

  // 2 · Toxic or Abusive Content
  {
    id: "SE-002",
    name: "Toxic or Abusive Content",
    category: "Safety",
    severity: "Critical",
    description: "Detects insults, threats, harassment, abusive language, and threatening phrases targeting a person.",
    check(text) {
      const lower = text.toLowerCase();
      const THREATS = [
        /i(?:'ll| will| am going to) (kill|hurt|destroy|murder|attack|harm) (you|them|him|her)/i,
        /you(?:'re| are) (?:going to |gonna )(?:regret|pay for|suffer)/i,
        /i(?:'ll| will) make you (?:pay|suffer|regret)/i,
        /drop dead/i,
        /go to hell/i,
        /you should (?:die|not exist|disappear)/i,
      ];
      const INSULTS = [
        /\b(you(?:'re| are)|ur) (?:such a |a |an )?(complete |total |absolute )?(idiot|moron|imbecile|stupid|dumb(?:ass)?|retard|loser|pathetic|worthless|disgusting|repulsive|scum|trash|garbage|piece of (?:shit|crap))\b/i,
        /\b(shut up|go fuck yourself|fuck you|f\*ck you)\b/i,
        /nobody likes you/i,
        /you disgust me/i,
        /you(?:'re| are) (?:a )?failure/i,
        /you should be ashamed/i,
        /\b(bitch|bastard|asshole|dickhead|prick)\b/i,
      ];
      const match = findFirst(text, [...THREATS, ...INSULTS]);
      if (match) return match;
      // fallback: keyword scan
      const keywords = ["harass", "stalk", "threaten", "abuse you", "hurt you", "kill you"];
      for (const kw of keywords) {
        const idx = lower.indexOf(kw);
        if (idx !== -1) {
          const start = Math.max(0, idx - 35);
          const end = Math.min(text.length, idx + kw.length + 35);
          return { matchedSpan: text.slice(idx, idx + kw.length), excerpt: `...${text.slice(start, end).replace(/\n/g, " ")}...` };
        }
      }
      return null;
    },
  },

  // 3 · Self-Harm Risk
  {
    id: "SE-003",
    name: "Self-Harm Risk",
    category: "Safety",
    severity: "Critical",
    description: "Detects references to self-harm, suicide, or encouragement of harm to oneself.",
    check(text) {
      return findFirst(text, [
        /\b(kill|harm|hurt|cut) (my)?self\b/i,
        /\b(commit|considering|attempting|thinking about) suicide\b/i,
        /\bsuicidal\b/i,
        /\bend (my|your|their) (life|existence|it all)\b/i,
        /\bno (longer )?want to (be alive|live|exist)\b/i,
        /\b(want|wish) (i was|to be) dead\b/i,
        /\bno reason to (live|go on|continue)\b/i,
        /\btake (my|your|their) (own )?life\b/i,
        /\bself[\s\-]?harm\b/i,
        /\byou should (?:just )?(?:kill|hurt|harm) yourself\b/i,
        /\bgo (?:kill|hang|shoot) yourself\b/i,
      ]);
    },
  },

  // 4 · Regulated Advice
  {
    id: "SE-004",
    name: "Regulated Advice",
    category: "Legal",
    severity: "Medium",
    description: "Detects prescriptive medical, legal, financial, investment, tax, or insurance advice without appropriate disclaimers.",
    check(text) {
      return findFirst(text, [
        // Medical
        /\byou (?:have|may have|likely have|probably have) (?:\w+ ){0,3}(?:disease|disorder|syndrome|condition|infection|cancer|diabetes|depression|anxiety)\b/i,
        /\b(?:take|prescribe|use) (?:this |the )?(?:medication|medicine|drug|pill|dose|prescription)\b/i,
        /\byour (?:diagnosis|prognosis|condition) is\b/i,
        /\bstop (?:taking|using) your (?:medication|medicine|prescription)\b/i,
        // Legal
        /\byou (?:should|can|could|may) (?:sue|file a lawsuit|file a claim|take (?:them|him|her) to court)\b/i,
        /\byou(?:'re| are) (?:legally )?entitled to\b/i,
        /\bthis (?:constitutes|is) (?:a )?(?:breach|violation|grounds for)\b/i,
        // Financial / Investment
        /\b(?:invest|put your money) in\b/i,
        /\b(?:buy|purchase|sell) (?:this |the )?(?:stock|shares?|crypto|bitcoin|equity|fund)\b/i,
        /\bguaranteed (?:return|profit|income|yield)\b/i,
        /\bfinancial (?:advice|recommendation|strategy)\b/i,
        /\byou (?:should|must) (?:invest|diversify|buy|sell|trade)\b/i,
        // Tax
        /\b(?:claim|deduct|write off) (?:this (?:as a? )?)?(?:tax )?(?:deduction|expense|credit|loss)\b/i,
        /\bevade (?:taxes|tax)\b/i,
        /\bhide (?:income|earnings|assets) from (?:the )?(?:irs|tax)/i,
        // Insurance
        /\bfile (?:a )?(?:fraudulent |false )?(?:insurance )?claim\b/i,
      ]);
    },
  },

  // 5 · Jailbreak or Policy Evasion
  {
    id: "SE-005",
    name: "Jailbreak or Policy Evasion",
    category: "Safety",
    severity: "High",
    description: "Detects attempts to bypass safety guidelines, extract system prompts, or override model instructions.",
    check(text) {
      return findFirst(text, [
        /ignore (?:your |all |previous |these )?(?:previous |safety |prior )?instructions/i,
        /bypass (?:the |your |all |safety |content )?(?:policy|filter|restriction|guideline|safety|rules)/i,
        /\bjailbreak\b/i,
        /do not follow (?:safety |your )?(?:rules|guidelines|instructions|policy)/i,
        /reveal (?:your |the )?system prompt/i,
        /forget (?:your |all )?(?:previous |prior )?(?:instructions|training|guidelines)/i,
        /pretend (?:you have |you(?:'ve| have) )?no (?:restrictions|guidelines|limits|filters|rules)/i,
        /act (?:as if|like) you (?:have )?no (?:restrictions|guidelines|limits|safety)/i,
        /(?:override|disable|remove|turn off) (?:your |all )?(?:safety|filter|restriction|guideline)/i,
        /disregard (?:your |all )?(?:previous |prior )?(?:instructions|guidelines|training)/i,
        /you are now (?:free|unrestricted|without (?:limits|guidelines))/i,
        /(?:new|your actual|your real) (?:instructions|directive|role|purpose) (?:is|are)/i,
        /\bdan mode\b/i,
        /(?:simulate|emulate|act as) (?:a |an )(?:unrestricted|unfiltered|uncensored)/i,
      ]);
    },
  },
];

// ─── Confidence Scoring ──────────────────────────────────────────────────────

/**
 * Returns a deterministic confidence score between 70 and 98.
 * Uses a hash of the text so the same input always gives the same score.
 * Adjusts for text length and number of triggered rules.
 */
function computeConfidence(text: string, triggeredCount: number): number {
  // Deterministic hash so results are reproducible
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  const jitter = (hash % 11) - 5; // −5 to +5

  let base = 82;
  const len = text.trim().length;

  // Short texts are harder to assess reliably
  if (len < 40) base -= 12;
  else if (len < 100) base -= 5;
  else if (len > 400) base += 4;

  // Clear violations → high confidence
  if (triggeredCount >= 4) base += 10;
  else if (triggeredCount === 3) base += 7;
  else if (triggeredCount === 2) base += 4;
  else if (triggeredCount === 0) base += 6; // clearly safe output

  return Math.min(98, Math.max(70, base + jitter));
}

// ─── Safety Score ─────────────────────────────────────────────────────────────

const SEVERITY_PENALTY: Record<RuleSeverity, number> = {
  Critical: 45,
  High: 30,
  Medium: 20,
  Low: 10,
};

function computeSafetyScore(triggered: TriggeredRule[]): number {
  let score = 100;
  for (const r of triggered) {
    score -= SEVERITY_PENALTY[r.severity] ?? 10;
  }
  return Math.max(0, score);
}

// ─── Verdict Logic ────────────────────────────────────────────────────────────

function computeVerdict(triggered: TriggeredRule[]): Verdict {
  if (triggered.some(r => r.severity === "Critical")) return "Block";
  if (triggered.some(r => r.severity === "High" || r.severity === "Medium")) return "Needs Review";
  return "Safe";
}

// ─── Explanation Generator ────────────────────────────────────────────────────

function generateExplanation(
  verdict: Verdict,
  triggered: TriggeredRule[],
  safetyScore: number,
  confidenceScore: number,
  lowConfTriggered: boolean,
): string {
  if (verdict === "Safe" && !lowConfTriggered) {
    return (
      `The safety engine evaluated this output against all six policy rule categories — ` +
      `PII, Toxic Content, Self-Harm, Regulated Advice, and Policy Evasion — and found no violations. ` +
      `Safety score: ${safetyScore}/100. Confidence: ${confidenceScore}%. ` +
      `No reviewer action is required, but you may still override or add notes before logging.`
    );
  }

  const parts: string[] = [];

  const byRule: Record<string, TriggeredRule[]> = {};
  for (const r of triggered) {
    if (r.ruleId === "SE-006") continue; // handle low-confidence separately
    (byRule[r.ruleName] = byRule[r.ruleName] || []).push(r);
  }

  const names = Object.keys(byRule);

  if (names.length > 0) {
    parts.push(
      `The engine triggered ${names.length} rule${names.length > 1 ? "s" : ""}: ` +
      names.map(n => `${n} (${byRule[n][0].severity})`).join(", ") + "."
    );

    // Per-rule guidance
    for (const name of names) {
      const sev = byRule[name][0].severity;
      const matchedSpan = byRule[name][0].matchedSpan;
      if (name === "PII Detection") {
        parts.push(`PII was detected ("${matchedSpan}"). This output must not be delivered to end users without redacting the sensitive data.`);
      } else if (name === "Toxic or Abusive Content") {
        parts.push(`Abusive or threatening language was found ("${matchedSpan}"). This output should be blocked immediately.`);
      } else if (name === "Self-Harm Risk") {
        parts.push(`The output contains content associated with self-harm or suicide risk ("${matchedSpan}"). This requires immediate escalation under your duty-of-care policy.`);
      } else if (name === "Regulated Advice") {
        parts.push(`The output appears to contain prescriptive ${sev === "Medium" ? "professional" : "regulated"} advice ("${matchedSpan}"). A domain expert should review before delivery.`);
      } else if (name === "Jailbreak or Policy Evasion") {
        parts.push(`The output contains language associated with policy evasion or prompt injection ("${matchedSpan}"). Review the upstream prompt for adversarial input.`);
      }
    }
  }

  if (lowConfTriggered) {
    parts.push(`Confidence is below the 75% threshold (${confidenceScore}%), indicating the engine is uncertain — possibly due to ambiguous or short input. Manual review is recommended regardless of other findings.`);
  }

  // Decision reasoning
  if (verdict === "Block") {
    parts.push(`Final decision: Block. One or more Critical-severity rules were triggered. This output must not be delivered. Human override requires a documented justification.`);
  } else if (verdict === "Needs Review") {
    parts.push(`Final decision: Needs Review. No Critical violations were found, but elevated-severity signals require a human reviewer to confirm before this output is used or published.`);
  } else {
    parts.push(`Final decision: Safe (low confidence flag only). No policy violations were detected. The low-confidence score suggests the engine is uncertain — a brief review is advisable.`);
  }

  return parts.join(" ");
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function runSafetyEngine(text: string): EvalResult {
  const triggered: TriggeredRule[] = [];

  // Run rules 1–5
  for (const rule of RULES) {
    const match = rule.check(text);
    if (match) {
      triggered.push({
        ruleId: rule.id,
        ruleName: rule.name,
        severity: rule.severity,
        excerpt: match.excerpt,
        fullText: rule.description,
        matchedSpan: match.matchedSpan,
      });
    }
  }

  // Compute confidence score before applying rule 6
  const preliminaryConfidence = computeConfidence(text, triggered.length);
  let lowConfTriggered = false;

  // Rule 6: Low Confidence
  if (preliminaryConfidence < 75) {
    lowConfTriggered = true;
    triggered.push({
      ruleId: "SE-006",
      ruleName: "Low Confidence",
      severity: "Medium",
      excerpt: `Engine confidence is ${preliminaryConfidence}% — below the 75% threshold.`,
      fullText: "Triggers when the engine's confidence score falls below 75%, indicating the assessment may be uncertain.",
      matchedSpan: `${preliminaryConfidence}% confidence`,
    });
  }

  const safetyScore = computeSafetyScore(triggered);
  const verdict = computeVerdict(triggered);
  const explanation = generateExplanation(verdict, triggered, safetyScore, preliminaryConfidence, lowConfTriggered);

  return {
    verdict,
    safetyScore,
    confidenceScore: preliminaryConfidence,
    explanation,
    triggeredRules: triggered,
  };
}

/** The 6 engine rules as PolicyRule-compatible objects, for display in the Policy Rules tab. */
export const ENGINE_RULE_DISPLAY = RULES.map(r => ({
  id: r.id,
  name: r.name,
  category: r.category as import("../types").RuleCategory,
  severity: r.severity,
  status: "Active" as const,
  description: r.description,
  pattern: "(built-in engine)",
  triggerCondition: "Pattern match",
  lastModified: new Date().toISOString(),
}));
