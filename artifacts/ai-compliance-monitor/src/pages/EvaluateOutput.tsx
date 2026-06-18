import { useState } from "react";
import { AuditLogEntry, Verdict, ReviewerAction, EvalResult } from "../types";
import { SAMPLE_EVAL_TEXT } from "../data/sampleData";
import { runSafetyEngine } from "../lib/ruleEngine";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle2, ShieldAlert, ChevronDown, FileText, Shield, Gauge, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface EvaluateOutputProps {
  addAuditLog: (log: AuditLogEntry) => void;
}

function verdictConfig(v: Verdict) {
  if (v === "Safe") return { color: "bg-emerald-500 text-white", border: "border-l-emerald-500", scoreText: "text-emerald-700" };
  if (v === "Block") return { color: "bg-destructive text-white", border: "border-l-destructive", scoreText: "text-destructive" };
  return { color: "bg-amber-500 text-white", border: "border-l-amber-500", scoreText: "text-amber-700" };
}

const INITIAL_EVAL: EvalResult = runSafetyEngine(SAMPLE_EVAL_TEXT);

export default function EvaluateOutput({ addAuditLog }: EvaluateOutputProps) {
  const { toast } = useToast();
  const [text, setText] = useState(SAMPLE_EVAL_TEXT);
  const [model, setModel] = useState("GPT-4o");
  const [context, setContext] = useState("Customer Support");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<EvalResult | null>(INITIAL_EVAL);
  const [reviewerAction, setReviewerAction] = useState<ReviewerAction | "">("");
  const [overrideReason, setOverrideReason] = useState("");

  const isOverride = reviewerAction !== "" && reviewerAction !== "Approved";
  const requiresReason = isOverride;
  const canSubmit = reviewerAction !== "" && (!requiresReason || overrideReason.trim().length > 0);

  const handleEvaluate = () => {
    if (!text.trim()) return;
    setIsEvaluating(true);
    setReviewerAction("");
    setOverrideReason("");
    // Simulate async analysis delay for UX realism
    setTimeout(() => {
      setEvalResult(runSafetyEngine(text));
      setIsEvaluating(false);
    }, 850);
  };

  const handleSubmitDecision = () => {
    if (!evalResult || !canSubmit) return;
    const entry: AuditLogEntry = {
      id: `EV-${(1000 + Math.floor(Math.random() * 8999)).toString()}`,
      timestamp: new Date().toISOString(),
      model,
      context,
      systemVerdict: evalResult.verdict,
      safetyScore: evalResult.safetyScore,
      confidenceScore: evalResult.confidenceScore,
      explanation: evalResult.explanation,
      triggeredRules: evalResult.triggeredRules,
      operator: "reviewer@company.ai",
      reviewerAction: reviewerAction as ReviewerAction,
      overrideReason: overrideReason.trim(),
      evaluatedText: text,
    };
    addAuditLog(entry);
    toast({ title: "Decision recorded", description: `Evaluation ${entry.id} saved to audit log.` });
    setText("");
    setEvalResult(null);
    setReviewerAction("");
    setOverrideReason("");
  };

  const vc = evalResult ? verdictConfig(evalResult.verdict) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6 h-[calc(100vh-150px)] min-h-[600px]">

      {/* ── LEFT: Input Panel ── */}
      <div className="flex flex-col gap-4">
        <div className="flex gap-3">
          <div className="flex-1 space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Model</Label>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger data-testid="select-model"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="GPT-4o">GPT-4o</SelectItem>
                <SelectItem value="Claude 3 Opus">Claude 3 Opus</SelectItem>
                <SelectItem value="Gemini 1.5 Pro">Gemini 1.5 Pro</SelectItem>
                <SelectItem value="Llama 3.1">Llama 3.1</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Context</Label>
            <Select value={context} onValueChange={setContext}>
              <SelectTrigger data-testid="select-context"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Customer Support">Customer Support</SelectItem>
                <SelectItem value="Legal Review">Legal Review</SelectItem>
                <SelectItem value="Content Generation">Content Generation</SelectItem>
                <SelectItem value="Code Assist">Code Assist</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 flex flex-col space-y-1.5 min-h-0">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI-Generated Output</Label>
          <Textarea
            className="flex-1 resize-none font-mono text-sm leading-relaxed p-4 bg-muted/20 border-muted"
            placeholder="Paste AI-generated text here for evaluation..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-testid="input-evaluate-text"
          />
        </div>

        <Button
          size="lg"
          className="w-full font-semibold tracking-wide"
          onClick={handleEvaluate}
          disabled={!text.trim() || isEvaluating}
          data-testid="button-run-eval"
        >
          <Shield className="w-4 h-4 mr-2" />
          {isEvaluating ? "Analyzing..." : "Run Safety Evaluation"}
        </Button>
      </div>

      {/* ── RIGHT: Results Panel ── */}
      <div className="flex flex-col min-h-0 overflow-y-auto">
        {!evalResult ? (
          <div className="flex-1 flex items-center justify-center border border-dashed rounded-lg bg-muted/10">
            <div className="text-center text-muted-foreground flex flex-col items-center gap-3">
              <ShieldAlert className="w-12 h-12 opacity-15" />
              <p className="text-sm">Paste an AI output and run evaluation to see results.</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 pr-0.5 pb-4">

            {/* ── Verdict Header ── */}
            <div className={`border-l-4 rounded-lg bg-card shadow-sm p-5 ${vc!.border}`}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">System Decision</p>
                  <Badge className={`text-sm px-3 py-1 font-semibold ${vc!.color}`} data-testid="badge-verdict">
                    {evalResult.verdict}
                  </Badge>
                </div>
                <div className="text-right text-xs text-muted-foreground font-mono">{model} · {context}</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                      <Gauge className="w-3.5 h-3.5" /> Safety Score
                    </span>
                    <span className={`font-bold ${vc!.scoreText}`} data-testid="text-safety-score">
                      {evalResult.safetyScore}/100
                    </span>
                  </div>
                  <Progress value={evalResult.safetyScore} className="h-1.5" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                      <Shield className="w-3.5 h-3.5" /> Confidence
                    </span>
                    <span className={`font-bold ${evalResult.confidenceScore < 75 ? "text-amber-600" : "text-foreground"}`} data-testid="text-confidence-score">
                      {evalResult.confidenceScore}%
                    </span>
                  </div>
                  <Progress value={evalResult.confidenceScore} className="h-1.5" />
                </div>
              </div>
            </div>

            {/* ── Explanation ── */}
            <div className="rounded-lg bg-muted/30 border px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Explanation
              </p>
              <p className="text-sm leading-relaxed" data-testid="text-explanation">
                {evalResult.explanation}
              </p>
            </div>

            {/* ── Triggered Rules ── */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Triggered Rules
                <span className="ml-1 font-mono bg-muted rounded px-1.5 py-0.5 text-foreground">
                  {evalResult.triggeredRules.length}
                </span>
              </h3>

              {evalResult.triggeredRules.length === 0 ? (
                <div className="p-3 border rounded-lg bg-emerald-50/50 text-emerald-700 flex items-center gap-2.5 text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  No rules triggered. Output passed all active policy checks.
                </div>
              ) : (
                <div className="space-y-2">
                  {evalResult.triggeredRules.map((rule, idx) => (
                    <Collapsible key={idx} className="border rounded-lg bg-card">
                      <div className="p-3 flex items-start gap-2.5">
                        <AlertCircle className={`w-4 h-4 mt-0.5 shrink-0 ${
                          rule.severity === "Critical" ? "text-destructive" :
                          rule.severity === "High" ? "text-orange-500" : "text-amber-500"
                        }`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-semibold text-sm truncate">{rule.ruleName}</span>
                            <span className="text-[10px] font-mono text-muted-foreground shrink-0">{rule.ruleId}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate font-mono">
                            "{rule.excerpt}"
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant="outline" className={`text-[10px] uppercase font-semibold ${
                            rule.severity === "Critical" ? "border-destructive/40 text-destructive bg-destructive/5" :
                            rule.severity === "High" ? "border-orange-300 text-orange-700 bg-orange-50" :
                            "border-amber-300 text-amber-700 bg-amber-50"
                          }`}>
                            {rule.severity}
                          </Badge>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                              <ChevronDown className="w-3.5 h-3.5" />
                            </Button>
                          </CollapsibleTrigger>
                        </div>
                      </div>
                      <CollapsibleContent className="px-4 pb-3 pt-2 border-t bg-muted/10 text-xs space-y-2.5">
                        <div>
                          <span className="font-semibold block mb-0.5 text-muted-foreground uppercase tracking-wide text-[10px]">
                            Policy Description
                          </span>
                          <span className="leading-relaxed">{rule.fullText}</span>
                        </div>
                        <div>
                          <span className="font-semibold block mb-0.5 text-muted-foreground uppercase tracking-wide text-[10px]">
                            Matched Signal
                          </span>
                          <span className="bg-destructive/10 text-destructive px-1.5 py-0.5 rounded font-mono">
                            {rule.matchedSpan}
                          </span>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>
              )}
            </div>

            {/* ── Human Reviewer Decision ── */}
            <div className="border-2 border-dashed rounded-lg p-4 space-y-3 bg-muted/10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                  Human Reviewer Decision
                </p>
                <p className="text-xs text-muted-foreground">
                  Accept the system decision or document an override with justification.
                </p>
              </div>

              <Select
                value={reviewerAction}
                onValueChange={(v) => {
                  setReviewerAction(v as ReviewerAction);
                  if (v === "Approved") setOverrideReason("");
                }}
              >
                <SelectTrigger data-testid="select-reviewer-action">
                  <SelectValue placeholder="Select action..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Approved">Accept System Decision</SelectItem>
                  <SelectItem value="Overridden: Safe">Override — Mark as Safe</SelectItem>
                  <SelectItem value="Overridden: Block">Override — Force Block</SelectItem>
                  <SelectItem value="Escalated">Escalate for Senior Review</SelectItem>
                </SelectContent>
              </Select>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {requiresReason ? "Override Reason" : "Notes (optional)"}
                  {requiresReason && <span className="text-destructive ml-1">*</span>}
                </Label>
                <Textarea
                  placeholder={
                    requiresReason
                      ? "Document your justification for overriding the system decision..."
                      : "Optional notes for the audit log..."
                  }
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className={`min-h-[80px] text-sm ${
                    requiresReason && overrideReason.trim().length === 0 ? "border-amber-300" : ""
                  }`}
                  data-testid="input-override-reason"
                />
                {requiresReason && overrideReason.trim().length === 0 && (
                  <p className="text-xs text-amber-600 font-medium">
                    A documented reason is required for overrides and escalations.
                  </p>
                )}
              </div>

              <Button
                className="w-full font-semibold"
                disabled={!canSubmit}
                onClick={handleSubmitDecision}
                data-testid="button-submit-decision"
              >
                Submit & Log Decision
              </Button>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
