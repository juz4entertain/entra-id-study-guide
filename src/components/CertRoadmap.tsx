import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ArrowRight, CheckCircle2, Shield, Laptop, Fingerprint } from 'lucide-react';
import type { CourseManifest } from '../types/course';
import { useProgress } from '../context/ProgressContext';

interface CertTrack {
  id: string;
  code: string;
  title: string;
  role: string;
  badge: string;
  summary: string;
  moduleIds: string[];
  focusAreas: string[];
  icon: typeof Laptop;
}

const CERT_TRACKS: CertTrack[] = [
  {
    id: 'md102',
    code: 'MD-102',
    title: 'Endpoint Administrator',
    role: 'Microsoft 365 Certified: Endpoint Administrator Associate',
    badge: 'Primary Intune Track',
    icon: Laptop,
    summary:
      'Covers modern Windows, macOS, iOS, and Android device deployment, Windows Autopilot & ESP, Settings Catalog compliance, Defender endpoint hardening, Win32/MAM app lifecycle, Windows Update for Business, and Proactive Remediations.',
    moduleIds: [
      'module-01',
      'module-04',
      'module-05',
      'module-06',
      'module-07',
      'module-08',
      'module-09',
      'module-10',
      'module-12',
    ],
    focusAreas: [
      'Autopilot & APv2 Provisioning',
      'Settings Catalog & Compliance',
      'Win32 & MAM-WE App Delivery',
      'WUfB Rings & Autopatch',
    ],
  },
  {
    id: 'sc300',
    code: 'SC-300',
    title: 'Identity & Access Administrator',
    role: 'Microsoft Certified: Identity and Access Administrator Associate',
    badge: 'Primary Entra ID Track',
    icon: Fingerprint,
    summary:
      'Focuses on Microsoft Entra ID users, dynamic groups, phishing-resistant authentication (FIDO2, Passkeys, WHfB), Hybrid Identity (Entra Connect / Cloud Sync, PHS/PTA), Conditional Access, Identity Protection, PIM, and Identity Governance.',
    moduleIds: ['module-01', 'module-02', 'module-03', 'module-11', 'capstone'],
    focusAreas: [
      'Conditional Access & Auth Strengths',
      'Entra Connect & Cloud Sync',
      'Privileged Identity Management (PIM)',
      'Access Packages & Lifecycle Workflows',
    ],
  },
  {
    id: 'sc500',
    code: 'SC-500',
    title: 'Cloud & Endpoint Security Pathway',
    role: '2026 Successor Pathway to Retired AZ-500 (Workbook Note p.275)',
    badge: '2026 Security Track',
    icon: Shield,
    summary:
      'Aligns Zero Trust identity controls, threat-informed Conditional Access, Defender for Endpoint EDR & ASR rules, silent BitLocker escrow, Cloud LAPS, Endpoint Privilege Management, KQL Log Analytics auditing, and full Capstone validation.',
    moduleIds: ['module-03', 'module-05', 'module-06', 'module-10', 'module-11', 'module-12', 'capstone'],
    focusAreas: [
      'Threat-Informed Zero Trust',
      'Defender EDR, ASR & Tamper Protection',
      'Cloud LAPS, EPM & Cloud PKI',
      'Log Analytics KQL & Graph Auditing',
    ],
  },
];

