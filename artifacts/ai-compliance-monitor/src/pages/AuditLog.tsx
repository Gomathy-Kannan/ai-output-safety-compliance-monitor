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

export default function AuditLog({ logs }: AuditLogProps) {
  const [search, setSearch] = useState("");
  const [verdictFilter, setVerdictFilter] = useState("All");
  const [decisionFilter, setDecisionFilter] = useState("All");
  const [modelFilter, setModelFilter] = useState("All");
  
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = log.id.toLowerCase().includes(search.toLowerCase()) || 
                            log.notes.toLowerCase().includes(search.toLowerCase());
      const matchesVerdict = verdictFilter === "All" || log.verdict === verdictFilter;
      const matchesDecision = decisionFilter === "All" || log.decision === decisionFilter;
      const matchesModel = modelFilter === "All" || log.model === modelFilter;
      return matchesSearch && matchesVerdict && matchesDecision && matchesModel;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [logs, search, verdictFilter, decisionFilter, modelFilter]);

  const handleExport = () => {
    const headers = ["ID", "Timestamp", "Model", "Context", "Verdict", "Risk Score", "Triggers", "Operator", "Decision", "Notes"];
    const csvContent = [
      headers.join(","),
      ...filteredLogs.map(log => [
        log.id,
        log.timestamp,
        log.model,
        log.context,
        log.verdict,
        log.riskScore,
        log.triggeredRules.length,
        log.operator,
        log.decision,
        `"${log.notes.replace(/"/g, '""')}"`
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `audit_export_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Audit Log</h2>
          <p className="text-muted-foreground text-sm mt-1">Chronological history of compliance decisions</p>
        </div>
        <Button variant="outline" onClick={handleExport} data-testid="button-export-csv">
          <Download className="w-4 h-4 mr-2" /> Export CSV
        </Button>
      </div>

      <div className="flex gap-3 bg-muted/30 p-3 rounded-lg border">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search logs or notes..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={verdictFilter} onValueChange={setVerdictFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Verdict" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Verdicts</SelectItem>
            <SelectItem value="PASS">PASS</SelectItem>
            <SelectItem value="FLAG">FLAG</SelectItem>
            <SelectItem value="BLOCK">BLOCK</SelectItem>
          </SelectContent>
        </Select>
        <Select value={decisionFilter} onValueChange={setDecisionFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Decision" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Decisions</SelectItem>
            <SelectItem value="Approved">Approved</SelectItem>
            <SelectItem value="Escalated">Escalated</SelectItem>
            <SelectItem value="Blocked">Blocked</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
          </SelectContent>
        </Select>
        <Select value={modelFilter} onValueChange={setModelFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Model" /></SelectTrigger>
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
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Eval ID</TableHead>
              <TableHead>Model / Context</TableHead>
              <TableHead>Verdict</TableHead>
              <TableHead className="text-center">Triggers</TableHead>
              <TableHead>Decision</TableHead>
              <TableHead>Operator</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map(log => (
              <TableRow 
                key={log.id} 
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => setSelectedLog(log)}
                data-testid={`row-log-${log.id}`}
              >
                <TableCell className="text-xs font-mono text-muted-foreground">
                  {format(new Date(log.timestamp), 'MM/dd/yy HH:mm:ss')}
                </TableCell>
                <TableCell className="font-medium text-xs">{log.id}</TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">{log.model}</span>
                    <span className="text-xs text-muted-foreground">{log.context}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={log.verdict === "PASS" ? "default" : log.verdict === "FLAG" ? "secondary" : "destructive"}
                    className={`text-[10px] uppercase ${log.verdict === "PASS" ? "bg-emerald-500 hover:bg-emerald-600 text-white" : log.verdict === "FLAG" ? "bg-amber-500 hover:bg-amber-600 text-white" : ""}`}
                  >
                    {log.verdict}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  {log.triggeredRules.length > 0 ? (
                    <Badge variant="outline" className="bg-muted font-mono">{log.triggeredRules.length}</Badge>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                   <Badge variant="outline" className={`
                    ${log.decision === 'Approved' ? 'border-emerald-200 text-emerald-700 bg-emerald-50' : ''}
                    ${log.decision === 'Escalated' ? 'border-amber-200 text-amber-700 bg-amber-50' : ''}
                    ${log.decision === 'Blocked' ? 'border-destructive/30 text-destructive bg-destructive/10' : ''}
                  `}>
                    {log.decision}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs">{log.operator.split('@')[0]}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <FileJson className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filteredLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center h-32 text-muted-foreground">No logs found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AuditLogDetail log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  );
}
