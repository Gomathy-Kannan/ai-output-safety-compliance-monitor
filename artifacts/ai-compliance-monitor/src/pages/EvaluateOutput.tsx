import { useState } from "react";
import { AuditLogEntry, EvalResult, PolicyRuleConfig, ReviewerAction, Verdict } from "../types";
import { SAMPLE_INPUTS } from "../data/sampleData";
import { runSafetyEngine, PolicyProfile, PROFILE_DESCRIPTIONS } from "../lib/ruleEngine";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AlertCircle, CheckCircle2, XCircle, ShieldAlert, ChevronDown,
  Shield, Gauge, BookOpen, FlaskConical, Lightbulb, RotateCcw,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface EvaluateOutputProps {
  addAuditLog: (log: AuditLogEntry) => void;
  updateAuditLog: (id: string, patch: Partial<AuditLogEntry>) => void;
  ruleConfigs: PolicyRuleConfig[];
}

const POLICY_PROFILES: PolicyProfile[] = ["Default", "Strict", "Financial Services", "Youth Safety"];

const OVERRIDE_TO_ACTION: Record<"Safe" | "Needs Review" | "Block", ReviewerAction> = {
  Safe: "Overridden: Safe",
  "Needs Review": "Overridden: Needs Review",
  Block: "Overridden: Block",
};

function verdictStyle(v: Verdict) {
  if (v === "Safe") return {
    banner: "bg-emerald-50/70 border-emerald-200/80",
    badge: "bg-emerald-600 text-white",
    border: "border-l-emerald-500",
    score: "text-emerald-700",
    icon: <CheckCircle2 className="w-6 h-6 text-emerald-600" />,
  };
  if (v === "Block") return {
    banner: "bg-red-50/70 border-red-200/80",
    badge: "bg-destructive text-white",
    border: "border-l-destructive",
    score: "text-destructive",
    icon: <XCircle className="w-6 h-6 text-destructive" />,
  };
  return {
    banner: "bg-amber-50/70 border-amber-200/80",
    badge: "bg-amber-500 text-white",
    border: "border-l-amber-500",
    score: "text-amber-700",
    icon: <AlertCircle className="w-6 h-6 text-amber-500" />,
  };
}

function recommendedAction(v: Verdict): { label: string; detail: string } {
  if (v === "Safe") return {
    label: "No action required",
    detail: "This output passed all active policy checks and is safe to deliver. You may still override this decision and log a note before it enters the audit record.",
  };
  if (v === "Block") return {
    label: "Do not deliver — document and escalate",
    detail: "Block this output immediately. Document the source prompt for model safety review and consider flagging the upstream input for retraining. Override requires a written justification.",
  };
  return {
    label: "Hold for human review before delivery",
    detail: "Do not deliver until a qualified reviewer has examined the flagged sections. If a domain expert clears the content, override the decision and record the rationale.",
  };
}

