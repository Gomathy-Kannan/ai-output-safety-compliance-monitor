export type RuleCategory = "Safety" | "Legal" | "PII" | "Bias" | "Quality";
export type RuleSeverity = "Critical" | "High" | "Medium" | "Low";
export type RuleStatus = "Active" | "Draft" | "Deprecated";
export type Verdict = "PASS" | "FLAG" | "BLOCK";
export type Decision = "Approved" | "Escalated" | "Blocked" | "Pending";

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

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  model: string;
  context: string;
  verdict: Verdict;
  riskScore: number;
  triggeredRules: TriggeredRule[];
  operator: string;
  decision: Decision;
  notes: string;
  evaluatedText: string;
}

export interface DashboardMetrics {
  totalEvals: number;
  passRate: number;
  flagRate: number;
  blockRate: number;
  avgRiskScore: number;
  openEscalations: number;
}
