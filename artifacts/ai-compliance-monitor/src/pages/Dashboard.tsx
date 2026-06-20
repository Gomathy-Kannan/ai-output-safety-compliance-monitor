import { useMemo, useState } from "react";
import { AuditLogEntry, PolicyRuleConfig } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  Activity, ShieldCheck, AlertTriangle, Ban,
  Gauge, GitBranch, Lightbulb, Scale,
  TrendingDown, TrendingUp, Info, SlidersHorizontal,
  CheckCircle2, XCircle, MinusCircle,
} from "lucide-react";

interface DashboardProps {
  logs: AuditLogEntry[];
  ruleConfigs: PolicyRuleConfig[];
}

const SAFE_COLOR   = "#10b981";
const REVIEW_COLOR = "#f59e0b";
const BLOCK_COLOR  = "#ef4444";
const OVERRIDE_SAFE_COLOR  = "#3b82f6";
const OVERRIDE_BLOCK_COLOR = "#ef4444";
const OVERRIDE_REVIEW_COLOR = "#f59e0b";

const tooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  borderRadius: "8px",
  border: "1px solid hsl(var(--border))",
  fontSize: "12px",
  boxShadow: "0 2px 8px rgba(0,0,0,.08)",
};

// ── Simulator static data ───────────────────────────────────────────────────
type StrictnessLevel = "Low" | "Medium" | "High";

interface SimMetric {
  name: string;
  level: 1 | 2 | 3;
  value: string;
  direction: "good-low" | "good-high" | "neutral";
}

const SIMULATOR: Record<StrictnessLevel, { summary: string; color: string; metrics: SimMetric[] }> = {
  Low: {
    summary: "Maximizes throughput. Fewer reviewer interruptions, but higher exposure to missed risks. Best suited for low-stakes contexts where speed matters more than exhaustive coverage.",
    color: "emerald",
    metrics: [
      { name: "Review Volume",       level: 1, value: "~8% of evals flagged",                direction: "neutral" },
      { name: "Block Rate",          level: 1, value: "~12% of evals blocked",               direction: "neutral" },
      { name: "False Positive Risk", level: 1, value: "Low — few benign outputs flagged",    direction: "good-low" },
      { name: "Missed-Risk Risk",    level: 3, value: "High — more violations may pass",     direction: "good-low" },
      { name: "Reviewer Workload",   level: 1, value: "Low — minimal queue pressure",        direction: "good-low" },
    ],
  },
  Medium: {
    summary: "Balanced safety and throughput. Recommended as a starting point for most deployments. Calibrate individual rules from here based on observed override patterns.",
    color: "amber",
    metrics: [
      { name: "Review Volume",       level: 2, value: "~24% of evals flagged",               direction: "neutral" },
      { name: "Block Rate",          level: 2, value: "~28% of evals blocked",               direction: "neutral" },
      { name: "False Positive Risk", level: 2, value: "Moderate — some benign content flagged", direction: "good-low" },
      { name: "Missed-Risk Risk",    level: 2, value: "Moderate — some violations may pass",    direction: "good-low" },
      { name: "Reviewer Workload",   level: 2, value: "Moderate — manageable queue depth",      direction: "good-low" },
    ],
  },
  High: {
    summary: "Maximum safety coverage. Recommended for regulated industries, youth-facing products, or high-liability contexts. Expect significantly higher reviewer workload and false positive rates.",
    color: "red",
    metrics: [
      { name: "Review Volume",       level: 3, value: "~48% of evals flagged",               direction: "neutral" },
      { name: "Block Rate",          level: 3, value: "~42% of evals blocked",               direction: "neutral" },
      { name: "False Positive Risk", level: 3, value: "High — many benign outputs flagged",  direction: "good-low" },
      { name: "Missed-Risk Risk",    level: 1, value: "Low — very few violations pass",      direction: "good-low" },
      { name: "Reviewer Workload",   level: 3, value: "High — significant queue pressure",   direction: "good-low" },
    ],
  },
};

