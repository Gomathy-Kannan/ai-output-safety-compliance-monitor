export type RuleCategory = "Safety" | "Legal" | "PII" | "Bias" | "Quality";
export type DefaultAction = "Needs Review" | "Block";

export interface PolicyRuleConfig {
  id: string;
  name: string;
  category: string;
  severity: RuleSeverity;
  threshold: number;       // 0–1 (e.g. 0.75 = 75% confidence gate)
  defaultAction: DefaultAction;
  enabled: boolean;
  lastUpdated: string;     // ISO date string
}
export type RuleSeverity = "Critical" | "High" | "Medium" | "Low";
export type RuleStatus = "Active" | "Draft" | "Deprecated";
export type Verdict = "Safe" | "Needs Review" | "Block";
export type ReviewerAction = "Approved" | "Overridden: Safe" | "Overridden: Needs Review" | "Overridden: Block" | "Escalated" | "Pending";

export interface PolicyRule {
  id: string;
  name: string;
  category: RuleCategory;
  severity: RuleSeverity;
  status: RuleStatus;
  description: string;
  pattern: string;
  triggerCondition: string;
  lastModified: string;
}

export interface TriggeredRule {
  ruleId: string;
  ruleName: string;
  severity: RuleSeverity;
  excerpt: string;
  fullText: string;
  matchedSpan: string;
}

export interface EvalResult {
  verdict: Verdict;
  safetyScore: number;
  confidenceScore: number;
  explanation: string;
  triggeredRules: TriggeredRule[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  model: string;
  context: string;
  policyProfile?: string;
  systemVerdict: Verdict;
  safetyScore: number;
  confidenceScore: number;
  explanation: string;
  triggeredRules: TriggeredRule[];
  operator: string;
  reviewerAction: ReviewerAction;
  overrideReason: string;
  evaluatedText: string;
}
