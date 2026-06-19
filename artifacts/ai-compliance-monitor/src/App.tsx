import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShieldCheck, Activity, Database, LayoutDashboard } from "lucide-react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { DEFAULT_RULE_CONFIGS, SAMPLE_AUDIT_LOGS } from "./data/sampleData";
import EvaluateOutput from "./pages/EvaluateOutput";
import PolicyRules from "./pages/PolicyRules";
import AuditLog from "./pages/AuditLog";
import Dashboard from "./pages/Dashboard";
import { Toaster } from "@/components/ui/toaster";
import { AuditLogEntry, PolicyRuleConfig } from "./types";

function App() {
  const [ruleConfigs, setRuleConfigs] = useLocalStorage<PolicyRuleConfig[]>("ai-comp-rules-v5", DEFAULT_RULE_CONFIGS);
  const [auditLogs, setAuditLogs] = useLocalStorage<AuditLogEntry[]>("ai-comp-logs-v4", SAMPLE_AUDIT_LOGS);
  const [activeTab, setActiveTab] = useLocalStorage<string>("ai-comp-tab-v3", "evaluate");

  const addAuditLog = (log: AuditLogEntry) =>
    setAuditLogs(prev => [log, ...prev]);

  const updateAuditLog = (id: string, patch: Partial<AuditLogEntry>) =>
    setAuditLogs(prev => prev.map(l => l.id === id ? { ...l, ...patch } : l));

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 w-full border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between max-w-screen-xl">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-1.5 rounded-md border border-primary/20">
              <ShieldCheck className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="font-semibold tracking-tight text-sm leading-none">AI Output Safety & Compliance Monitor</h1>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">Trust & Safety Operator Console</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-4 text-xs text-muted-foreground border-r pr-3 mr-1">
              <span><span className="font-semibold text-foreground">{auditLogs.length}</span> evaluations</span>
              <span><span className="font-semibold text-foreground">{ruleConfigs.filter(r => r.enabled).length}</span> active rules</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Engine Online
            </div>
            <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-[10px] font-bold border border-primary/30">
              OP
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-5 max-w-screen-xl">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-5">
          <TabsList className="grid grid-cols-4 w-full md:w-[580px] h-10 p-1 bg-muted/50">
            <TabsTrigger value="evaluate" className="text-xs gap-1.5 data-[state=active]:shadow-sm" data-testid="tab-evaluate">
              <Activity className="w-3.5 h-3.5" /> Evaluate
            </TabsTrigger>
            <TabsTrigger value="rules" className="text-xs gap-1.5 data-[state=active]:shadow-sm" data-testid="tab-rules">
              <Database className="w-3.5 h-3.5" /> Policy Rules
            </TabsTrigger>
            <TabsTrigger value="audit" className="text-xs gap-1.5 data-[state=active]:shadow-sm" data-testid="tab-audit">
              <ShieldCheck className="w-3.5 h-3.5" /> Audit Log
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="text-xs gap-1.5 data-[state=active]:shadow-sm" data-testid="tab-dashboard">
              <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
            </TabsTrigger>
          </TabsList>

          <div className="min-h-[calc(100vh-160px)]">
            <TabsContent value="evaluate" className="m-0 border-none outline-none">
              <EvaluateOutput
                addAuditLog={addAuditLog}
                updateAuditLog={updateAuditLog}
                ruleConfigs={ruleConfigs}
              />
            </TabsContent>

            <TabsContent value="rules" className="m-0 border-none outline-none">
              <PolicyRules ruleConfigs={ruleConfigs} setRuleConfigs={setRuleConfigs} />
            </TabsContent>

            <TabsContent value="audit" className="m-0 border-none outline-none">
              <AuditLog logs={auditLogs} />
            </TabsContent>

            <TabsContent value="dashboard" className="m-0 border-none outline-none">
              <Dashboard logs={auditLogs} ruleConfigs={ruleConfigs} />
            </TabsContent>
          </div>
        </Tabs>
      </main>

      <Toaster />
    </div>
  );
}

export default App;