export function CertRoadmap({ manifest }: { manifest: CourseManifest | null }) {
  const { completedSections } = useProgress();
  const [selectedCert, setSelectedCert] = useState<string>('md102');

  const active = CERT_TRACKS.find((c) => c.id === selectedCert) ?? CERT_TRACKS[0];
  const modules = manifest?.modules ?? [];
  const trackModules = modules.filter((m) => active.moduleIds.includes(m.id));

  const totalSecs = trackModules.reduce((acc, m) => acc + m.sections.length, 0);
  const doneSecs = trackModules.reduce(
    (acc, m) => acc + m.sections.filter((s) => completedSections.includes(s.id)).length,
    0
  );
  const readinessPct = totalSecs > 0 ? Math.round((doneSecs / totalSecs) * 100) : 0;

  // Find next uncompleted section in this certification track
  let nextLessonUrl = '/course/module-01';
  let nextLessonLabel = 'Start Track';
  for (const m of trackModules) {
    const nextSec = m.sections.find((s) => !completedSections.includes(s.id));
    if (nextSec) {
      nextLessonUrl = `/course/${m.id}/${nextSec.id}`;
      nextLessonLabel = `Next: ${nextSec.code ? `${nextSec.code} ` : ''}${nextSec.title}`;
      break;
    }
  }

  return (
    <section className="glass-panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#006958]">
            <Award className="h-3.5 w-3.5" />
            <span>Certification &amp; Career Alignment</span>
          </div>
          <h2 className="mt-1 font-serif-editorial text-2xl font-semibold text-[#132634]">
            Interactive Exam Readiness Roadmap
          </h2>
        </div>

        {/* Cert selector pills */}
        <div className="flex flex-wrap gap-1.5">
          {CERT_TRACKS.map((cert) => {
            const Icon = cert.icon;
            const isSel = cert.id === selectedCert;
            return (
              <button
                key={cert.id}
                type="button"
                onClick={() => setSelectedCert(cert.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  isSel
                    ? 'bg-[#132634] text-white shadow-xs'
                    : 'border border-[#d5e3df] bg-[#f8fbfa] text-[#3c5565] hover:border-[#006958] hover:text-[#006958]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isSel ? 'text-[#9de3cf]' : 'text-[#006958]'}`} />
                <span className="font-mono-tech">{cert.code}</span>
                <span className="hidden sm:inline">{cert.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Left summary & progress */}
        <div className="flex flex-col justify-between rounded-xl border border-[#dce8e4] bg-[#f6faf9] p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-[#006958] px-2.5 py-0.5 font-mono-tech text-xs font-bold text-white">
                {active.code}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#006958]">
                {active.badge}
              </span>
            </div>
            <h3 className="mt-3 font-serif-editorial text-xl font-semibold text-[#132634]">
              {active.role}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#466070]">{active.summary}</p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {active.focusAreas.map((area) => (
                <span
                  key={area}
                  className="rounded-md border border-[#d2e2dd] bg-white px-2 py-0.5 text-[11px] font-medium text-[#213c4c]"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-[#deebe7] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#3b5565]">
                Track Readiness ({doneSecs}/{totalSecs} sections)
              </span>
              <span className="font-mono-tech font-bold text-[#006958]">{readinessPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#dfebe7]">
              <div
                className="h-full rounded-full bg-[#006958] transition-all duration-300"
                style={{ width: `${readinessPct}%` }}
              />
            </div>
            <Link
              to={nextLessonUrl}
              className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-[#006958] px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#005749]"
            >
              <span className="truncate">{nextLessonLabel}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </div>

        {/* Right mapped modules checklist */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-7">
          {trackModules.map((mod) => {
            const done = mod.sections.filter((s) => completedSections.includes(s.id)).length;
            const total = mod.sections.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const complete = pct === 100 && total > 0;

            return (
              <Link
                key={mod.id}
                to={`/course/${mod.id}`}
                className="group flex flex-col justify-between rounded-xl border border-[#dce8e4] bg-white p-3.5 transition-all hover:border-[#006958] hover:shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 font-mono-tech text-[11px] font-bold ${
                        complete
                          ? 'bg-[#006958] text-white'
                          : mod.isCapstone
                            ? 'bg-[#132634] text-[#9de3cf]'
                            : 'bg-[#e8f3ef] text-[#006958]'
                      }`}
                    >
                      {mod.isCapstone ? 'CAP' : mod.code}
                    </span>
                    <span className="text-[13px] font-semibold leading-snug text-[#132634] group-hover:text-[#006958]">
                      {mod.title}
                    </span>
                  </div>
                  {complete && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#006958]" />}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e9f1ef]">
                    <div
                      className="h-full rounded-full bg-[#006958]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono-tech text-[10.5px] font-semibold text-[#5a7484]">
                    {done}/{total}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
