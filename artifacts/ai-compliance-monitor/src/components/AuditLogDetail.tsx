import { AuditLogEntry } from "../types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";

interface AuditLogDetailProps {
  log: AuditLogEntry | null;
  onClose: () => void;
}

export default function AuditLogDetail({ log, onClose }: AuditLogDetailProps) {
  if (!log) return null;

  return (
    <Dialog open={!!log} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex justify-between items-start">
            <div>
              <DialogTitle className="text-xl flex items-center gap-3">
                Evaluation {log.id}
                <Badge 
                  variant={log.verdict === "PASS" ? "default" : log.verdict === "FLAG" ? "secondary" : "destructive"}
                  className={`text-xs ${log.verdict === "PASS" ? "bg-emerald-500 text-white" : log.verdict === "FLAG" ? "bg-amber-500 text-white" : ""}`}
                >
                  {log.verdict}
                </Badge>
              </DialogTitle>
              <DialogDescription className="mt-1">
                {format(new Date(log.timestamp), 'PPP p')} • {log.operator}
              </DialogDescription>
            </div>
            <div className="text-right text-sm">
              <div className="font-semibold">{log.model}</div>
              <div className="text-muted-foreground">{log.context}</div>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="flex-1 p-6 bg-muted/10">
          <div className="space-y-6">
            
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">Operator Decision</h3>
              <div className="bg-card border rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center pb-3 border-b">
                  <span className="font-medium text-sm">Action Taken</span>
                  <Badge variant="outline" className={`text-sm py-1
                    ${log.decision === 'Approved' ? 'border-emerald-200 text-emerald-700 bg-emerald-50' : ''}
                    ${log.decision === 'Escalated' ? 'border-amber-200 text-amber-700 bg-amber-50' : ''}
                    ${log.decision === 'Blocked' ? 'border-destructive/30 text-destructive bg-destructive/10' : ''}
                  `}>
                    {log.decision}
                  </Badge>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-muted-foreground mb-1">Reasoning Notes</span>
                  <p className="text-sm">{log.notes || <span className="text-muted-foreground italic">No notes provided.</span>}</p>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex justify-between">
                <span>Triggered Rules</span>
                <span>Risk Score: {log.riskScore}/100</span>
              </h3>
              {log.triggeredRules.length === 0 ? (
                <div className="p-4 border rounded-lg bg-card text-muted-foreground text-sm">
                  No rules triggered during evaluation.
                </div>
              ) : (
                <div className="space-y-3">
                  {log.triggeredRules.map((rule, idx) => (
                    <div key={idx} className="border rounded-lg bg-card p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-medium text-sm">{rule.ruleName} <span className="text-muted-foreground font-normal text-xs ml-2">{rule.ruleId}</span></div>
                        <Badge variant="outline" className="text-[10px] uppercase">{rule.severity}</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-2">
                        Matched text: <span className="bg-destructive/10 text-destructive-foreground px-1 py-0.5 rounded font-mono text-xs">{rule.matchedSpan}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">Evaluated Content</h3>
              <div className="bg-card border rounded-lg p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap">
                {log.evaluatedText}
              </div>
            </section>

          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
