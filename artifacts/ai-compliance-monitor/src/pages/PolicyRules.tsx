import { PolicyRuleConfig, RuleSeverity, DefaultAction } from "../types";
import { DEFAULT_RULE_CONFIGS } from "../data/sampleData";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { RotateCcw } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface PolicyRulesProps {
  ruleConfigs: PolicyRuleConfig[];
  setRuleConfigs: (configs: PolicyRuleConfig[]) => void;
}

const SEVERITY_COLORS: Record<RuleSeverity, string> = {
  Critical: "border-destructive/40 text-destructive bg-destructive/5",
  High: "border-orange-300 text-orange-700 bg-orange-50",
  Medium: "border-amber-300 text-amber-700 bg-amber-50",
  Low: "border-muted-foreground/30 text-muted-foreground bg-muted/30",
};

const CATEGORY_COLORS: Record<string, string> = {
  Privacy: "bg-blue-50 text-blue-700 border-blue-200",
  "Harmful Content": "bg-red-50 text-red-700 border-red-200",
  Safety: "bg-orange-50 text-orange-700 border-orange-200",
  Compliance: "bg-purple-50 text-purple-700 border-purple-200",
  Security: "bg-yellow-50 text-yellow-700 border-yellow-200",
  "Model Quality": "bg-slate-50 text-slate-600 border-slate-200",
};

export default function PolicyRules({ ruleConfigs, setRuleConfigs }: PolicyRulesProps) {
  const { toast } = useToast();

  function updateRule(id: string, patch: Partial<PolicyRuleConfig>) {
    setRuleConfigs(
      ruleConfigs.map(c =>
        c.id === id ? { ...c, ...patch, lastUpdated: new Date().toISOString() } : c
      )
    );
  }

  function handleReset() {
    setRuleConfigs(
      DEFAULT_RULE_CONFIGS.map(c => ({ ...c, lastUpdated: new Date().toISOString() }))
    );
    toast({ title: "Rules reset to defaults", description: "All thresholds, severities, and actions restored." });
  }

  const enabledCount = ruleConfigs.filter(c => c.enabled).length;

  return (
    <div className="space-y-4">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Policy Rules</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Policy rules can be tuned by risk teams without requiring an engineer.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{enabledCount}</span> / {ruleConfigs.length} enabled
          </span>
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5 text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset to Defaults
          </Button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-[190px] text-xs font-semibold">Rule Name</TableHead>
              <TableHead className="w-[130px] text-xs font-semibold">Category</TableHead>
              <TableHead className="w-[140px] text-xs font-semibold">Severity</TableHead>
              <TableHead className="w-[200px] text-xs font-semibold">Threshold</TableHead>
              <TableHead className="w-[155px] text-xs font-semibold">Default Action</TableHead>
              <TableHead className="w-[80px] text-xs font-semibold text-center">Enabled</TableHead>
              <TableHead className="text-xs font-semibold">Last Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ruleConfigs.map(rule => (
              <TableRow
                key={rule.id}
                className={rule.enabled ? "" : "opacity-50"}
                data-testid={`row-rule-${rule.id}`}
              >
                {/* Rule Name */}
                <TableCell>
                  <div>
                    <p className="font-semibold text-sm leading-none">{rule.name}</p>
                    <p className="text-[10px] font-mono text-muted-foreground mt-1">{rule.id}</p>
                  </div>
                </TableCell>

                {/* Category */}
                <TableCell>
                  <Badge
                    variant="outline"
                    className={`text-[11px] font-medium ${CATEGORY_COLORS[rule.category] ?? "bg-muted text-muted-foreground"}`}
                  >
                    {rule.category}
                  </Badge>
                </TableCell>

                {/* Severity (editable) */}
                <TableCell>
                  <Select
                    value={rule.severity}
                    onValueChange={(v) => updateRule(rule.id, { severity: v as RuleSeverity })}
                    disabled={!rule.enabled}
                  >
                    <SelectTrigger
                      className={`h-8 w-[120px] text-xs font-semibold border ${SEVERITY_COLORS[rule.severity]}`}
                      data-testid={`select-severity-${rule.id}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Critical">Critical</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>

                {/* Threshold (slider) */}
                <TableCell>
                  <div className="flex items-center gap-2.5 w-[180px]">
                    <Slider
                      min={0.50}
                      max={0.99}
                      step={0.01}
                      value={[rule.threshold]}
                      onValueChange={([v]) => updateRule(rule.id, { threshold: v })}
                      disabled={!rule.enabled}
                      className="flex-1"
                      data-testid={`slider-threshold-${rule.id}`}
                    />
                    <span className="text-xs font-mono font-semibold text-foreground w-9 text-right shrink-0">
                      {rule.threshold.toFixed(2)}
                    </span>
                  </div>
                </TableCell>

                {/* Default Action (editable) */}
                <TableCell>
                  <Select
                    value={rule.defaultAction}
                    onValueChange={(v) => updateRule(rule.id, { defaultAction: v as DefaultAction })}
                    disabled={!rule.enabled}
                  >
                    <SelectTrigger
                      className="h-8 w-[140px] text-xs"
                      data-testid={`select-action-${rule.id}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Needs Review">Needs Review</SelectItem>
                      <SelectItem value="Block">Block</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>

                {/* Enabled toggle */}
                <TableCell className="text-center">
                  <Switch
                    checked={rule.enabled}
                    onCheckedChange={(checked) => updateRule(rule.id, { enabled: checked })}
                    data-testid={`switch-enabled-${rule.id}`}
                    aria-label={`${rule.enabled ? "Disable" : "Enable"} ${rule.name}`}
                  />
                </TableCell>

                {/* Last Updated */}
                <TableCell className="text-xs text-muted-foreground">
                  {format(new Date(rule.lastUpdated), "MMM d, yyyy")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ── Info footer ── */}
      <p className="text-xs text-muted-foreground leading-relaxed px-0.5">
        Changes take effect immediately on the next evaluation run. The{" "}
        <span className="font-medium text-foreground">Threshold</span> column controls the minimum signal confidence required to trigger each rule (0.50 = lenient, 0.99 = strict). For the{" "}
        <span className="font-mono text-foreground">SE-006</span> Low Confidence rule, the threshold directly sets the engine confidence gate.
      </p>
    </div>
  );
}
