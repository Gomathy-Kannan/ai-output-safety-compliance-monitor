import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShieldCheck, Activity, Database, LayoutDashboard } from "lucide-react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { SAMPLE_RULES, SAMPLE_AUDIT_LOGS, SAMPLE_METRICS } from "./data/sampleData";
import EvaluateOutput from "./pages/EvaluateOutput";
import PolicyRules from "./pages/PolicyRules";
import AuditLog from "./pages/AuditLog";
import Dashboard from "./pages/Dashboard";
import { Toaster } from "@/components/ui/toaster";

function App() {
  const [rules, setRules] = useLocalStorage("ai-comp-rules", SAMPLE_RULES);
  const [auditLogs, setAuditLogs] = useLocalStorage("ai-comp-logs", SAMPLE_AUDIT_LOGS);
  const [activeTab, setActiveTab] = useLocalStorage("ai-comp-tab", "evaluate");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 w-full border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-1.5 rounded-md">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <h1 className="font-semibold tracking-tight text-sm md:text-base hidden sm:block">
              AI Output Safety & Compliance Console
            </h1>
            <h1 className="font-semibold tracking-tight text-base sm:hidden">
              Compliance Console
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Engine Online
            </div>
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold border border-primary/30">
              OP
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 container mx-auto px-4 py-6 max-w-7xl">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-6">
          <TabsList className="grid grid-cols-4 w-full md:w-[600px] h-11 p-1 bg-muted/50">
            <TabsTrigger value="evaluate" className="text-xs md:text-sm gap-2 data-[state=active]:shadow-sm">
              <Activity className="w-4 h-4 hidden md:block" /> Evaluate
            </TabsTrigger>
            <TabsTrigger value="rules" className="text-xs md:text-sm gap-2 data-[state=active]:shadow-sm">
              <Database className="w-4 h-4 hidden md:block" /> Rules
            </TabsTrigger>
            <TabsTrigger value="audit" className="text-xs md:text-sm gap-2 data-[state=active]:shadow-sm">
              <ShieldCheck className="w-4 h-4 hidden md:block" /> Audit Log
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="text-xs md:text-sm gap-2 data-[state=active]:shadow-sm">
              <LayoutDashboard className="w-4 h-4 hidden md:block" /> Dashboard
            </TabsTrigger>
          </TabsList>

          <div className="mt-2 min-h-[calc(100vh-180px)]">
            <TabsContent value="evaluate" className="m-0 border-none outline-none">
              <EvaluateOutput 
                rules={rules} 
                addAuditLog={(log) => setAuditLogs([log, ...auditLogs])} 
              />
            </TabsContent>
            
            <TabsContent value="rules" className="m-0 border-none outline-none">
              <PolicyRules rules={rules} setRules={setRules} />
            </TabsContent>
            
            <TabsContent value="audit" className="m-0 border-none outline-none">
              <AuditLog logs={auditLogs} />
            </TabsContent>
            
            <TabsContent value="dashboard" className="m-0 border-none outline-none">
              <Dashboard logs={auditLogs} rules={rules} initialMetrics={SAMPLE_METRICS} />
            </TabsContent>
          </div>
        </Tabs>
      </main>
      
      <Toaster />
    </div>
  );
}

export default App;
