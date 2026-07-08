"use client";

import type { RiskTier, Urgency, RequiredAction } from "@/lib/types";
import { labelify, riskColor, urgencyColor } from "@/lib/utils";
import { Wrench, Zap, AlertOctagon, Eye, Clock } from "lucide-react";

interface Props {
  riskTier: RiskTier | string;
  urgency: Urgency | string;
  requiredAction: RequiredAction | string;
  confidence: number;
}

const actionIcon: Record<string, React.ReactNode> = {
  none: <Eye size={13} />,
  monitor_condition: <Eye size={13} />,
  request_more_evidence: <Clock size={13} />,
  schedule_routine_maintenance: <Wrench size={13} />,
  schedule_specialist_inspection: <Zap size={13} />,
  escalate_to_agency: <AlertOctagon size={13} />,
  escalate_emergency: <AlertOctagon size={13} />,
  verify_contractor_claim: <Wrench size={13} />,
  dispute_public_completion_claim: <AlertOctagon size={13} />,
  update_public_report: <Clock size={13} />,
  block_completion_status: <AlertOctagon size={13} />,
  reopen_milestone_review: <Zap size={13} />,
  provide_location_details: <Clock size={13} />,
};

export function RepairPriorityGrid({ riskTier, urgency, requiredAction, confidence }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {/* Risk tier */}
      <div className="panel p-3 space-y-1">
        <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Risk Tier</p>
        <p className={`font-display font-bold text-lg ${riskColor(riskTier)}`}>
          {riskTier?.toUpperCase()}
        </p>
      </div>

      {/* Urgency */}
      <div className="panel p-3 space-y-1">
        <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Urgency</p>
        <p className={`font-display font-bold text-lg ${urgencyColor(urgency)}`}>
          {urgency?.toUpperCase()}
        </p>
      </div>

      {/* Required action */}
      <div className="panel p-3 space-y-1 col-span-2">
        <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Required Action</p>
        <div className="flex items-center gap-2">
          <span className="text-signal-orange">{actionIcon[requiredAction] ?? <Wrench size={13} />}</span>
          <p className="font-display font-semibold text-survey-white text-sm">
            {labelify(requiredAction)}
          </p>
        </div>
      </div>

      {/* Confidence */}
      <div className="panel p-3 col-span-2">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">
            Consensus Confidence
          </p>
          <p className="text-sm font-mono font-bold text-grid-cyan">{confidence}%</p>
        </div>
        <div className="h-1.5 bg-steel rounded-full overflow-hidden">
          <div
            className="h-full bg-grid-cyan rounded-full transition-all duration-700"
            style={{ width: `${confidence}%` }}
          />
        </div>
      </div>
    </div>
  );
}