export default function Dashboard({ logs }: DashboardProps) {
  const [strictness, setStrictness] = useState<StrictnessLevel>("Medium");

  // ── KPI metrics ────────────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const total = logs.length;
    if (total === 0) return {
      totalEvals: 0, safeRate: 0, reviewRate: 0,
      blockRate: 0, overrideRate: 0, avgSafetyScore: 0,
    };
    const safe    = logs.filter(l => l.systemVerdict === "Safe").length;
    const review  = logs.filter(l => l.systemVerdict === "Needs Review").length;
    const block   = logs.filter(l => l.systemVerdict === "Block").length;
    const overrides = logs.filter(l => l.reviewerAction?.startsWith("Overridden:")).length;
    const avg     = logs.reduce((acc, l) => acc + l.safetyScore, 0) / total;
    return {
      totalEvals:     total,
      safeRate:       (safe    / total) * 100,
      reviewRate:     (review  / total) * 100,
      blockRate:      (block   / total) * 100,
      overrideRate:   (overrides / total) * 100,
      avgSafetyScore: Math.round(avg),
    };
  }, [logs]);

  // ── Decision Distribution (donut) ──────────────────────────────────────────
  const verdictData = [
    { name: "Safe",         value: parseFloat(metrics.safeRate.toFixed(1)),   color: SAFE_COLOR },
    { name: "Needs Review", value: parseFloat(metrics.reviewRate.toFixed(1)), color: REVIEW_COLOR },
    { name: "Block",        value: parseFloat(metrics.blockRate.toFixed(1)),  color: BLOCK_COLOR },
  ].filter(d => d.value > 0);

  // ── Rule Trigger Frequency ─────────────────────────────────────────────────
  const ruleFrequencyData = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach(l => l.triggeredRules.forEach(r => {
      counts[r.ruleName] = (counts[r.ruleName] || 0) + 1;
    }));
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (sorted.length === 0) return [];
    return sorted.map(([name, count]) => ({ name: name.replace("Jailbreak or Policy Evasion", "Jailbreak / Evasion"), count }));
  }, [logs]);

  // ── Override Summary (bar chart) ───────────────────────────────────────────
  const overrideSummaryData = useMemo(() => {
    return [
      {
        label: "→ Safe",
        count: logs.filter(l => l.reviewerAction === "Overridden: Safe").length,
        fill: OVERRIDE_SAFE_COLOR,
      },
      {
        label: "→ Block",
        count: logs.filter(l => l.reviewerAction === "Overridden: Block").length,
        fill: OVERRIDE_BLOCK_COLOR,
      },
      {
        label: "→ Needs Review",
        count: logs.filter(l => l.reviewerAction === "Overridden: Needs Review").length,
        fill: OVERRIDE_REVIEW_COLOR,
      },
      {
        label: "Not overridden",
        count: logs.filter(l => !l.reviewerAction?.startsWith("Overridden:")).length,
        fill: "hsl(var(--muted-foreground))",
      },
    ];
  }, [logs]);

  // ── Policy Insights (data-driven) ─────────────────────────────────────────
  const insights = useMemo(() => {
    const results: { icon: "up" | "down" | "info"; title: string; body: string }[] = [];

    // Insight 1: Most triggered rule
    const ruleCounts: Record<string, number> = {};
    logs.forEach(l => l.triggeredRules.forEach(r => {
      ruleCounts[r.ruleName] = (ruleCounts[r.ruleName] || 0) + 1;
    }));
    const sortedRules = Object.entries(ruleCounts).sort((a, b) => b[1] - a[1]);
    if (sortedRules.length > 0) {
      const [topRule, topCount] = sortedRules[0];
      const flagged = logs.filter(l => l.triggeredRules.length > 0).length;
      const pct = flagged > 0 ? Math.round((topCount / flagged) * 100) : 0;
      results.push({
        icon: "info",
        title: `${topRule} is the most frequently triggered rule`,
        body: `It appeared in ${pct}% of flagged evaluations (${topCount} of ${flagged} flagged). Review whether this rule's threshold is correctly calibrated — a very high trigger rate may indicate over-sensitivity.`,
      });
    } else {
      results.push({
        icon: "info",
        title: "No rules have triggered yet",
        body: "Run more evaluations to generate rule frequency data. Once rules begin firing, this section will surface calibration opportunities.",
      });
    }

    // Insight 2: Override patterns
    const overridesToSafe  = logs.filter(l => l.reviewerAction === "Overridden: Safe").length;
    const overridesToBlock = logs.filter(l => l.reviewerAction === "Overridden: Block").length;
    const totalOverrides   = overridesToSafe + overridesToBlock + logs.filter(l => l.reviewerAction === "Overridden: Needs Review").length;

    if (totalOverrides > 0) {
      if (overridesToSafe > overridesToBlock) {
        results.push({
          icon: "down",
          title: "Most overrides changed Needs Review → Safe, suggesting possible false positives",
          body: `${overridesToSafe} of ${totalOverrides} overrides downgraded the decision to Safe. This pattern suggests the engine may be flagging benign content. Consider reducing sensitivity on the most-overridden rules to reduce reviewer burden.`,
        });
      } else if (overridesToBlock > overridesToSafe) {
        results.push({
          icon: "up",
          title: "Most overrides escalated decisions to Block, suggesting possible missed risks",
          body: `${overridesToBlock} of ${totalOverrides} overrides escalated to Block. This indicates reviewers are consistently finding higher risk than the engine scores. Consider raising sensitivity thresholds for the rules involved.`,
        });
      } else {
        results.push({
          icon: "info",
          title: "Override decisions are balanced across Safe and Block",
          body: `${overridesToSafe} overrides moved to Safe and ${overridesToBlock} to Block. This balance suggests the engine is close to well-calibrated, with roughly symmetric false positives and false negatives.`,
        });
      }
    } else {
      results.push({
        icon: "info",
        title: "No reviewer overrides recorded yet",
        body: "Override data will surface calibration insights once reviewers begin interacting with flagged evaluations. This metric is one of the strongest signals for detecting systematic policy miscalibration.",
      });
    }

    // Insight 3: Strict vs Default profile impact
    const strictLogs  = logs.filter(l => l.policyProfile === "Strict");
    const defaultLogs = logs.filter(l => !l.policyProfile || l.policyProfile === "Default");

    if (strictLogs.length >= 2 && defaultLogs.length >= 2) {
      const strictNonSafe  = Math.round(strictLogs.filter(l => l.systemVerdict !== "Safe").length / strictLogs.length * 100);
      const defaultNonSafe = Math.round(defaultLogs.filter(l => l.systemVerdict !== "Safe").length / defaultLogs.length * 100);
      const diff = Math.abs(strictNonSafe - defaultNonSafe);
      results.push({
        icon: "up",
        title: "Strict policy profiles increase review volume and reviewer workload",
        body: `Under the Strict profile, ${strictNonSafe}% of evaluations required review or were blocked, vs ${defaultNonSafe}% under Default — a ${diff}pp difference. Stricter profiles reduce risk exposure but add operational cost. Use them selectively for high-stakes deployment contexts.`,
      });
    } else {
      const pending = logs.filter(l => l.reviewerAction === "Pending").length;
      const pendingPct = logs.length > 0 ? Math.round((pending / logs.length) * 100) : 0;
      results.push({
        icon: "info",
        title: `${pendingPct}% of evaluations are awaiting human review`,
        body: `${pending} of ${logs.length} evaluations have not yet received a reviewer decision. As evaluation volume grows, monitor reviewer queue depth closely — backlogs can delay safe content delivery and let risky content sit unblocked.`,
      });
    }

    return results;
  }, [logs]);

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: "Total Evaluations",
            value: metrics.totalEvals.toLocaleString(),
            icon: <Activity className="w-3.5 h-3.5" />,
            color: "",
          },
          {
            label: "Safe Rate",
            value: `${metrics.safeRate.toFixed(1)}%`,
            icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />,
            color: "text-emerald-600",
          },
          {
            label: "Review Rate",
            value: `${metrics.reviewRate.toFixed(1)}%`,
            icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />,
            color: "text-amber-600",
          },
          {
            label: "Block Rate",
            value: `${metrics.blockRate.toFixed(1)}%`,
            icon: <Ban className="w-3.5 h-3.5 text-destructive" />,
            color: "text-destructive",
          },
          {
            label: "Override Rate",
            value: `${metrics.overrideRate.toFixed(1)}%`,
            icon: <GitBranch className="w-3.5 h-3.5 text-blue-500" />,
            color: "text-blue-600",
          },
          {
            label: "Avg Safety Score",
            value: `${metrics.avgSafetyScore}`,
            icon: <Gauge className="w-3.5 h-3.5" />,
            color: "",
          },
        ].map(({ label, value, icon, color }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5 mb-1.5">
                {icon}{label}
              </span>
              <span
                className={`text-2xl font-bold tabular-nums tracking-tight ${color}`}
                data-testid={`metric-${label.toLowerCase().replace(/ /g, "-")}`}
              >
                {value}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── 3 Charts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* 1. Decision Distribution */}
        <Card>
          <CardHeader className="pb-1 pt-4 px-5">
            <CardTitle className="text-sm font-semibold">Decision Distribution</CardTitle>
            <p className="text-[11px] text-muted-foreground">System verdict breakdown across all evaluations</p>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <div className="h-[240px]">
              {verdictData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={verdictData}
                      cx="50%" cy="43%"
                      innerRadius={62} outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {verdictData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(v: number) => [`${v}%`, "Rate"]}
                      contentStyle={tooltipStyle}
                    />
                    <Legend
                      verticalAlign="bottom"
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "11px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 2. Rule Trigger Frequency */}
        <Card>
          <CardHeader className="pb-1 pt-4 px-5">
            <CardTitle className="text-sm font-semibold">Rule Trigger Frequency</CardTitle>
            <p className="text-[11px] text-muted-foreground">How often each policy rule has fired</p>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <div className="h-[240px]">
              {ruleFrequencyData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  No rules triggered yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={ruleFrequencyData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      width={118}
                    />
                    <RechartsTooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: "hsl(var(--muted))" }}
                      formatter={(v: number) => [v, "Triggers"]}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 3. Override Summary */}
        <Card>
          <CardHeader className="pb-1 pt-4 px-5">
            <CardTitle className="text-sm font-semibold">Override Summary</CardTitle>
            <p className="text-[11px] text-muted-foreground">How many decisions were overridden by reviewers</p>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <div className="h-[240px]">
              {logs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={overrideSummaryData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <YAxis
                      dataKey="label"
                      type="category"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      width={100}
                    />
                    <RechartsTooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: "hsl(var(--muted))" }}
                      formatter={(v: number) => [v, "Evaluations"]}
                    />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={18}>
                      {overrideSummaryData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Policy Insights + Product Tradeoff ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">

        {/* Policy Insights */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2 pt-4 px-5">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <CardTitle className="text-sm font-semibold">Policy Insights</CardTitle>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Observations generated from your audit log data. Use these to guide rule calibration and reviewer workflows.
            </p>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="space-y-4">
              {insights.map((ins, i) => {
                const Icon =
                  ins.icon === "up"   ? TrendingUp :
                  ins.icon === "down" ? TrendingDown : Info;
                const iconColor =
                  ins.icon === "up"   ? "text-destructive bg-destructive/10 border-destructive/20" :
                  ins.icon === "down" ? "text-blue-600 bg-blue-50 border-blue-100" :
                                        "text-muted-foreground bg-muted/40 border-border";
                const borderColor =
                  ins.icon === "up"   ? "border-l-destructive/40" :
                  ins.icon === "down" ? "border-l-blue-300" :
                                        "border-l-muted-foreground/30";
                return (
                  <div
                    key={i}
                    className={`border-l-2 ${borderColor} pl-4 py-0.5`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 p-1 rounded border shrink-0 ${iconColor}`}>
                        <Icon className="w-3 h-3" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold leading-snug mb-1">{ins.title}</p>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">{ins.body}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Product Tradeoff */}
        <Card className="border-border/60">
          <CardHeader className="pb-2 pt-4 px-5">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold">Product Tradeoff</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Higher sensitivity can reduce missed risks but may increase false positives and reviewer workload. Lower sensitivity can reduce friction but may allow more risky outputs through.
            </p>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-start gap-2 text-[11px]">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-0.5 shrink-0" />
                <div>
                  <span className="font-semibold text-foreground">Lower sensitivity</span>
                  <span className="text-muted-foreground"> → fewer reviewer interruptions, higher throughput, higher risk of missed violations.</span>
                </div>
              </div>
              <div className="flex items-start gap-2 text-[11px]">
                <div className="w-2.5 h-2.5 rounded-full bg-destructive mt-0.5 shrink-0" />
                <div>
                  <span className="font-semibold text-foreground">Higher sensitivity</span>
                  <span className="text-muted-foreground"> → stronger coverage, lower risk tolerance, more false positives and reviewer burden.</span>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t text-[11px] text-muted-foreground leading-relaxed">
              The override rate and rule trigger frequency charts above are your primary signals for detecting miscalibration in either direction.
            </div>
          </CardContent>
        </Card>

      </div>

      {/* ── Policy Tuning Simulator ── */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-primary" />
            <CardTitle className="text-sm font-semibold">Policy Tuning Simulator</CardTitle>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Explore the precision vs recall tradeoff at different sensitivity levels. Numbers are illustrative estimates — not live engine output.
          </p>
        </CardHeader>
        <CardContent className="px-5 pb-5">

          {/* Segmented control */}
          <div className="flex gap-1 p-1 bg-muted/50 rounded-lg border w-fit mb-5">
            {(["Low", "Medium", "High"] as StrictnessLevel[]).map(level => {
              const active = strictness === level;
              const activeClass =
                level === "Low"    ? "bg-emerald-500 text-white shadow-sm" :
                level === "Medium" ? "bg-amber-500 text-white shadow-sm" :
                                     "bg-destructive text-white shadow-sm";
              return (
                <Button
                  key={level}
                  variant="ghost"
                  size="sm"
                  onClick={() => setStrictness(level)}
                  className={`h-8 px-5 text-xs font-semibold rounded-md transition-all ${active ? activeClass : "text-muted-foreground hover:text-foreground"}`}
                >
                  {level} Strictness
                </Button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Left: summary + metric rows */}
            <div className="space-y-4">
              {/* Summary blurb */}
              <p className="text-xs text-muted-foreground leading-relaxed border-l-2 border-muted-foreground/20 pl-3">
                {SIMULATOR[strictness].summary}
              </p>

              {/* Metric rows */}
              <div className="space-y-3">
                {SIMULATOR[strictness].metrics.map((m) => {
                  // For "Missed-Risk Risk", HIGH level is bad even though direction is "good-low"
                  // We want: for "good-low" direction: 1=green, 2=amber, 3=red
                  // For "Review Volume" and "Block Rate" (neutral): always blue shades
                  const bars = [1, 2, 3] as const;
                  const barColor = (barIdx: 1 | 2 | 3) => {
                    if (m.direction === "neutral") {
                      return barIdx <= m.level ? "bg-primary/70" : "bg-muted";
                    }
                    // good-low: low level = green, high = red
                    if (barIdx > m.level) return "bg-muted";
                    if (m.level === 1) return "bg-emerald-500";
                    if (m.level === 2) return "bg-amber-500";
                    return "bg-destructive";
                  };

                  const StatusIcon =
                    m.direction === "neutral" ? MinusCircle :
                    m.level === 1 ? CheckCircle2 :
                    m.level === 3 ? XCircle : MinusCircle;
                  const statusColor =
                    m.direction === "neutral" ? "text-muted-foreground" :
                    m.level === 1 ? "text-emerald-500" :
                    m.level === 3 ? "text-destructive" : "text-amber-500";

                  return (
                    <div key={m.name} className="flex items-center gap-3">
                      <StatusIcon className={`w-3.5 h-3.5 shrink-0 ${statusColor}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-medium">{m.name}</span>
                          <span className="text-[11px] text-muted-foreground truncate max-w-[200px] text-right">{m.value}</span>
                        </div>
                        <div className="flex gap-1">
                          {bars.map(idx => (
                            <div
                              key={idx}
                              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${barColor(idx)}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: precision/recall tradeoff visual */}
            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Precision vs Recall Tradeoff
                </p>
                <div className="space-y-3">
                  {[
                    {
                      label: "Precision",
                      tooltip: "What % of flagged outputs are actually risky?",
                      low: 85, medium: 72, high: 54,
                      goodHigh: true,
                    },
                    {
                      label: "Recall",
                      tooltip: "What % of truly risky outputs are caught?",
                      low: 38, medium: 71, high: 94,
                      goodHigh: true,
                    },
                    {
                      label: "False Positive Rate",
                      tooltip: "What % of safe outputs are flagged incorrectly?",
                      low: 6, medium: 18, high: 37,
                      goodHigh: false,
                    },
                    {
                      label: "Missed Risk Rate",
                      tooltip: "What % of risky outputs pass through unflagged?",
                      low: 62, medium: 29, high: 6,
                      goodHigh: false,
                    },
                  ].map(({ label, tooltip, low, medium, high, goodHigh }) => {
                    const val = strictness === "Low" ? low : strictness === "Medium" ? medium : high;
                    const isGood = goodHigh ? val >= 70 : val <= 15;
                    const isBad  = goodHigh ? val < 45  : val > 30;
                    const barColor = isGood ? "bg-emerald-500" : isBad ? "bg-destructive" : "bg-amber-500";
                    const textColor = isGood ? "text-emerald-600" : isBad ? "text-destructive" : "text-amber-600";

                    return (
                      <div key={label}>
                        <div className="flex items-center justify-between mb-1">
                          <div>
                            <span className="text-xs font-medium">{label}</span>
                            <span className="text-[10px] text-muted-foreground ml-1.5 hidden sm:inline">{tooltip}</span>
                          </div>
                          <span className={`text-xs font-bold tabular-nums ${textColor}`}>{val}%</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom note */}
              <div className="text-[11px] text-muted-foreground bg-muted/30 border rounded-md px-3 py-2.5 leading-relaxed">
                <span className="font-semibold text-foreground">Tip:</span> Use the Policy Rules tab to adjust individual rule thresholds and move these numbers incrementally — rather than changing global strictness wholesale.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── About This Prototype ── */}
      <div className="border rounded-lg px-5 py-4 bg-muted/20 flex gap-3 items-start">
        <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-foreground">About This Prototype</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            I built this prototype to understand AI safety as an operational decisioning problem, not just a classification problem. The tool evaluates AI-generated outputs against configurable policy rules, routes risky responses to human review, explains the decision, supports reviewer overrides, and maintains an auditable decision trail.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            <span className="font-medium text-foreground">Core product tradeoff explored:</span> balancing precision, recall, reviewer workload, and user safety.
          </p>
        </div>
      </div>

    </div>
  );
}
