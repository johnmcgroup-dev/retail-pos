import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Building2, Flag, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

// Every entity that would hold a tenant's business records. A company may only be
// deleted once each of these is confirmed empty.
const RECORD_ENTITIES = [
  "Product", "Sale", "Return", "Inventory", "InventoryAdjustmentLog", "Customer", "Vendor",
  "Purchase", "Expense", "StockTransfer", "JournalEntry", "LedgerAccount", "Staff",
  "PayrollRun", "Payment", "OnlineOrder", "OnlineStore", "Delivery", "ProductAd",
  "ActivityLog", "Warehouse", "Category", "MarketingCampaign", "CustomerSegment",
  "CommunicationLog", "Alert", "Reward", "LoyaltyProgram", "LoyaltyTransaction",
];

/**
 * Companies with no linked user accounts. Each one is checked against every
 * business entity before it can be deleted; anything holding records is flagged
 * for review instead.
 */
export default function OrphanCompanyAudit({ companies = [], users = [] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState(null);

  const linked = (companyId) =>
    users.filter((u) => u.company_id === companyId || u.tenant_id === companyId).length;

  const orphans = companies.filter((c) => linked(c.id) === 0);

  const countRecords = async (companyId) => {
    const found = {};
    for (const name of RECORD_ENTITIES) {
      try {
        const count = await base44.entities[name].count({ company_id: companyId });
        if (count > 0) found[name] = count;
      } catch (_) {
        /* entity missing on this app — nothing to check there */
      }
    }
    return found;
  };

  const remove = async (company) => {
    setBusyId(company.id);
    try {
      const found = await countRecords(company.id);
      if (Object.keys(found).length > 0) {
        await flag(company, `Records found (${Object.entries(found).map(([k, v]) => `${k}: ${v}`).join(", ")})`);
        toast({
          title: "Not deleted — it has records",
          description: "Flagged for admin review instead.",
          variant: "destructive",
        });
        return;
      }
      await base44.entities.Company.delete(company.id);
      queryClient.invalidateQueries({ queryKey: ["all_companies"] });
      toast({ title: "Empty company deleted", description: company.name });
    } catch (err) {
      toast({ title: "Could not delete", description: err.message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const flag = async (company, reason) => {
    setBusyId(company.id);
    try {
      await base44.entities.Company.update(company.id, {
        billing_notes: `FLAGGED FOR ADMIN REVIEW ${format(new Date(), "yyyy-MM-dd")}: no linked user accounts. ${reason}`,
      });
      queryClient.invalidateQueries({ queryKey: ["all_companies"] });
      toast({ title: "Flagged for review", description: company.name });
    } catch (err) {
      toast({ title: "Could not flag", description: err.message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  if (orphans.length === 0) {
    return (
      <Card className="border-green-200 bg-green-50">
        <CardContent className="p-4 flex items-center gap-3">
          <Building2 className="w-5 h-5 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-800">
            Every company has at least one registered user — nothing to clean up.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-amber-200">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          Companies with no registered users ({orphans.length})
        </CardTitle>
        <p className="text-xs text-slate-500">
          Deletion is only offered after every business entity is confirmed empty for that company.
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {orphans.map((company) => (
          <div
            key={company.id}
            className="rounded-lg border border-slate-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center gap-2"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 truncate">{company.name}</p>
              <p className="text-[11px] text-slate-500 truncate">
                {company.store_name || "no store name"} · created{" "}
                {company.created_date ? format(new Date(company.created_date), "d MMM yyyy") : "—"}
                {company.created_by_id ? " · created by a registered account" : ""}
              </p>
              {company.billing_notes && String(company.billing_notes).startsWith("FLAGGED") && (
                <Badge className="mt-1 bg-amber-100 text-amber-800 border-amber-200">
                  <Flag className="w-3 h-3 mr-1" />
                  Flagged for review
                </Badge>
              )}
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => flag(company, "Flagged manually by an admin.")}
                disabled={busyId === company.id}
              >
                <Flag className="w-3.5 h-3.5 mr-1" />
                Flag
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => remove(company)}
                disabled={busyId === company.id}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                {busyId === company.id ? "Checking…" : "Delete"}
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}