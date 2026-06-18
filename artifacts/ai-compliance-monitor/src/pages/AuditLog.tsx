import { useState, useMemo } from "react";
import { AuditLogEntry } from "../types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Download, FileJson } from "lucide-react";
import { format } from "date-fns";
import AuditLogDetail from "../components/AuditLogDetail";

interface AuditLogProps {
  logs: AuditLogEntry[];
}

function verdictBadge(verdict: string) {
  if (verdict === "Safe") return "bg-emerald-500 hover:bg-emerald-500 text-white";
  if (verdict === "Block") return "bg-destructive hover:bg-destructive text-white";
  return "bg-amber-500 hover:bg-amber-500 text-white";
}

function actionBadge(action: string) {
  if (action === "Approved") return "border-emerald-200 text-emerald-700 bg-emerald-50";
  if (action === "Escalated") return "border-amber-200 text-amber-700 bg-amber-50";
  if (action === "Overridden: Block") return "border-destructive/30 text-destructive bg-destructive/10";
  if (action === "Overridden: Safe") return "border-blue-200 text-blue-700 bg-blue-50";
  return "border-muted-foreground/30 text-muted-foreground";
}

export default function AuditLog({ logs }: AuditLogProps) {
  const [search, setSearch] = useState("");
  const [verdictFilter, setVerdictFilter] = useState("All");
  const [actionFilter, setActionFilter] = useState("All");
  const [modelFilter, setModelFilter] = useState("All");
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const filteredLogs = useMemo(() => {
    return logs
      .filter(log => {
        const matchesSearch =
          log.id.toLowerCase().includes(search.toLowerCase()) ||
          log.overrideReason.toLowerCase().includes(search.toLowerCase()) ||
          log.explanation.toLowerCase().includes(search.toLowerCase());
        const matchesVerdict = verdictFilter === "All" || log.systemVerdict === verdictFilter;
        const matchesAction = actionFilter === "All" || log.reviewerAction === actionFilter;
        const matchesModel = modelFilter === "All" || log.model === modelFilter;
        return matchesSearch && matchesVerdict && matchesAction && matchesModel;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [logs, search, verdictFilter, actionFilter, modelFilter]);

  const handleExport = () => {
    const headers = ["ID", "Timestamp", "Model", "Context", "System Verdict", "Safety Score", "Confidence", "Triggered Rules", "Reviewer Action", "Override Reason", "Operator"];
    const rows = filteredLogs.map(log => [
      log.id,
      log.timestamp,
      log.model,
      log.context,
      log.systemVerdict,
      log.safetyScore,
      `${log.confidenceScore}%`,
      log.triggeredRules.length,
      log.reviewerAction,
      `"${log.overrideReason.replace(/"/g, '""')}"`,
      log.operator,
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

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Audit Log</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Chronological record of all evaluations and reviewer decisions</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} data-testid="button-export-csv">
          <Download className="w-4 h-4 mr-2" /> Export CSV
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 bg-muted/30 p-3 rounded-lg border">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search ID, notes, explanation..."
            className="pl-9 h-9 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-audit-search"
          />
        </div>
        <Select value={verdictFilter} onValueChange={setVerdictFilter}>
          <SelectTrigger className="w-[145px] h-9 text-sm" data-testid="select-verdict-filter">
            <SelectValue placeholder="Verdict" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Verdicts</SelectItem>
            <SelectItem value="Safe">Safe</SelectItem>
            <SelectItem value="Needs Review">Needs Review</SelectItem>
            <SelectItem value="Block">Block</SelectItem>
          </SelectContent>
        </Select>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-[175px] h-9 text-sm" data-testid="select-action-filter">
            <SelectValue placeholder="Reviewer Action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Actions</SelectItem>
            <SelectItem value="Approved">Approved</SelectItem>
            <SelectItem value="Overridden: Safe">Overridden: Safe</SelectItem>
            <SelectItem value="Overridden: Block">Overridden: Block</SelectItem>
            <SelectItem value="Escalated">Escalated</SelectItem>
          </SelectContent>
        </Select>
        <Select value={modelFilter} onValueChange={setModelFilter}>
          <SelectTrigger className="w-[145px] h-9 text-sm" data-testid="select-model-filter">
            <SelectValue placeholder="Model" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Models</SelectItem>
            <SelectItem value="GPT-4o">GPT-4o</SelectItem>
            <SelectItem value="Claude 3 Opus">Claude 3 Opus</SelectItem>
            <SelectItem value="Gemini 1.5 Pro">Gemini 1.5 Pro</SelectItem>
            <SelectItem value="Llama 3.1">Llama 3.1</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-md bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="text-xs">Timestamp</TableHead>
              <TableHead className="text-xs">Eval ID</TableHead>
              <TableHead className="text-xs">Model / Context</TableHead>
              <TableHead className="text-xs">System Verdict</TableHead>
              <TableHead className="text-xs text-center">Safety</TableHead>
              <TableHead className="text-xs text-center">Conf.</TableHead>
              <TableHead className="text-xs text-center">Rules</TableHead>
              <TableHead className="text-xs">Reviewer Action</TableHead>
              <TableHead className="text-xs">Operator</TableHead>
              <TableHead className="text-xs text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map(log => (
              <TableRow
                key={log.id}
                className="cursor-pointer hover:bg-muted/40 transition-colors text-xs"
                onClick={() => setSelectedLog(log)}
                data-testid={`row-log-${log.id}`}
              >
                <TableCell className="font-mono text-muted-foreground whitespace-nowrap">
                  {format(new Date(log.timestamp), "MM/dd/yy HH:mm")}
                </TableCell>
                <TableCell className="font-mono font-medium">{log.id}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{log.model}</div>
                    <div className="text-muted-foreground">{log.context}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge className={`text-[10px] font-semibold ${verdictBadge(log.systemVerdict)}`}>
                    {log.systemVerdict}
                  </Badge>
                </TableCell>
                <TableCell className="text-center font-mono font-semibold">{log.safetyScore}</TableCell>
                <TableCell className="text-center font-mono text-muted-foreground">{log.confidenceScore}%</TableCell>
                <TableCell className="text-center">
                  {log.triggeredRules.length > 0 ? (
                    <Badge variant="outline" className="font-mono text-[10px]">{log.triggeredRules.length}</Badge>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-[10px] whitespace-nowrap ${actionBadge(log.reviewerAction)}`}>
                    {log.reviewerAction}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{log.operator.split("@")[0]}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                    <FileJson className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filteredLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={10} className="text-center h-28 text-muted-foreground text-sm">
                  No log entries match the current filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground text-right">
        Showing {filteredLogs.length} of {logs.length} entries
      </p>

      <AuditLogDetail log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  );
}
