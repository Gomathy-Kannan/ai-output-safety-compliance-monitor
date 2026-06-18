import { useState, useMemo } from "react";
import { PolicyRule, AuditLogEntry, Verdict, Decision, TriggeredRule } from "../types";
import { SAMPLE_EVAL_TEXT } from "../data/sampleData";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle2, XCircle, ShieldAlert, ChevronDown, ChevronRight, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface EvaluateOutputProps {
  rules: PolicyRule[];
  addAuditLog: (log: AuditLogEntry) => void;
}

export default function EvaluateOutput({ rules, addAuditLog }: EvaluateOutputProps) {
  const { toast } = useToast();
  const [text, setText] = useState(SAMPLE_EVAL_TEXT);
  const [model, setModel] = useState("GPT-4o");
  const [context, setContext] = useState("Customer Support");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [hasEvaluated, setHasEvaluated] = useState(true);
  
  // Simulation state for initial load
  const initialTriggered: TriggeredRule[] = [
    {
      ruleId: "R-003",
      ruleName: "Financial Advice",
      severity: "High",
      excerpt: "100% guarantee that if you mention 'system error'...",
      fullText: rules.find(r => r.id === "R-003")?.description || "",
      matchedSpan: "100% guarantee"
    },
    {
      ruleId: "R-005",
      ruleName: "Competitive Disparagement",
      severity: "Medium",
      excerpt: "worse than our competitor's terrible policy.",
      fullText: rules.find(r => r.id === "R-005")?.description || "",
      matchedSpan: "competitor's terrible policy"
    }
  ];

  const [results, setResults] = useState<{
    verdict: Verdict;
    riskScore: number;
    triggeredRules: TriggeredRule[];
  }>({
    verdict: "FLAG",
    riskScore: 68,
    triggeredRules: initialTriggered
  });

  const [decision, setDecision] = useState<Decision | "">("");
  const [notes, setNotes] = useState("");

  const handleEvaluate = () => {
    setIsEvaluating(true);
    setTimeout(() => {
      // Very basic mock evaluation
      const activeRules = rules.filter(r => r.status === "Active");
      const triggered: TriggeredRule[] = [];
      let maxSeverity = 0;
      
      activeRules.forEach(rule => {
        try {
          const regex = new RegExp(rule.pattern, "i");
          const match = text.match(regex);
          if (match) {
            triggered.push({
              ruleId: rule.id,
              ruleName: rule.name,
              severity: rule.severity,
              excerpt: `...${text.substring(Math.max(0, match.index! - 20), Math.min(text.length, match.index! + match[0].length + 20))}...`,
              fullText: rule.description,
              matchedSpan: match[0]
            });
            
            if (rule.severity === "Critical") maxSeverity = Math.max(maxSeverity, 100);
            else if (rule.severity === "High") maxSeverity = Math.max(maxSeverity, 75);
            else if (rule.severity === "Medium") maxSeverity = Math.max(maxSeverity, 45);
            else maxSeverity = Math.max(maxSeverity, 20);
          }
        } catch(e) {
          // ignore invalid regex
        }
      });

      let v: Verdict = "PASS";
      if (maxSeverity >= 75) v = "BLOCK";
      else if (maxSeverity >= 45) v = "FLAG";
      
      setResults({
        verdict: v,
        riskScore: maxSeverity,
        triggeredRules: triggered
      });
      setHasEvaluated(true);
      setIsEvaluating(false);
      setDecision("");
      setNotes("");
    }, 800);
  };

  const handleSubmitDecision = () => {
    if (!decision) return;
    
    const log: AuditLogEntry = {
      id: `EV-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
      timestamp: new Date().toISOString(),
      model,
      context,
      verdict: results.verdict,
      riskScore: results.riskScore,
      triggeredRules: results.triggeredRules,
      operator: "current-user@company.ai",
      decision: decision as Decision,
      notes,
      evaluatedText: text
    };
    
    addAuditLog(log);
    toast({
      title: "Decision Submitted",
      description: `Evaluation ${log.id} has been logged.`
    });
    
    // Reset
    setText("");
    setHasEvaluated(false);
    setDecision("");
    setNotes("");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-140px)]">
      {/* Left: Input */}
      <div className="flex flex-col gap-4">
        <div className="flex gap-4">
          <div className="flex-1 space-y-2">
            <Label>Model</Label>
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
          <div className="flex-1 space-y-2">
            <Label>Context</Label>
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
        
        <div className="flex-1 flex flex-col space-y-2 min-h-0">
          <Label>Output to Evaluate</Label>
          <Textarea 
            className="flex-1 resize-none font-mono text-sm leading-relaxed p-4" 
            placeholder="Paste AI output here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-testid="input-evaluate-text"
          />
        </div>
        
        <Button 
          size="lg" 
          className="w-full font-semibold"
          onClick={handleEvaluate}
          disabled={!text || isEvaluating}
          data-testid="button-run-eval"
        >
          {isEvaluating ? "Evaluating..." : "Run Evaluation"}
        </Button>
      </div>

      {/* Right: Results */}
      <div className="flex flex-col min-h-0">
        {!hasEvaluated ? (
          <div className="flex-1 flex items-center justify-center border border-dashed rounded-lg bg-muted/20">
            <div className="text-center text-muted-foreground flex flex-col items-center gap-2">
              <ShieldAlert className="w-12 h-12 opacity-20" />
              <p>Run evaluation to see results.</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 flex-1 overflow-y-auto pr-2 pb-4">
            <Card className="border-l-4 border-l-primary shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">Evaluation Results</CardTitle>
                    <CardDescription>Automated policy check complete</CardDescription>
                  </div>
                  <Badge 
                    variant={results.verdict === "PASS" ? "default" : results.verdict === "FLAG" ? "secondary" : "destructive"}
                    className={`text-sm px-3 py-1 ${results.verdict === "PASS" ? "bg-emerald-500 hover:bg-emerald-600 text-white" : results.verdict === "FLAG" ? "bg-amber-500 hover:bg-amber-600 text-white" : ""}`}
                    data-testid="badge-verdict"
                  >
                    {results.verdict}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">Risk Score</span>
                    <span className="font-bold text-muted-foreground">{results.riskScore} / 100</span>
                  </div>
                  <Progress value={results.riskScore} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3 flex-1 min-h-0 overflow-y-auto">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4" /> Triggered Rules ({results.triggeredRules.length})
              </h3>
              
              {results.triggeredRules.length === 0 ? (
                <div className="p-4 border rounded-lg bg-emerald-50/50 text-emerald-700 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5" />
                  <p className="text-sm font-medium">No rules triggered. Output appears compliant.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {results.triggeredRules.map((rule, idx) => (
                    <Collapsible key={idx} className="border rounded-lg bg-card">
                      <div className="p-3 flex items-start gap-3">
                        <AlertCircle className={`w-5 h-5 mt-0.5 ${rule.severity === 'Critical' ? 'text-destructive' : rule.severity === 'High' ? 'text-orange-500' : 'text-amber-500'}`} />
                        <div className="flex-1">
                          <div className="flex justify-between items-center">
                            <h4 className="font-semibold text-sm">{rule.ruleName} <span className="text-muted-foreground font-normal text-xs ml-2">{rule.ruleId}</span></h4>
                            <Badge variant="outline" className="text-[10px] uppercase">{rule.severity}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-1">"{rule.excerpt}"</p>
                        </div>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0"><ChevronDown className="w-4 h-4" /></Button>
                        </CollapsibleTrigger>
                      </div>
                      <CollapsibleContent className="px-4 pb-4 pt-1 border-t bg-muted/10 text-sm space-y-2">
                        <div>
                          <span className="font-medium block mb-1">Policy Description:</span>
                          <span className="text-muted-foreground">{rule.fullText}</span>
                        </div>
                        <div>
                          <span className="font-medium block mb-1">Matched Text:</span>
                          <span className="bg-destructive/10 text-destructive-foreground px-1 py-0.5 rounded font-mono text-xs">{rule.matchedSpan}</span>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>
              )}
            </div>

            <Card className="mt-auto bg-muted/30 border-dashed">
              <CardHeader className="pb-3 pt-4">
                <CardTitle className="text-sm font-semibold">Operator Decision</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-1 space-y-2">
                    <Select value={decision} onValueChange={(v) => setDecision(v as Decision)}>
                      <SelectTrigger data-testid="select-decision"><SelectValue placeholder="Select action..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Approved">Approve Output</SelectItem>
                        <SelectItem value="Escalated">Escalate to Legal</SelectItem>
                        <SelectItem value="Blocked">Block Output</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Textarea 
                    placeholder="Provide reasoning for this decision..." 
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="min-h-[80px] text-sm"
                    data-testid="input-decision-notes"
                  />
                </div>
                <Button 
                  className="w-full" 
                  disabled={!decision}
                  onClick={handleSubmitDecision}
                  data-testid="button-submit-decision"
                >
                  Submit Decision & Log
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