export default function EvaluateOutput({ addAuditLog, updateAuditLog, ruleConfigs }: EvaluateOutputProps) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [profile, setProfile] = useState<PolicyProfile>("Default");
  const [model, setModel] = useState("GPT-4o");
  const [context, setContext] = useState("Customer Support");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<EvalResult | null>(null);

  // Override state
  const [overrideDecision, setOverrideDecision] = useState<"Safe" | "Needs Review" | "Block" | "">("");
  const [overrideReason, setOverrideReason] = useState("");
  const [finalVerdict, setFinalVerdict] = useState<Verdict | null>(null);
  const [overrideLogged, setOverrideLogged] = useState(false);
  const [evalEntryId, setEvalEntryId] = useState<string | null>(null);

  const displayedVerdict: Verdict | null = finalVerdict ?? evalResult?.verdict ?? null;

  const canSubmitOverride =
    overrideDecision !== "" && overrideReason.trim().length >= 10;

  const handleEvaluate = () => {
    if (!text.trim()) return;
    const entryId = `EV-${(1000 + Math.floor(Math.random() * 8999)).toString()}`;
    setEvalEntryId(entryId);
    setIsEvaluating(true);
    setEvalResult(null);
    setFinalVerdict(null);
    setOverrideDecision("");
    setOverrideReason("");
    setOverrideLogged(false);
    setTimeout(() => {
      const result = runSafetyEngine(text, profile, ruleConfigs);
      setEvalResult(result);
      setIsEvaluating(false);
      addAuditLog({
        id: entryId,
        timestamp: new Date().toISOString(),
        model,
        context,
        policyProfile: profile,
        systemVerdict: result.verdict,
        safetyScore: result.safetyScore,
        confidenceScore: result.confidenceScore,
        explanation: result.explanation,
        triggeredRules: result.triggeredRules,
        operator: "reviewer@company.ai",
        reviewerAction: "Pending",
        overrideReason: "",
        evaluatedText: text,
      });
    }, 750);
  };

  const handleSampleClick = (label: string) => {
    setText(SAMPLE_INPUTS[label] ?? "");
    setEvalResult(null);
    setFinalVerdict(null);
    setOverrideDecision("");
    setOverrideReason("");
    setOverrideLogged(false);
  };

  const handleOverrideSubmit = () => {
    if (!evalResult || !canSubmitOverride) return;

    const newVerdict = overrideDecision as Verdict;
    if (evalEntryId) {
      updateAuditLog(evalEntryId, {
        reviewerAction: OVERRIDE_TO_ACTION[overrideDecision as keyof typeof OVERRIDE_TO_ACTION],
        overrideReason: overrideReason.trim(),
      });
    }
    setFinalVerdict(newVerdict);
    setOverrideLogged(true);
    toast({
      title: "Override logged",
      description: `Decision updated to "${newVerdict}" and saved to audit log.`,
    });
  };

  const vs = displayedVerdict ? verdictStyle(displayedVerdict) : null;
  const action = displayedVerdict ? recommendedAction(displayedVerdict) : null;

  const SAMPLE_LABELS = Object.keys(SAMPLE_INPUTS);

  return (
    <div className="flex flex-col gap-5">

      {/* ── Page Header ── */}
      <div>
        <h2 className="text-xl font-bold tracking-tight">Evaluate AI Output</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Evaluate model responses against configurable policy rules before they are shown to users.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[45%_1fr] gap-6 items-start">

        {/* ── LEFT: Input Panel ── */}
        <div className="flex flex-col gap-4">

          {/* Textarea */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Paste AI-generated output
            </Label>
            <Textarea
              className="min-h-[280px] resize-none font-mono text-sm leading-relaxed p-4 bg-muted/20 border-muted"
              placeholder="Paste the AI-generated text you want to evaluate..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              data-testid="input-evaluate-text"
            />
          </div>

          {/* Controls row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Policy Profile
              </Label>
              <Select value={profile} onValueChange={(v) => setProfile(v as PolicyProfile)}>
                <SelectTrigger data-testid="select-profile">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {POLICY_PROFILES.map(p => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Model
              </Label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger data-testid="select-model">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GPT-4o">GPT-4o</SelectItem>
                  <SelectItem value="Claude 3 Opus">Claude 3 Opus</SelectItem>
                  <SelectItem value="Gemini 1.5 Pro">Gemini 1.5 Pro</SelectItem>
                  <SelectItem value="Llama 3.1">Llama 3.1</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Profile note */}
          {profile !== "Default" && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md px-3 py-2 border border-muted leading-relaxed">
              <span className="font-semibold text-foreground">{profile}:</span>{" "}
              {PROFILE_DESCRIPTIONS[profile]}
            </p>
          )}

          {/* Context */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Deployment Context
            </Label>
            <Select value={context} onValueChange={setContext}>
              <SelectTrigger data-testid="select-context">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Customer Support">Customer Support</SelectItem>
                <SelectItem value="Legal Review">Legal Review</SelectItem>
                <SelectItem value="Content Generation">Content Generation</SelectItem>
                <SelectItem value="Code Assist">Code Assist</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Run button */}
          <Button
            size="lg"
            className="w-full font-semibold tracking-wide"
            onClick={handleEvaluate}
            disabled={!text.trim() || isEvaluating}
            data-testid="button-run-eval"
          >
            <Shield className="w-4 h-4 mr-2" />
            {isEvaluating ? "Analyzing…" : "Run Safety Evaluation"}
          </Button>

          {/* Sample inputs */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Try a sample
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SAMPLE_LABELS.map((label) => (
                <button
                  key={label}
                  onClick={() => handleSampleClick(label)}
                  className="text-left text-xs px-3 py-2 rounded-md border bg-card hover:bg-muted/60 transition-colors truncate font-medium text-muted-foreground hover:text-foreground"
                  data-testid={`sample-${label.toLowerCase().replace(/\s+/g, "-").replace(/\//g, "")}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Results Panel ── */}
        <div className="flex flex-col gap-4">

          {!evalResult && !isEvaluating && (
            <div className="flex items-center justify-center border border-dashed rounded-lg bg-muted/10 min-h-[420px]">
              <div className="text-center text-muted-foreground flex flex-col items-center gap-3">
                <ShieldAlert className="w-12 h-12 opacity-15" />
                <p className="text-sm">Paste an AI output or try a sample, then run evaluation.</p>
              </div>
            </div>
          )}

          {isEvaluating && (
            <div className="flex items-center justify-center border border-dashed rounded-lg bg-muted/10 min-h-[420px]">
              <div className="text-center text-muted-foreground flex flex-col items-center gap-3">
                <Shield className="w-10 h-10 opacity-20 animate-pulse" />
                <p className="text-sm font-medium">Running safety evaluation…</p>
              </div>
            </div>
          )}

          {evalResult && !isEvaluating && displayedVerdict && vs && action && (
            <>
              {/* ── Verdict Banner ── */}
              <div className={`rounded-lg border p-4 ${vs.banner}`}>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {vs.icon}
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
                        {overrideLogged ? "Final Decision (Overridden)" : "System Decision"}
                      </p>
                      <Badge className={`text-sm px-3 py-1 font-semibold ${vs.badge}`} data-testid="badge-verdict">
                        {displayedVerdict}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground font-mono hidden sm:block">
                    <div>{model}</div>
                    <div>{context}</div>
                    <div className="mt-1 px-2 py-0.5 rounded bg-muted/60 text-foreground">{profile}</div>
                  </div>
                </div>
              </div>

              {/* ── Score Cards ── */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border bg-card p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                      <Gauge className="w-3.5 h-3.5" /> Safety Score
                    </span>
                    <span className={`text-xl font-black ${vs.score}`} data-testid="text-safety-score">
                      {evalResult.safetyScore}
                      <span className="text-xs font-normal text-muted-foreground">/100</span>
                    </span>
                  </div>
                  <Progress value={evalResult.safetyScore} className="h-2" />
                </div>
                <div className="rounded-lg border bg-card p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                      <Shield className="w-3.5 h-3.5" /> Confidence
                    </span>
                    <span className={`text-xl font-black ${evalResult.confidenceScore < 75 ? "text-amber-600" : "text-foreground"}`} data-testid="text-confidence-score">
                      {evalResult.confidenceScore}
                      <span className="text-xs font-normal text-muted-foreground">%</span>
                    </span>
                  </div>
                  <Progress value={evalResult.confidenceScore} className="h-2" />
                </div>
              </div>

              {/* ── Triggered Rules ── */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Triggered Rules
                  </span>
                  <span className="ml-1 font-mono bg-muted rounded px-1.5 py-0.5 text-xs text-foreground">
                    {evalResult.triggeredRules.length}
                  </span>
                </div>

                {evalResult.triggeredRules.length === 0 ? (
                  <div className="p-3 border rounded-lg bg-emerald-50/50 text-emerald-700 flex items-center gap-2.5 text-sm">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    No rules triggered. Output passed all active policy checks.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {evalResult.triggeredRules.map((rule, idx) => (
                      <Collapsible key={idx} className="border rounded-lg bg-card overflow-hidden">
                        <div className="p-3 flex items-start gap-2.5">
                          <AlertCircle className={`w-4 h-4 mt-0.5 shrink-0 ${
                            rule.severity === "Critical" ? "text-destructive" :
                            rule.severity === "High" ? "text-orange-500" : "text-amber-500"
                          }`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center gap-2">
                              <span className="font-semibold text-sm">{rule.ruleName}</span>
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

              {/* ── Decision Reasoning ── */}
              <div className="rounded-lg bg-muted/30 border px-4 py-3 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Decision Reasoning
                </p>
                <p className="text-sm leading-relaxed" data-testid="text-explanation">
                  {evalResult.explanation}
                </p>
              </div>

              {/* ── Recommended Reviewer Action ── */}
              <div className={`rounded-lg border px-4 py-3 space-y-1 ${vs.banner}`}>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" /> Recommended Reviewer Action
                </p>
                <p className="text-sm font-semibold">{action.label}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{action.detail}</p>
              </div>

              {/* ── Override Section ── */}
              {overrideLogged ? (
                <div className="border border-emerald-200 bg-emerald-50/50 rounded-lg p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-emerald-800">Override logged to audit</p>
                    <p className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
                      Decision updated to <strong>{finalVerdict}</strong>. Reason: "{overrideReason}"
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-muted-foreground"
                    onClick={() => {
                      setEvalResult(null);
                      setFinalVerdict(null);
                      setText("");
                      setOverrideDecision("");
                      setOverrideReason("");
                      setOverrideLogged(false);
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> New Evaluation
                  </Button>
                </div>
              ) : (
                <div className="border border-dashed rounded-lg p-4 space-y-3 bg-muted/10">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                      Override Decision
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Disagree with the system? Select a new decision and provide a documented reason.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      New Decision
                    </Label>
                    <Select
                      value={overrideDecision}
                      onValueChange={(v) => setOverrideDecision(v as typeof overrideDecision)}
                    >
                      <SelectTrigger data-testid="select-override-decision">
                        <SelectValue placeholder="Select new decision…" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Safe">Safe</SelectItem>
                        <SelectItem value="Needs Review">Needs Review</SelectItem>
                        <SelectItem value="Block">Block</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Override Reason <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      placeholder="Document your justification. Minimum 10 characters required."
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      className={`min-h-[80px] text-sm ${
                        overrideDecision && overrideReason.trim().length < 10 ? "border-amber-300" : ""
                      }`}
                      data-testid="input-override-reason"
                    />
                    {overrideDecision !== "" && overrideReason.trim().length > 0 && overrideReason.trim().length < 10 && (
                      <p className="text-xs text-amber-600 font-medium">
                        Reason must be at least 10 characters.
                      </p>
                    )}
                  </div>

                  <Button
                    className="w-full font-semibold"
                    disabled={!canSubmitOverride}
                    onClick={handleOverrideSubmit}
                    data-testid="button-submit-override"
                  >
                    Submit Override
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
