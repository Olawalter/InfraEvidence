"use client";

import { ExternalLink, FileText, Image, Link2, Building2, HardHat } from "lucide-react";

interface PylonSection {
  label: string;
  urls: string[];
  icon: React.ReactNode;
  color: string;
}

interface Props {
  publicEvidence: string[];
  images: string[];
  pdfs: string[];
  agencyUrls: string[];
  contractorUrls: string[];
}

function Pylon({ label, urls, icon, color }: PylonSection) {
  const hasContent = urls.filter(Boolean).length > 0;

  if (!hasContent) {
    return (
      <div className="pylon-broken">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-hazard-red/50">{icon}</span>
          <span className="text-xs font-mono text-hazard-red/50 uppercase tracking-wider">{label}</span>
          <span className="ml-auto text-[10px] text-hazard-red/40 font-mono">MISSING</span>
        </div>
      </div>
    );
  }

  return (
    <div className="pylon">
      <div className="flex items-center gap-2 mb-2">
        <span className={color}>{icon}</span>
        <span className="text-xs font-mono text-concrete uppercase tracking-wider">{label}</span>
        <span className="ml-auto text-[10px] text-grid-cyan font-mono">{urls.filter(Boolean).length} item(s)</span>
      </div>
      <div className="flex flex-col gap-1">
        {urls.filter(Boolean).map((url, i) => (
          <a
            key={i}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-grid-cyan hover:text-survey-white transition-colors truncate"
          >
            <ExternalLink size={10} className="flex-shrink-0" />
            <span className="truncate">{url}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function EvidencePylonStack({ publicEvidence, images, pdfs, agencyUrls, contractorUrls }: Props) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-3">
        Evidence Pylon Stack
      </p>
      <Pylon label="Public Evidence" urls={publicEvidence} icon={<Link2 size={12} />} color="text-grid-cyan" />
      <Pylon label="Images" urls={images} icon={<Image size={12} />} color="text-warning-amber" />
      <Pylon label="PDF Reports" urls={pdfs} icon={<FileText size={12} />} color="text-utility-blue" />
      <Pylon label="Agency Updates" urls={agencyUrls} icon={<Building2 size={12} />} color="text-repair-green" />
      <Pylon label="Contractor Milestones" urls={contractorUrls} icon={<HardHat size={12} />} color="text-signal-orange" />
    </div>
  );
}
