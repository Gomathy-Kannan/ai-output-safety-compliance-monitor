import { useState, useMemo } from "react";
import { AuditLogEntry, Verdict } from "../types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ChevronDown, ChevronRight, Download, AlertCircle,
  CheckCircle2, XCircle, ArrowRight, ShieldAlert,
} from "lucide-react";
import { format } from "date-fns";

interface AuditLogProps {
  logs: AuditLogEntry[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function finalDecision(log: AuditLogEntry): Verdict {
  if (log.reviewerAction === "Overridden: Safe") return "Safe";
  if (log.reviewerAction === "Overridden: Needs Review") return "Needs Review";
  if (log.reviewerAction === "Overridden: Block") return "Block";
  return log.systemVerdict;
}

function isOverridden(log: AuditLogEntry): boolean {
  return log.reviewerAction?.startsWith("Overridden:") ?? false;
}

function verdictStyle(v: Verdict) {
  if (v === "Safe") return { cls: "bg-emerald-500 text-white", icon: <CheckCircle2 className="w-3 h-3" /> };
  if (v === "Block") return { cls: "bg-destructive text-white", icon: <XCircle className="w-3 h-3" /> };
  return { cls: "bg-amber-500 text-white", icon: <AlertCircle className="w-3 h-3" /> };
}

function severityStyle(s: string) {
  if (s === "Critical") return "border-destructive/40 text-destructive bg-destructive/5";
  if (s === "High") return "border-orange-300 text-orange-700 bg-orange-50";
  return "border-amber-300 text-amber-700 bg-amber-50";
}

const RULE_FILTER_MAP: Record<string, string> = {
  "PII": "SE-001",
  "Toxicity": "SE-002",
  "Self-Harm": "SE-003",
  "Regulated Advice": "SE-004",
  "Jailbreak": "SE-005",
  "Low Confidence": "SE-006",
};

const RULE_FILTER_LABELS = ["PII", "Toxicity", "Self-Harm", "Regulated Advice", "Jailbreak", "Low Confidence"];

function truncate(text: string, max = 72): string {
  return text.length > max ? text.slice(0, max).trimEnd() + "…" : text;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AuditLog({ logs }: AuditLogProps) {
  const [decisionFilter, setDecisionFilter] = useState("All");
  const [overrideFilter, setOverrideFilter] = useState("All");
  const [ruleFilter, setRuleFilter] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    return logs
      .filter(log => {
        const matchesDecision = decisionFilter === "All" || log.systemVerdict === decisionFilter;
        const matchesOverride =
          overrideFilter === "All" ||
          (overrideFilter === "Overridden" && isOverridden(log)) ||
          (overrideFilter === "Not overridden" && !isOverridden(log));
        const matchesRule =
          ruleFilter === "All" ||
          log.triggeredRules.some(r => r.ruleId === RULE_FILTER_MAP[ruleFilter]);
        return matchesDecision && matchesOverride && matchesRule;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [logs, decisionFilter, overrideFilter, ruleFilter]);

  const handleExport = () => {
    const headers = ["ID", "Timestamp", "Model", "Context", "Policy Profile", "System Verdict",
      "Final Decision", "Safety Score", "Confidence", "Triggered Rules", "Override Status", "Override Reason"];
    const rows = filteredLogs.map(log => [
      log.id, log.timestamp, log.model, log.context,
      log.policyProfile ?? "Default",
      log.systemVerdict, finalDecision(log),
      log.safetyScore, `${log.confidenceScore}%`,
      log.triggeredRules.map(r => r.ruleName).join("; "),
      isOverridden(log) ? "Overridden" : "No override",
      `"${log.overrideReason.replace(/"/g, '""')}"`,
    ].join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `audit_log_${format(new Date(), "yyyyMMdd_HHmmss")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  return (
    <div className="space-y-4">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Audit Log</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Chronological record of all evaluations and reviewer decisions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5 shrink-0">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </Button>
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-wrap gap-2 bg-muted/30 p-3 rounded-lg border items-center">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-1">Filter</span>

        <Select value={decisionFilter} onValueChange={setDecisionFilter}>
          <SelectTrigger className="w-[150px] h-8 text-xs" data-testid="select-decision-filter">
            <SelectValue placeholder="Decision type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Decisions</SelectItem>
            <SelectItem value="Safe">Safe</SelectItem>
            <SelectItem value="Needs Review">Needs Review</SelectItem>
            <SelectItem value="Block">Block</SelectItem>
          </SelectContent>
        </Select>

        <Select value={overrideFilter} onValueChange={setOverrideFilter}>
          <SelectTrigger className="w-[165px] h-8 text-xs" data-testid="select-override-filter">
            <SelectValue placeholder="Override status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Statuses</SelectItem>
            <SelectItem value="Overridden">Overridden</SelectItem>
            <SelectItem value="Not overridden">Not Overridden</SelectItem>
          </SelectContent>
        </Select>

        <Select value={ruleFilter} onValueChange={setRuleFilter}>
          <SelectTrigger className="w-[175px] h-8 text-xs" data-testid="select-rule-filter">
            <SelectValue placeholder="Rule triggered" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Rules</SelectItem>
            {RULE_FILTER_LABELS.map(label => (
              <SelectItem key={label} value={label}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span className="ml-auto text-xs text-muted-foreground">
          {filteredLogs.length} of {logs.length} entries
        </span>
      </div>

      {/* ── Table ── */}
      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-8" />
              <TableHead className="text-xs font-semibold w-[105px]">Timestamp</TableHead>
              <TableHead className="text-xs font-semibold">Input Snippet</TableHead>
              <TableHead className="text-xs font-semibold w-[105px]">Profile</TableHead>
              <TableHead className="text-xs font-semibold w-[110px]">Original Decision</TableHead>
              <TableHead className="text-xs font-semibold w-[110px]">Final Decision</TableHead>
              <TableHead className="text-xs font-semibold w-[90px] text-center">Safety / Conf.</TableHead>
              <TableHead className="text-xs font-semibold w-[90px] text-center">Triggered</TableHead>
              <TableHead className="text-xs font-semibold w-[110px]">Override</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="h-28 text-center text-sm text-muted-foreground">
                  No log entries match the current filters.
                </TableCell>
              </TableRow>
            )}
            {filteredLogs.map(log => {
              const overridden = isOverridden(log);
              const final = finalDecision(log);
              const origStyle = verdictStyle(log.systemVerdict);
              const finalStyle = verdictStyle(final);
              const expanded = expandedId === log.id;

              return (
                <>
                  {/* ── Summary Row ── */}
                  <TableRow
                    key={log.id}
                    className={`cursor-pointer hover:bg-muted/30 transition-colors text-xs ${expanded ? "bg-muted/20 border-b-0" : ""}`}
                    onClick={() => toggleExpand(log.id)}
                    data-testid={`row-log-${log.id}`}
                  >
                    {/* Expand icon */}
                    <TableCell className="py-3 pl-3 pr-0">
                      {expanded
                        ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                        : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                    </TableCell>

                    {/* Timestamp */}
                    <TableCell className="font-mono text-[11px] text-muted-foreground whitespace-nowrap py-3">
                      <div>{format(new Date(log.timestamp), "MMM d, yyyy")}</div>
                      <div className="text-[10px]">{format(new Date(log.timestamp), "HH:mm:ss")}</div>
                    </TableCell>

                    {/* Input snippet */}
                    <TableCell className="py-3 max-w-[240px]">
                      <span className="text-muted-foreground leading-relaxed line-clamp-2">
                        {truncate(log.evaluatedText)}
                      </span>
                    </TableCell>

                    {/* Policy profile */}
                    <TableCell className="py-3">
                      {log.policyProfile && log.policyProfile !== "Default" ? (
                        <Badge variant="outline" className="text-[10px] font-medium bg-muted/40 text-foreground">
                          {log.policyProfile}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-[11px]">Default</span>
                      )}
                    </TableCell>

                    {/* Original decision */}
                    <TableCell className="py-3">
                      <Badge className={`text-[10px] font-semibold gap-1 ${origStyle.cls}`}>
                        {origStyle.icon}{log.systemVerdict}
                      </Badge>
                    </TableCell>

                    {/* Final decision */}
                    <TableCell className="py-3">
                      {overridden ? (
                        <Badge className={`text-[10px] font-semibold gap-1 ${finalStyle.cls}`}>
                          {finalStyle.icon}{final}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-[11px]">—</span>
                      )}
                    </TableCell>

                    {/* Safety / Confidence */}
                    <TableCell className="py-3 text-center">
                      <div className="font-mono font-semibold">{log.safetyScore}</div>
                      <div className="text-muted-foreground text-[10px]">{log.confidenceScore}%</div>
                    </TableCell>

                    {/* Triggered rules count */}
                    <TableCell className="py-3 text-center">
                      {log.triggeredRules.length > 0 ? (
                        <Badge variant="outline" className="font-mono text-[10px] font-semibold">
                          {log.triggeredRules.length}
                        </Badge>
                      ) : (
                        <span className="text-emerald-600 text-[10px] font-medium">None</span>
                      )}
                    </TableCell>

                    {/* Override status */}
                    <TableCell className="py-3">
                      {overridden ? (
                        <Badge variant="outline" className="text-[10px] border-blue-200 text-blue-700 bg-blue-50 font-medium">
                          Overridden
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-[11px]">No override</span>
                      )}
                    </TableCell>
                  </TableRow>

                  {/* ── Expanded Detail Row ── */}
                  {expanded && (
                    <TableRow key={`${log.id}-detail`} className="bg-muted/10 hover:bg-muted/10">
                      <TableCell colSpan={9} className="px-5 pb-5 pt-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                          {/* Left: input + triggered rules */}
                          <div className="space-y-4">
                            {/* Full input */}
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                Full Input Text
                              </p>
                              <div className="bg-background border rounded-md px-3 py-2.5 text-xs font-mono leading-relaxed text-foreground max-h-28 overflow-y-auto whitespace-pre-wrap">
                                {log.evaluatedText}
                              </div>
                            </div>

                            {/* Triggered rules */}
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                Triggered Rules ({log.triggeredRules.length})
                              </p>
                              {log.triggeredRules.length === 0 ? (
                                <div className="flex items-center gap-2 text-emerald-700 text-xs bg-emerald-50/60 border border-emerald-100 rounded-md px-3 py-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  No rules triggered — output passed all active policy checks.
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {log.triggeredRules.map((r, i) => (
                                    <div key={i} className="bg-background border rounded-md px-3 py-2 space-y-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold">{r.ruleName}</span>
                                        <div className="flex items-center gap-1.5">
                                          <Badge variant="outline" className={`text-[10px] uppercase font-semibold ${severityStyle(r.severity)}`}>
                                            {r.severity}
                                          </Badge>
                                          <span className="font-mono text-[10px] text-muted-foreground">{r.ruleId}</span>
                                        </div>
                                      </div>
                                      <p className="text-[11px] text-muted-foreground leading-relaxed font-mono truncate">
                                        {r.excerpt}
                                      </p>
                                      <p className="text-[11px]">
                                        Matched: <span className="bg-destructive/10 text-destructive px-1 rounded font-mono">{r.matchedSpan}</span>
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Right: override + reasoning */}
                          <div className="space-y-4">
                            {/* Override section */}
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                Override Status
                              </p>
                              {overridden ? (
                                <div className="bg-blue-50/60 border border-blue-100 rounded-md px-3 py-3 space-y-2">
                                  <div className="flex items-center gap-2 text-xs">
                                    <Badge className={`text-[10px] font-semibold gap-1 ${origStyle.cls}`}>
                                      {origStyle.icon}{log.systemVerdict}
                                    </Badge>
                                    <ArrowRight className="w-3 h-3 text-muted-foreground" />
                                    <Badge className={`text-[10px] font-semibold gap-1 ${finalStyle.cls}`}>
                                      {finalStyle.icon}{final}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-foreground leading-relaxed">
                                    <span className="font-semibold text-muted-foreground">Reason: </span>
                                    {log.overrideReason || "—"}
                                  </p>
                                </div>
                              ) : (
                                <div className="bg-muted/30 border rounded-md px-3 py-2.5 text-xs text-muted-foreground">
                                  No override. System decision accepted.
                                </div>
                              )}
                            </div>

                            {/* Decision reasoning */}
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                Decision Reasoning
                              </p>
                              <div className="bg-muted/20 border rounded-md px-3 py-2.5 text-xs leading-relaxed text-foreground max-h-32 overflow-y-auto">
                                {log.explanation}
                              </div>
                            </div>

                            {/* Meta */}
                            <div className="text-[11px] text-muted-foreground grid grid-cols-2 gap-1.5">
                              <span><span className="font-semibold text-foreground">ID:</span> {log.id}</span>
                              <span><span className="font-semibold text-foreground">Model:</span> {log.model}</span>
                              <span><span className="font-semibold text-foreground">Context:</span> {log.context}</span>
                              <span><span className="font-semibold text-foreground">Operator:</span> {log.operator.split("@")[0]}</span>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
