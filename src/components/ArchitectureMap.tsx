import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Fingerprint,
  Laptop,
  ShieldAlert,
  Server,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

interface ArchitectureNode {
  id: string;
  title: string;
  domain: string;
  role: string;
  details: string;
  signals: string[];
  relatedModules: { id: string; label: string }[];
  icon: typeof Fingerprint;
  badge: string;
}

const NODES: ArchitectureNode[] = [
  {
    id: 'entra',
    title: 'Microsoft Entra Admin Center',
    domain: 'entra.microsoft.com',
    role: 'Identity, Authentication & Zero Trust Access Plane',
    badge: 'Cloud Control Plane',
    icon: Fingerprint,
    details:
      'Authenticates work accounts, evaluates Conditional Access grant controls, manages hybrid identity sync (Entra Connect / Cloud Sync), enforces phishing-resistant MFA, PIM just-in-time admin roles, and Identity Protection risk policies.',
    signals: ['User & Sign-in Risk', 'Conditional Access', 'Device Identity', 'PIM & Governance'],
    relatedModules: [
      { id: 'module-02', label: 'Mod 02: Entra Essentials' },
      { id: 'module-03', label: 'Mod 03: IAM & Zero Trust' },
    ],
  },
  {
    id: 'intune',
    title: 'Microsoft Intune Admin Center',
    domain: 'intune.microsoft.com',
    role: 'Unified Endpoint Management (MDM / MAM) & Compliance',
    badge: 'Cloud Control Plane',
    icon: Laptop,
    details:
      'Manages Windows, iOS/iPadOS, macOS, Android Enterprise, and Linux endpoints. Enforces Settings Catalog profiles, compliance policies, Cloud LAPS, EPM, Win32 & MAM-WE app delivery, Windows Autopilot, WUfB update rings, and Proactive Remediations.',
    signals: ['Device Compliance', 'Settings Catalog', 'Autopilot & ESP', 'Proactive Remediations'],
    relatedModules: [
      { id: 'module-04', label: 'Mod 04: Enrollment' },
      { id: 'module-05', label: 'Mod 05: Compliance & Profiles' },
      { id: 'module-09', label: 'Mod 09: Windows Autopilot' },
    ],
  },
  {
    id: 'defender',
    title: 'Microsoft Defender Portal',
    domain: 'security.microsoft.com',
    role: 'Endpoint Detection & Response (EDR) & Machine Risk Signals',
    badge: 'Security Telemetry',
    icon: ShieldAlert,
    details:
      'Streams endpoint behavioral telemetry, enforces Attack Surface Reduction (ASR) rules, Tamper Protection, and Defender Vulnerability Management tasks, and feeds live Machine Risk Scores back to Intune compliance and Conditional Access.',
    signals: ['Defender EDR Sensor', 'Machine Risk Score', '16 ASR Rules', 'Vulnerability Remediation'],
    relatedModules: [
      { id: 'module-06', label: 'Mod 06: Endpoint Security' },
      { id: 'capstone', label: 'Capstone Phase 4' },
    ],
  },
  {
    id: 'm365',
    title: 'Microsoft 365 Admin Center',
    domain: 'admin.microsoft.com',
    role: 'Subscriptions, Group-Based Licensing & Service Health',
    badge: 'Tenant Administration',
    icon: Building2,
    details:
      'Controls tenant-wide billing, M365 E3/E5 and Intune Suite license entitlements, service plans, custom DNS domain verification, and tenant health advisories.',
    signals: ['M365 E3/E5 & Suite', 'Group-Based Licensing', 'Custom Domains', 'Service Health'],
    relatedModules: [
      { id: 'module-01', label: 'Mod 01: Fundamentals & Licensing' },
      { id: 'module-11', label: 'Mod 11: Multi-Tenant & Lighthouse' },
    ],
  },
  {
    id: 'onprem',
    title: 'Hybrid Hyper-V Lab (192.168.50.0/24)',
    domain: 'corp.contosolab.com • LabNATSwitch',
    role: 'Simulated On-Premises AD DS, DNS, PKI & Dual Endpoints',
    badge: 'Local Virtual Lab',
    icon: Server,
    details:
      'Split-horizon virtual network isolating DC01 (192.168.50.10 running AD DS, DNS, AD CS & Entra Connect), WIN11-HYB01 (192.168.50.50 domain-joined for Hybrid Entra Join & GPO analytics), and WIN11-CLD01 (DHCP workgroup VM for Zero-Touch Autopilot).',
    signals: ['DC01 (192.168.50.10)', 'WIN11-HYB01 (Hybrid)', 'WIN11-CLD01 (Autopilot)', 'Entra Connect PHS'],
    relatedModules: [
      { id: 'module-01', label: 'Mod 01: Lab Setup' },
      { id: 'module-11', label: 'Mod 11: Hybrid & Co-Management' },
      { id: 'capstone', label: 'Grand Capstone Blueprint' },
    ],
  },
];

export function ArchitectureMap() {
  const [selectedId, setSelectedId] = useState<string>('entra');
  const active = NODES.find((n) => n.id === selectedId) ?? NODES[0];
  const ActiveIcon = active.icon;

  return (
    <section className="glass-panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#006958]">
            Course Architecture Reference
          </div>
          <h2 className="mt-1 font-serif-editorial text-2xl font-semibold text-[#132634]">
            Control Planes &amp; Hybrid Lab Topology
          </h2>
        </div>
        <p className="text-xs text-[#597282]">
          Select a console or lab tier to inspect its role and jump to related modules
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Interactive Nodes Grid */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-7">
          {NODES.map((node, idx) => {
            const Icon = node.icon;
            const isSelected = node.id === selectedId;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                  idx === 4 ? 'sm:col-span-2' : ''
                } ${
                  isSelected
                    ? 'border-[#006958] bg-[#edf7f4] ring-1 ring-[#006958]/30'
                    : 'border-[#dce8e4] bg-[#fafcfb] hover:border-[#9ec7bc] hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      isSelected
                        ? 'bg-[#006958] text-white'
                        : 'bg-[#e6f1ee] text-[#006958] group-hover:bg-[#006958] group-hover:text-white'
                    } transition-colors`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#496575] border border-[#dce8e4]">
                    {node.badge}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-[14px] font-semibold text-[#132634]">{node.title}</div>
                  <div className="mt-0.5 font-mono-tech text-[11px] text-[#006958]">
                    {node.domain}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Node Inspector */}
        <div className="gloss-hero flex flex-col justify-between overflow-hidden rounded-xl border border-[#264b5f] p-5 text-white lg:col-span-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#006958] text-[#aef0dc]">
                  <ActiveIcon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8ad9c5]">
                    {active.badge}
                  </div>
                  <h3 className="text-base font-semibold text-white">{active.title}</h3>
                </div>
              </div>
              {active.domain.endsWith('.com') && (
                <a
                  href={`https://${active.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-white/10 p-1.5 text-[#a9e0d0] hover:bg-white/20"
                  title={`Open https://${active.domain}`}
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>

            <div className="mt-3 text-xs font-medium text-[#a9e0d0]">{active.role}</div>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#d7e6e3]">{active.details}</p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {active.signals.map((sig) => (
                <span
                  key={sig}
                  className="rounded-md border border-[#28485c] bg-[#1a3345] px-2 py-0.5 font-mono-tech text-[11px] text-[#c8e7df]"
                >
                  {sig}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-[#244052] pt-4">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8eb2c4]">
              Jump to workbook modules
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {active.relatedModules.map((rm) => (
                <Link
                  key={rm.id}
                  to={`/course/${rm.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#006958] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#00806b]"
                >
                  <span>{rm.label}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
