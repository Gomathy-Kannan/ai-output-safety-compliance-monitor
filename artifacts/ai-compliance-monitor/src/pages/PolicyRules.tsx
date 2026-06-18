import { useState, useMemo } from "react";
import { PolicyRule, RuleCategory, RuleSeverity, RuleStatus } from "../types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, Edit2, Ban, PlayCircle } from "lucide-react";
import RuleSlideOver from "../components/RuleSlideOver";
import { format } from "date-fns";

interface PolicyRulesProps {
  rules: PolicyRule[];
  setRules: (rules: PolicyRule[]) => void;
}

export default function PolicyRules({ rules, setRules }: PolicyRulesProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [severityFilter, setSeverityFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  
  const [slideOverOpen, setSlideOverOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PolicyRule | null>(null);

  const filteredRules = useMemo(() => {
    return rules.filter(rule => {
      const matchesSearch = rule.name.toLowerCase().includes(search.toLowerCase()) || 
                            rule.id.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "All" || rule.category === categoryFilter;
      const matchesSeverity = severityFilter === "All" || rule.severity === severityFilter;
      const matchesStatus = statusFilter === "All" || rule.status === statusFilter;
      return matchesSearch && matchesCategory && matchesSeverity && matchesStatus;
    });
  }, [rules, search, categoryFilter, severityFilter, statusFilter]);

  const handleAddEdit = (ruleData: PolicyRule) => {
    if (editingRule) {
      setRules(rules.map(r => r.id === editingRule.id ? { ...ruleData, lastModified: new Date().toISOString() } : r));
    } else {
      setRules([{ ...ruleData, lastModified: new Date().toISOString() }, ...rules]);
    }
    setSlideOverOpen(false);
    setEditingRule(null);
  };

  const handleDisable = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, status: "Deprecated", lastModified: new Date().toISOString() } : r));
  };
  
  const handleEnable = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, status: "Active", lastModified: new Date().toISOString() } : r));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Policy Rules</h2>
          <p className="text-muted-foreground text-sm mt-1">Manage the detection rules engine</p>
        </div>
        <Button onClick={() => { setEditingRule(null); setSlideOverOpen(true); }} data-testid="button-add-rule">
          <Plus className="w-4 h-4 mr-2" /> Add Rule
        </Button>
      </div>

      <div className="flex gap-3 bg-muted/30 p-3 rounded-lg border">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search rules..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-rules"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Categories</SelectItem>
            <SelectItem value="Safety">Safety</SelectItem>
            <SelectItem value="Legal">Legal</SelectItem>
            <SelectItem value="PII">PII</SelectItem>
            <SelectItem value="Bias">Bias</SelectItem>
            <SelectItem value="Quality">Quality</SelectItem>
          </SelectContent>
        </Select>
        <Select value={severityFilter} onValueChange={setSeverityFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Severities</SelectItem>
            <SelectItem value="Critical">Critical</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Statuses</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
            <SelectItem value="Deprecated">Deprecated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-md bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[100px]">Rule ID</TableHead>
              <TableHead>Rule Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Modified</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRules.map(rule => (
              <TableRow key={rule.id} data-testid={`row-rule-${rule.id}`}>
                <TableCell className="font-mono text-xs font-medium text-muted-foreground">{rule.id}</TableCell>
                <TableCell className="font-medium">{rule.name}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-normal text-xs">{rule.category}</Badge>
                </TableCell>
                <TableCell>
                  <span className={`text-xs font-semibold ${rule.severity === 'Critical' ? 'text-destructive' : rule.severity === 'High' ? 'text-orange-500' : 'text-amber-500'}`}>
                    {rule.severity}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className={`${rule.status === 'Active' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : rule.status === 'Deprecated' ? 'bg-muted text-muted-foreground' : ''}`}>
                    {rule.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{format(new Date(rule.lastModified), 'MMM d, yyyy')}</TableCell>
                <TableCell className="text-right space-x-2">
                  <Button variant="ghost" size="sm" onClick={() => { setEditingRule(rule); setSlideOverOpen(true); }}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  {rule.status === "Active" ? (
                    <Button variant="ghost" size="sm" onClick={() => handleDisable(rule.id)} className="text-muted-foreground hover:text-destructive">
                      <Ban className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => handleEnable(rule.id)} className="text-muted-foreground hover:text-emerald-600">
                      <PlayCircle className="w-4 h-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {filteredRules.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center h-32 text-muted-foreground">No rules found matching filters.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <RuleSlideOver 
        open={slideOverOpen} 
        onOpenChange={setSlideOverOpen} 
        initialData={editingRule} 
        onSave={handleAddEdit} 
      />
    </div>
  );
}
