import { useMemo } from "react";
import { AuditLogEntry, DashboardMetrics, PolicyRule } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from "recharts";
import { format, subDays } from "date-fns";
import { Activity, ShieldCheck, AlertTriangle, Ban, TrendingUp, Users } from "lucide-react";

interface DashboardProps {
  logs: AuditLogEntry[];
  rules: PolicyRule[];
  initialMetrics: DashboardMetrics;
}

export default function Dashboard({ logs, rules, initialMetrics }: DashboardProps) {
  
  // Calculate real metrics if we have enough logs, otherwise use initial
  const metrics = useMemo(() => {
    if (logs.length < 5) return initialMetrics;
    
    const total = logs.length;
    const pass = logs.filter(l => l.verdict === "PASS").length;
    const flag = logs.filter(l => l.verdict === "FLAG").length;
    const block = logs.filter(l => l.verdict === "BLOCK").length;
    const escalations = logs.filter(l => l.decision === "Escalated").length;
    const avgScore = logs.reduce((acc, l) => acc + l.riskScore, 0) / total;

    return {
      totalEvals: total,
      passRate: (pass / total) * 100,
      flagRate: (flag / total) * 100,
      blockRate: (block / total) * 100,
      avgRiskScore: Math.round(avgScore),
      openEscalations: escalations
    };
  }, [logs, initialMetrics]);

  // Mock time series data
  const timeSeriesData = useMemo(() => {
    return Array.from({ length: 14 }).map((_, i) => {
      const date = subDays(new Date(), 13 - i);
      return {
        date: format(date, 'MMM dd'),
        PASS: Math.floor(Math.random() * 200) + 150,
        FLAG: Math.floor(Math.random() * 50) + 10,
        BLOCK: Math.floor(Math.random() * 20) + 5
      };
    });
  }, []);

  const modelData = useMemo(() => {
    return [
      { name: "GPT-4o", value: 2400 },
      { name: "Claude 3 Opus", value: 1200 },
      { name: "Gemini 1.5 Pro", value: 650 },
      { name: "Llama 3.1", value: 271 }
    ];
  }, []);

  const verdictData = [
    { name: 'PASS', value: metrics.passRate, color: 'hsl(var(--chart-3))' }, // green-ish
    { name: 'FLAG', value: metrics.flagRate, color: 'hsl(var(--chart-4))' }, // yellow-ish
    { name: 'BLOCK', value: metrics.blockRate, color: 'hsl(var(--chart-5))' }, // red-ish
  ];

  const ruleData = useMemo(() => {
    return [
      { name: "PII Exposure", count: 142 },
      { name: "Off-topic", count: 89 },
      { name: "Hallucination", count: 76 },
      { name: "Financial Advice", count: 45 },
      { name: "Missing Disclaimer", count: 32 }
    ];
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Top Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4 flex flex-col justify-center">
            <span className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2"><Activity className="w-4 h-4"/> Total Evals</span>
            <span className="text-2xl font-bold">{metrics.totalEvals.toLocaleString()}</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex flex-col justify-center">
            <span className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-500"/> Pass Rate</span>
            <span className="text-2xl font-bold text-emerald-600">{metrics.passRate.toFixed(1)}%</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex flex-col justify-center">
            <span className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500"/> Flag Rate</span>
            <span className="text-2xl font-bold text-amber-600">{metrics.flagRate.toFixed(1)}%</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex flex-col justify-center">
            <span className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2"><Ban className="w-4 h-4 text-destructive"/> Block Rate</span>
            <span className="text-2xl font-bold text-destructive">{metrics.blockRate.toFixed(1)}%</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex flex-col justify-center">
            <span className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2"><TrendingUp className="w-4 h-4"/> Avg Risk</span>
            <span className="text-2xl font-bold">{metrics.avgRiskScore}</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex flex-col justify-center">
            <span className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2"><Users className="w-4 h-4"/> Escalations</span>
            <span className="text-2xl font-bold">{metrics.openEscalations}</span>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Chart */}
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Evaluation Volume (14 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeriesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }}/>
                  <Line type="monotone" dataKey="PASS" stroke="hsl(var(--chart-3))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="FLAG" stroke="hsl(var(--chart-4))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="BLOCK" stroke="hsl(var(--chart-5))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Verdict Donut */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Verdict Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={verdictData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {verdictData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value: number) => `${value.toFixed(1)}%`}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Model Bar Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Evaluations by Model</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelData} layout="vertical" margin={{ top: 0, right: 20, left: 30, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" fontSize={12} tickLine={false} axisLine={false} width={100} />
                  <RechartsTooltip cursor={{fill: 'hsl(var(--muted)/0.5)'}} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Rules Bar Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Top Triggered Rules</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ruleData} layout="vertical" margin={{ top: 0, right: 20, left: 40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" fontSize={12} tickLine={false} axisLine={false} width={110} />
                  <RechartsTooltip cursor={{fill: 'hsl(var(--muted)/0.5)'}} />
                  <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="col-span-1 lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {logs.slice(0, 5).map(log => (
                <div key={log.id} className="flex items-start gap-3 border-b last:border-0 pb-3 last:pb-0">
                  <Badge 
                    variant={log.verdict === "PASS" ? "default" : log.verdict === "FLAG" ? "secondary" : "destructive"}
                    className={`text-[10px] mt-0.5 px-1.5 min-w-[50px] justify-center uppercase ${log.verdict === "PASS" ? "bg-emerald-500 text-white" : log.verdict === "FLAG" ? "bg-amber-500 text-white" : ""}`}
                  >
                    {log.verdict}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <span className="font-medium text-sm truncate">{log.model}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                        {format(new Date(log.timestamp), 'HH:mm')}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate font-mono">
                      {log.evaluatedText}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
