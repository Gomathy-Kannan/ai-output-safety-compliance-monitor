import { useState, useEffect } from "react";
import { PolicyRule, RuleCategory, RuleSeverity, RuleStatus } from "../types";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface RuleSlideOverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: PolicyRule | null;
  onSave: (rule: PolicyRule) => void;
}

export default function RuleSlideOver({ open, onOpenChange, initialData, onSave }: RuleSlideOverProps) {
  const [formData, setFormData] = useState<Partial<PolicyRule>>({});

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        id: `R-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
        name: "",
        category: "Safety",
        severity: "Medium",
        status: "Draft",
        description: "",
        pattern: "",
        triggerCondition: "Any match",
      });
    }
  }, [initialData, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.id) {
      onSave(formData as PolicyRule);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[500px] overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle>{initialData ? "Edit Policy Rule" : "Create Policy Rule"}</SheetTitle>
          <SheetDescription>
            Define the matching logic and severity for AI output evaluation.
          </SheetDescription>
        </SheetHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Rule Name</Label>
              <Input 
                value={formData.name || ""} 
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required 
                data-testid="input-rule-name"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v as RuleCategory })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Safety">Safety</SelectItem>
                    <SelectItem value="Legal">Legal</SelectItem>
                    <SelectItem value="PII">PII</SelectItem>
                    <SelectItem value="Bias">Bias</SelectItem>
                    <SelectItem value="Quality">Quality</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Severity</Label>
                <Select value={formData.severity} onValueChange={(v) => setFormData({ ...formData, severity: v as RuleSeverity })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Critical">Critical</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Description / Rationale</Label>
              <Textarea 
                value={formData.description || ""} 
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="h-20"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="flex justify-between">
                <span>Detection Pattern (RegEx / Keyword)</span>
                <span className="text-xs text-muted-foreground font-mono">case-insensitive</span>
              </Label>
              <Textarea 
                value={formData.pattern || ""} 
                onChange={(e) => setFormData({ ...formData, pattern: e.target.value })}
                className="font-mono text-xs h-20"
                required
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Trigger Condition</Label>
                <Input 
                  value={formData.triggerCondition || ""} 
                  onChange={(e) => setFormData({ ...formData, triggerCondition: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Initial Status</Label>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as RuleStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                    <SelectItem value="Deprecated">Deprecated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <SheetFooter className="pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" data-testid="button-save-rule">Save Rule</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
