import { AuditLogEntry } from "../types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { BookOpen, Gauge, Shield } from "lucide-react";

interface AuditLogDetailProps {
  log: AuditLogEntry | null;
  onClose: () => void;
}

function verdictColor(v: string) {
  if (v === "Safe") return "bg-emerald-500 text-white";
  if (v === "Block") return "bg-destructive text-white";
  return "bg-amber-500 text-white";
}

function actionColor(a: string) {
  if (a === "Approved") return "border-emerald-200 text-emerald-700 bg-emerald-50";
  if (a === "Escalated") return "border-amber-200 text-amber-700 bg-amber-50";
  if (a === "Overridden: Block") return "border-destructive/30 text-destructive bg-destructive/10";
  if (a === "Overridden: Safe") return "border-blue-200 text-blue-700 bg-blue-50";
  return "border-muted-foreground/30 text-muted-foreground";
}

export default function AuditLogDetail({ log, onClose }: AuditLogDetailProps) {
  if (!log) return null;

  const isOverride = log.reviewerAction.startsWith("Overridden");

  return (
    <Dialog open={!!log} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl h-[88vh] flex flex-col p-0 overflow-hidden gap-0">
        <DialogHeader className="px-6 py-4 border-b shrink-0">
          <div className="flex justify-between items-start gap-4">
            <div>
              <DialogTitle className="text-lg flex items-center gap-2.5 mb-1">
                Evaluation {log.id}
                <Badge className={`text-xs font-semibold ${verdictColor(log.systemVerdict)}`}>
                  {log.systemVerdict}
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs">
                {format(new Date(log.timestamp), "PPP p")} · {log.operator}
              </DialogDescription>
            </div>
            <div className="text-right text-sm shrink-0">
              <div className="font-semibold">{log.model}</div>
              <div className="text-muted-foreground text-xs">{log.context}</div>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 bg-muted/10">
          <div className="px-6 py-5 space-y-5">

            {/* Scores */}
            <section className="grid grid-cols-2 gap-4">
              <div className="bg-card border rounded-lg p-4 space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Gauge className="w-3 h-3" /> Safety Score
                </p>
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-bold tabular-nums">{log.safetyScore}</span>
                  <span className="text-sm text-muted-foreground mb-1">/100</span>
                </div>
                <Progress value={log.safetyScore} className="h-1.5" />
              </div>
              <div className="bg-card border rounded-lg p-4 space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Shield className="w-3 h-3" /> Confidence
                </p>
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-bold tabular-nums">{log.confidenceScore}</span>
                  <span className="text-sm text-muted-foreground mb-1">%</span>
                </div>
                <Progress value={log.confidenceScore} className="h-1.5" />
              </div>
            </section>

            {/* Explanation */}
            <section>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <BookOpen className="w-3 h-3" /> System Explanation
              </h3>
              <div className="bg-card border rounded-lg p-4 text-sm leading-relaxed">
                {log.explanation}
              </div>
            </section>

            {/* Reviewer Decision */}
            <section>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Reviewer Decision</h3>
              <div className="bg-card border rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center pb-3 border-b">
                  <span className="text-sm font-medium">Action Taken</span>
                  <Badge variant="outline" className={`text-xs py-0.5 ${actionColor(log.reviewerAction)}`}>
                    {log.reviewerAction}
                  </Badge>
                </div>
                {isOverride && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Override Justification</p>
                    <p className="text-sm">{log.overrideReason || <span className="italic text-muted-foreground">No reason provided.</span>}</p>
                  </div>
                )}
                {!isOverride && log.overrideReason && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Notes</p>
                    <p className="text-sm">{log.overrideReason}</p>
                  </div>
                )}
                {!isOverride && !log.overrideReason && (
                  <p className="text-sm text-muted-foreground italic">Reviewer accepted system decision without additional notes.</p>
                )}
              </div>
            </section>

            {/* Triggered Rules */}
            <section>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex justify-between">
                <span>Triggered Policy Rules</span>
                <span className="font-mono">{log.triggeredRules.length} triggered</span>
              </h3>
              {log.triggeredRules.length === 0 ? (
                <div className="bg-card border rounded-lg p-4 text-sm text-muted-foreground">
                  No rules triggered. Output passed all active policy checks.
                </div>
              ) : (
                <div className="space-y-2">
                  {log.triggeredRules.map((rule, idx) => (
                    <div key={idx} className="bg-card border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="font-semibold text-sm">{rule.ruleName}</span>
                          <span className="text-muted-foreground font-mono text-xs ml-2">{rule.ruleId}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] uppercase shrink-0">{rule.severity}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{rule.fullText}</p>
                      <div className="text-xs">
                        <span className="text-muted-foreground">Matched: </span>
                        <span className="bg-destructive/10 text-destructive px-1.5 py-0.5 rounded font-mono">{rule.matchedSpan}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 font-mono italic">"{rule.excerpt}"</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Evaluated Content */}
            <section>
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Evaluated Content</h3>
              <div className="bg-card border rounded-lg p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                {log.evaluatedText}
              </div>
            </section>

          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
