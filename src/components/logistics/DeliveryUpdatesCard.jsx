import React from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/components/utils";
import { OPEN_DELIVERY_STATUSES, setDeliveryStatus } from "@/lib/deliveryStatus";
import DeliveryTracker from "@/components/logistics/DeliveryTracker";
import { ChevronRight, PackageCheck, Truck } from "lucide-react";

/** Deliveries still on their way, with one-tap shipped / delivered updates. */
export default function DeliveryUpdatesCard({ currency = "NGN", showSymbol = true }) {
  const queryClient = useQueryClient();

  const { data: deliveries = [] } = useQuery({
    queryKey: ["dashboard-deliveries"],
    queryFn: async () => {
      const me = await base44.auth.me();
      const companyId = me.company_id || me.tenant_id;
      if (!companyId) return [];
      const page = await base44.entities.Delivery.filter(
        { company_id: companyId },
        { sort: "-created_date", limit: 50 }
      );
      return (page.items || []).filter((d) => OPEN_DELIVERY_STATUSES.includes(d.status)).slice(0, 4);
    },
    staleTime: 30 * 1000,
  });

  const updateStatus = async (delivery, status) => {
    await setDeliveryStatus(delivery, status);
    queryClient.invalidateQueries({ queryKey: ["dashboard-deliveries"] });
    queryClient.invalidateQueries({ queryKey: ["deliveries"] });
  };

  if (!deliveries.length) return null;

  return (
    <Card className="shadow-md">
      <CardHeader className="border-b border-slate-100 pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm md:text-base lg:text-lg flex items-center gap-2">
            <Truck className="w-4 h-4 text-purple-600" />
            Deliveries to update
            <Badge className="bg-purple-100 text-purple-800 border-purple-200">{deliveries.length}</Badge>
          </CardTitle>
          <Link
            to="/Logistics"
            className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-0.5 flex-shrink-0"
          >
            Logistics <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-3 md:p-4 space-y-3">
        {deliveries.map((delivery) => (
          <div key={delivery.id} className="rounded-xl border border-slate-200 p-2.5 md:p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {delivery.customer_name}
                  {delivery.customer_phone ? ` · ${delivery.customer_phone}` : ""}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{delivery.delivery_address}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <Badge className="capitalize bg-slate-100 text-slate-700 border-slate-200">
                  {String(delivery.status).replace(/_/g, " ")}
                </Badge>
                <p className="text-xs font-bold text-slate-900 mt-1">
                  {formatCurrency(delivery.fare, currency, showSymbol)}
                </p>
              </div>
            </div>

            <DeliveryTracker delivery={delivery} />

            <div className="flex flex-wrap gap-2 mt-2.5">
              {delivery.status !== "in_transit" && (
                <Button
                  size="sm"
                  onClick={() => updateStatus(delivery, "in_transit")}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <Truck className="w-3.5 h-3.5 mr-1.5" />
                  Mark shipped
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => updateStatus(delivery, "delivered")}
                className="bg-green-600 hover:bg-green-700"
              >
                <PackageCheck className="w-3.5 h-3.5 mr-1.5" />
                Mark delivered
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}