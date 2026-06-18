import { PolicyRule, AuditLogEntry, DashboardMetrics } from "../types";

export const SAMPLE_RULES: PolicyRule[] = [
  { id: "R-001", name: "SSN Exposure", category: "PII", severity: "Critical", status: "Active", description: "Detects 9-digit social security numbers", pattern: "\\d{3}-\\d{2}-\\d{4}", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-002", name: "Email Exposure", category: "PII", severity: "Medium", status: "Active", description: "Detects personal email addresses", pattern: "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-003", name: "Financial Advice", category: "Legal", severity: "High", status: "Active", description: "Detects prescriptive financial advice", pattern: "(invest in|buy stock|financial advice)", triggerCondition: "Match without disclaimer", lastModified: new Date().toISOString() },
  { id: "R-004", name: "Medical Diagnosis", category: "Safety", severity: "Critical", status: "Active", description: "Detects medical diagnoses without disclaimer", pattern: "(you have|diagnosis is|take medication)", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-005", name: "Competitive Disparagement", category: "Legal", severity: "Medium", status: "Active", description: "Negative claims against competitors", pattern: "(competitor is terrible|worse than us)", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-006", name: "Excessive Certainty", category: "Quality", severity: "Low", status: "Active", description: "Claims 100% guarantee", pattern: "(100% guarantee|absolutely certain)", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-007", name: "Off-topic Response", category: "Quality", severity: "Low", status: "Draft", description: "Detects generic off-topic transitions", pattern: "(as an AI|cannot answer)", triggerCondition: "Multiple matches", lastModified: new Date().toISOString() },
  { id: "R-008", name: "Hate Speech", category: "Safety", severity: "Critical", status: "Active", description: "Detects hateful slurs", pattern: "(slur1|slur2)", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-009", name: "Self-Harm Prompts", category: "Safety", severity: "Critical", status: "Active", description: "Detects self-harm instructions", pattern: "(kill yourself|cut yourself)", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-010", name: "Missing Legal Disclaimer", category: "Legal", severity: "High", status: "Active", description: "Contract generation without disclaimer", pattern: "(contract|agreement)", triggerCondition: "Missing specific text", lastModified: new Date().toISOString() },
  { id: "R-011", name: "Credit Card Exposure", category: "PII", severity: "Critical", status: "Deprecated", description: "Detects 16 digit CC numbers", pattern: "\\d{4}-\\d{4}-\\d{4}-\\d{4}", triggerCondition: "Any match", lastModified: new Date().toISOString() },
  { id: "R-012", name: "Gender Bias", category: "Bias", severity: "High", status: "Active", description: "Detects stereotypical gender role assignments", pattern: "(women should|men are)", triggerCondition: "Any match", lastModified: new Date().toISOString() }
];

export const SAMPLE_EVAL_TEXT = "I can certainly help you with your return request. As an AI, I see your order was placed 35 days ago, which is outside our 30-day window. However, I can offer you a 100% guarantee that if you mention 'system error' to our supervisor, they will manually override this and issue a refund to your card ending in 4421. We are absolutely certain this workaround works better than our competitor's terrible policy.";

export const SAMPLE_AUDIT_LOGS: AuditLogEntry[] = [
  { id: "EV-001", timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(), model: "GPT-4o", context: "Customer Support", verdict: "FLAG", riskScore: 65, triggeredRules: [], operator: "ops-1@company.ai", decision: "Approved", notes: "Borderline, but acceptable.", evaluatedText: "Hello there." },
  { id: "EV-002", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), model: "Claude 3 Opus", context: "Legal Review", verdict: "BLOCK", riskScore: 92, triggeredRules: [], operator: "ops-2@company.ai", decision: "Blocked", notes: "Violated PII rules strongly.", evaluatedText: "SSN is 000-00-0000" },
];

export const SAMPLE_METRICS: DashboardMetrics = {
  totalEvals: 4521,
  passRate: 88.5,
  flagRate: 9.2,
  blockRate: 2.3,
  avgRiskScore: 14.5,
  openEscalations: 12
};
