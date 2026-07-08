"use client";

import { ShieldAlert } from "lucide-react";

export function SafetyDisclaimer() {
  return (
    <div className="rounded border border-warning-amber/20 bg-warning-amber/5 p-4">
      <div className="flex items-center gap-2 mb-2">
        <ShieldAlert size={14} className="text-warning-amber" />
        <p className="text-xs font-mono font-semibold text-warning-amber uppercase tracking-wider">
          Safety Disclaimer
        </p>
      </div>
      <ul className="space-y-1 text-xs text-concrete">
        <li>• Span does not certify infrastructure safety.</li>
        <li>• Span does not replace licensed engineers or public authorities.</li>
        <li>• Span does not provide emergency dispatch.</li>
        <li>• Span provides bounded evidence classification based on submitted public information only.</li>
        <li>• Critical or uncertain cases must be escalated to qualified human authorities.</li>
      </ul>
    </div>
  );
}
