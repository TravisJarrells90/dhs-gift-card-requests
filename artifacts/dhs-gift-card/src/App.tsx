import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Bell, Check, CheckCircle2, ClipboardCheck, Clock3, Download, FileCheck2, FilePlus2, Filter, HandCoins, LayoutDashboard, LockKeyhole, Mail, Menu, MoreHorizontal, Search, Send, ShieldCheck, Store, Upload, X, XCircle, CircleHelp } from "lucide-react";

type Section = "clients" | "new" | "requests" | "approvals" | "acknowledgments" | "fulfillment" | "reports";
type Role = "Provider" | "Admin" | "Proxy";
type Status = "Needs review" | "Pending acknowledgment" | "Ready to fulfill" | "Fulfilled" | "Denied";
type TangoStage = "Validated" | "Submitted" | "Fulfilled" | "Rejected";
type ProxyRole = "Caseworker" | "In-Home Worker";
type ConcreteGood = "Gift Cards" | "Food & Nutrition" | "Clothing" | "Baby & Child Supplies" | "Furniture" | "Household Essentials" | "Hygiene & Personal Care" | "School Supplies" | "Other Essential Goods";
type SignatureMethod = "direct-client e-signature" | "proxy digital e-signature" | "proxy wet signature";
type Request = {
  id: string; clientId: string; clientName: string; program: string; office: string; amount: number;
  merchant: string; cardType: "Digital" | "Physical"; delivery: "Instant digital" | "Email" | "Mailed";
  status: Status; submitted: string; requester: string; reason: string; recipient: string; proxy: boolean;
  proxyName?: string; proxyRelationship?: string; proxyRole?: ProxyRole; signatureMethod?: SignatureMethod;
  digitalSignatureName?: string; signatureAttestation?: string; orderId?: string; externalReference?: string;
  fulfillmentStatus?: string; redemptionStatus?: string; signatureStatus: "not required" | "pending" | "received";
  wetSignatureFile?: string; denialReason?: string;
  proxyBarrier?: string; emergencyException?: boolean; exceptionReason?: string;
  tangoStage?: TangoStage; tangoReconciled?: boolean; allianceNoticeRecorded?: boolean;
  goodCategory?: ConcreteGood;
};
type Audit = {
  time: string;
  person: string;
  action: string;
  id: string;
  initiatedBy: string;
  acknowledgedBy?: string | null;
  method: string;
  requestId: string;
  externalReferenceId: string;
};
type AuditContext = { method?: string; acknowledgedBy?: string | null; person?: string };

const cyfOffices = [
  "North Regional Office (NRO)",
  "South Regional Office (SRO)",
  "East Regional Office (ERO)",
  "West Regional Office (WRO)",
  "Central Regional Office (CRO)",
  "Permanency (PERM)",
  "Mon Valley Regional Office (MVRO)",
] as const;
type CyfOffice = (typeof cyfOffices)[number];
const officeOrgHierarchy: Record<CyfOffice, { code: string; rod: string; clinicalManager: string }> = {
  "North Regional Office (NRO)": { code: "NRO", rod: "Patricia Vance (ROD)", clinicalManager: "Devon Brooks (Clinical Manager)" },
  "South Regional Office (SRO)": { code: "SRO", rod: "Marcus Holloway (ROD)", clinicalManager: "Elena Morales (Clinical Manager)" },
  "East Regional Office (ERO)": { code: "ERO", rod: "Carla Jennings (ROD)", clinicalManager: "Samuel Okafor (Clinical Manager)" },
  "West Regional Office (WRO)": { code: "WRO", rod: "David Kowalski (ROD)", clinicalManager: "Hannah Lin (Clinical Manager)" },
  "Central Regional Office (CRO)": { code: "CRO", rod: "Avery Shah (ROD)", clinicalManager: "Rachel Kim (Clinical Manager)" },
  "Permanency (PERM)": { code: "PERM", rod: "Denise Carter (ROD)", clinicalManager: "Trevor Grant (Clinical Manager)" },
  "Mon Valley Regional Office (MVRO)": { code: "MVRO", rod: "Gregory Patel (ROD)", clinicalManager: "Nadia Hassan (Clinical Manager)" },
};
const legacyOfficeAliases: Record<string, CyfOffice> = {
  "North County": "North Regional Office (NRO)",
  "South County": "South Regional Office (SRO)",
  "East County": "East Regional Office (ERO)",
  "West County": "West Regional Office (WRO)",
  "Central Office": "Central Regional Office (CRO)",
};
const normalizeOffice = (office: string): CyfOffice =>
  (cyfOffices.includes(office as CyfOffice) ? office : legacyOfficeAliases[office] || "Central Regional Office (CRO)") as CyfOffice;

const giftCardMerchants = ["Amazon", "Aldi", "Giant Eagle", "Walmart"] as const;
const legacyMerchantAliases: Record<string, string> = {
  Grocery: "Aldi",
  Pharmacy: "Walmart",
  Transit: "Walmart",
  Utilities: "Walmart",
  "General essentials": "Amazon",
};
const normalizeMerchant = (merchant: string) =>
  (giftCardMerchants as readonly string[]).includes(merchant) ? merchant : legacyMerchantAliases[merchant] || "Walmart";

const seed: Request[] = [
  { id: "GCR-2418", clientId: "CL-008472", clientName: "Marisol R.", program: "Emergency Assistance", office: "North Regional Office (NRO)", amount: 250, merchant: "Aldi", cardType: "Digital", delivery: "Email", status: "Needs review", submitted: "Today, 9:18 AM", requester: "Jordan Lee", reason: "Food support while SNAP benefits are being restored after a case change.", recipient: "marisol.r@example.org", proxy: false, signatureMethod: "direct-client e-signature", signatureStatus: "not required", externalReference: "DHS-EXT-2418" },
  { id: "GCR-2419", clientId: "CL-010284", clientName: "Andre P.", program: "Placement / TAY", office: "East Regional Office (ERO)", amount: 75, merchant: "Walmart", cardType: "Digital", delivery: "Instant digital", status: "Needs review", submitted: "Today, 8:47 AM", requester: "Morgan Ellis", reason: "Essential work and transit supplies for a newly placed young adult starting their first shift.", recipient: "andre.p@example.org", proxy: false, signatureMethod: "direct-client e-signature", signatureStatus: "not required", externalReference: "DHS-EXT-2419" },
  { id: "GCR-2420", clientId: "CL-009330", clientName: "Linh N.", program: "Youth Services", office: "East Regional Office (ERO)", amount: 60, merchant: "Walmart", cardType: "Digital", delivery: "Email", status: "Pending acknowledgment", submitted: "Yesterday, 2:18 PM", requester: "Morgan Ellis", reason: "Prescribed over-the-counter supplies not covered by current benefits.", recipient: "linh.n@example.org", proxy: false, signatureMethod: "direct-client e-signature", signatureStatus: "pending", externalReference: "DHS-EXT-2420" },
  { id: "GCR-2417", clientId: "CL-006105", clientName: "Darnell W.", program: "Family Stabilization", office: "Central Regional Office (CRO)", amount: 120, merchant: "Amazon", cardType: "Digital", delivery: "Email", status: "Pending acknowledgment", submitted: "Yesterday, 3:42 PM", requester: "Avery Shah", reason: "Essential household and work-readiness items following a housing transition.", recipient: "tanya.w@example.org", proxy: true, proxyName: "Tanya W.", proxyRelationship: "Caregiver", proxyRole: "Caseworker", signatureMethod: "proxy digital e-signature", signatureStatus: "pending", externalReference: "DHS-EXT-2417" },
  { id: "GCR-2421", clientId: "CL-011072", clientName: "Priya S.", program: "Housing Prevention", office: "West Regional Office (WRO)", amount: 225, merchant: "Giant Eagle", cardType: "Physical", delivery: "Mailed", status: "Pending acknowledgment", submitted: "Yesterday, 11:06 AM", requester: "Jordan Lee", reason: "Household grocery and basic-needs support while a payment plan is established.", recipient: "eli.s@example.org", proxy: true, proxyName: "Eli S.", proxyRelationship: "Support worker", proxyRole: "In-Home Worker", signatureMethod: "proxy wet signature", signatureStatus: "pending", externalReference: "DHS-EXT-2421" },
  { id: "GCR-2412", clientId: "CL-009814", clientName: "Mei L.", program: "Youth Services", office: "North Regional Office (NRO)", amount: 60, merchant: "Walmart", cardType: "Digital", delivery: "Instant digital", status: "Ready to fulfill", submitted: "May 14, 2024", requester: "Morgan Ellis", reason: "Prescribed over-the-counter supplies not covered by current benefits.", recipient: "mei.l@example.org", proxy: false, signatureMethod: "direct-client e-signature", signatureStatus: "received", orderId: "TNG-88392", externalReference: "TANGO-EXT-2412", fulfillmentStatus: "Queued in Tango", redemptionStatus: "Not yet redeemed" },
  { id: "GCR-2488", clientId: "CL-010916", clientName: "Camila V.", program: "Family Stabilization", office: "Permanency (PERM)", amount: 300, merchant: "Amazon", cardType: "Digital", delivery: "Email", status: "Ready to fulfill", submitted: "May 13, 2024", requester: "Avery Shah", reason: "Essential household items after a documented move into stable housing.", recipient: "noah.v@example.org", proxy: true, proxyName: "Noah V.", proxyRelationship: "Relative", proxyRole: "Caseworker", signatureMethod: "proxy digital e-signature", digitalSignatureName: "Noah V.", signatureAttestation: "I received the gift card on behalf of the client and will deliver it to the client.", signatureStatus: "received", orderId: "TNG-88507", externalReference: "TANGO-EXT-2488", fulfillmentStatus: "Ready for Tango", redemptionStatus: "Not yet redeemed" },
  { id: "GCR-2413", clientId: "CL-008118", clientName: "Sofia K.", program: "Emergency Assistance", office: "South Regional Office (SRO)", amount: 70, merchant: "Aldi", cardType: "Physical", delivery: "Mailed", status: "Ready to fulfill", submitted: "May 12, 2024", requester: "Jordan Lee", reason: "Short-term grocery support while the household waits for a benefits renewal decision.", recipient: "riley.k@example.org", proxy: true, proxyName: "Riley K.", proxyRelationship: "In-home support worker", proxyRole: "In-Home Worker", signatureMethod: "proxy wet signature", signatureStatus: "received", wetSignatureFile: "gcr-2413-wet-signature-photo.svg", signatureAttestation: "I received the gift card on behalf of the client and will deliver it to the client.", orderId: "TNG-88465", externalReference: "TANGO-EXT-2413", fulfillmentStatus: "Ready for Tango", redemptionStatus: "Not yet redeemed" },
  { id: "GCR-2401", clientId: "CL-007901", clientName: "Reggie B.", program: "Emergency Assistance", office: "Mon Valley Regional Office (MVRO)", amount: 95, merchant: "Giant Eagle", cardType: "Physical", delivery: "Mailed", status: "Fulfilled", submitted: "May 10, 2024", requester: "Jordan Lee", reason: "Short-term food support during a documented interruption in income.", recipient: "eli.b@example.org", proxy: true, proxyName: "Eli B.", proxyRelationship: "Support worker", proxyRole: "In-Home Worker", signatureMethod: "proxy wet signature", signatureStatus: "received", wetSignatureFile: "gcr-2401-handoff.svg", orderId: "TNG-88421", externalReference: "TANGO-EXT-2401", fulfillmentStatus: "Delivered May 15, 2024", redemptionStatus: "Redeemed May 16, 2024" },
  { id: "GCR-2398", clientId: "CL-007644", clientName: "Nia C.", program: "Housing Prevention", office: "Central Regional Office (CRO)", amount: 45, merchant: "Walmart", cardType: "Digital", delivery: "Email", status: "Denied", submitted: "May 8, 2024", requester: "Jordan Lee", reason: "One-time household support while a payment plan is established.", recipient: "nia.c@example.org", proxy: false, signatureMethod: "direct-client e-signature", signatureStatus: "not required", externalReference: "DHS-EXT-2398", denialReason: "Attach the current payment-plan note to the case record before resubmitting." },
];
const seedAudit: Audit[] = [
  { time: "Today, 9:24 AM", person: "Jordan Lee", action: "Submitted GCR-2418 for approval", id: "GCR-2418-init", initiatedBy: "Jordan Lee", acknowledgedBy: null, method: "Request initiated", requestId: "GCR-2418", externalReferenceId: "DHS-EXT-2418" },
  { time: "Today, 8:52 AM", person: "Morgan Ellis", action: "Submitted GCR-2419 for approval", id: "GCR-2419-init", initiatedBy: "Morgan Ellis", acknowledgedBy: null, method: "Request initiated", requestId: "GCR-2419", externalReferenceId: "DHS-EXT-2419" },
  { time: "Yesterday, 2:20 PM", person: "Morgan Ellis", action: "Submitted GCR-2420 for approval", id: "GCR-2420-init", initiatedBy: "Morgan Ellis", acknowledgedBy: null, method: "Request initiated", requestId: "GCR-2420", externalReferenceId: "DHS-EXT-2420" },
  { time: "Yesterday, 2:42 PM", person: "Avery Shah", action: "Approval recorded for GCR-2420", id: "GCR-2420-approval", initiatedBy: "Avery Shah", acknowledgedBy: null, method: "Supervisor approval", requestId: "GCR-2420", externalReferenceId: "DHS-EXT-2420" },
  { time: "Yesterday, 3:01 PM", person: "Linh N.", action: "Direct client e-signature received for GCR-2420", id: "GCR-2420-client-esign", initiatedBy: "Morgan Ellis", acknowledgedBy: "Linh N.", method: "Client e-signature", requestId: "GCR-2420", externalReferenceId: "DHS-EXT-2420" },
  { time: "Yesterday, 3:43 PM", person: "System", action: "Acknowledgment link sent to authorized proxy", id: "GCR-2417-link", initiatedBy: "Avery Shah", acknowledgedBy: null, method: "Acknowledgment link sent", requestId: "GCR-2417", externalReferenceId: "DHS-EXT-2417" },
  { time: "Yesterday, 4:06 PM", person: "Avery Shah", action: "Approval recorded for GCR-2417", id: "GCR-2417-approval", initiatedBy: "Avery Shah", acknowledgedBy: null, method: "Supervisor approval", requestId: "GCR-2417", externalReferenceId: "DHS-EXT-2417" },
  { time: "Yesterday, 4:28 PM", person: "Jordan Lee", action: "Submitted GCR-2421 for approval", id: "GCR-2421-init", initiatedBy: "Jordan Lee", acknowledgedBy: null, method: "Request initiated", requestId: "GCR-2421", externalReferenceId: "DHS-EXT-2421" },
  { time: "May 14, 2:18 PM", person: "Morgan Ellis", action: "Tango fulfillment confirmed", id: "GCR-2412-fulfillment", initiatedBy: "Morgan Ellis", acknowledgedBy: null, method: "Tango fulfillment confirmed", requestId: "GCR-2412", externalReferenceId: "TANGO-EXT-2412" },
  { time: "May 13, 3:12 PM", person: "Noah V.", action: "Completed proxy digital e-signature for GCR-2488", id: "GCR-2488-proxy-esign", initiatedBy: "Avery Shah", acknowledgedBy: "Noah V.", method: "Proxy e-signature", requestId: "GCR-2488", externalReferenceId: "TANGO-EXT-2488" },
  { time: "May 13, 3:30 PM", person: "Avery Shah", action: "Tango fulfillment confirmed for GCR-2488", id: "GCR-2488-fulfillment", initiatedBy: "Avery Shah", acknowledgedBy: "Noah V.", method: "Tango fulfillment confirmed", requestId: "GCR-2488", externalReferenceId: "TANGO-EXT-2488" },
  { time: "May 12, 9:18 AM", person: "Jordan Lee", action: "Submitted GCR-2413 for approval", id: "GCR-2413-init", initiatedBy: "Jordan Lee", acknowledgedBy: null, method: "Request initiated", requestId: "GCR-2413", externalReferenceId: "TANGO-EXT-2413" },
  { time: "May 12, 10:04 AM", person: "Avery Shah", action: "Approval recorded for GCR-2413", id: "GCR-2413-approval", initiatedBy: "Avery Shah", acknowledgedBy: null, method: "Supervisor approval", requestId: "GCR-2413", externalReferenceId: "TANGO-EXT-2413" },
  { time: "May 12, 1:26 PM", person: "Riley K.", action: "Wet signature photo captured for GCR-2413", id: "GCR-2413-wet-signature", initiatedBy: "Jordan Lee", acknowledgedBy: "Riley K.", method: "Wet signature photo captured", requestId: "GCR-2413", externalReferenceId: "TANGO-EXT-2413" },
  { time: "May 10, 10:15 AM", person: "Jordan Lee", action: "Submitted GCR-2401 for approval", id: "GCR-2401-init", initiatedBy: "Jordan Lee", acknowledgedBy: null, method: "Request initiated", requestId: "GCR-2401", externalReferenceId: "TANGO-EXT-2401" },
  { time: "May 10, 11:02 AM", person: "Avery Shah", action: "Approval recorded for GCR-2401", id: "GCR-2401-approval", initiatedBy: "Avery Shah", acknowledgedBy: null, method: "Supervisor approval", requestId: "GCR-2401", externalReferenceId: "TANGO-EXT-2401" },
  { time: "May 11, 1:14 PM", person: "Eli B.", action: "Wet signature photo captured for GCR-2401", id: "GCR-2401-wet-signature", initiatedBy: "Eli B.", acknowledgedBy: "Eli B.", method: "Wet signature photo captured", requestId: "GCR-2401", externalReferenceId: "TANGO-EXT-2401" },
  { time: "May 15, 9:12 AM", person: "Jordan Lee", action: "Tango fulfillment confirmed for GCR-2401", id: "GCR-2401-fulfillment", initiatedBy: "Jordan Lee", acknowledgedBy: "Eli B.", method: "Tango fulfillment confirmed", requestId: "GCR-2401", externalReferenceId: "TANGO-EXT-2401" },
  { time: "May 16, 4:45 PM", person: "System", action: "Redemption recorded for GCR-2401", id: "GCR-2401-redemption", initiatedBy: "System", acknowledgedBy: "Eli B.", method: "Redemption recorded", requestId: "GCR-2401", externalReferenceId: "TANGO-EXT-2401" },
  { time: "May 8, 9:12 AM", person: "Jordan Lee", action: "Submitted GCR-2398 for approval", id: "GCR-2398-init", initiatedBy: "Jordan Lee", acknowledgedBy: null, method: "Request initiated", requestId: "GCR-2398", externalReferenceId: "DHS-EXT-2398" },
  { time: "May 8, 10:03 AM", person: "Avery Shah", action: "Denied GCR-2398 with a resubmission reason", id: "GCR-2398-denial", initiatedBy: "Avery Shah", acknowledgedBy: null, method: "Supervisor denial", requestId: "GCR-2398", externalReferenceId: "DHS-EXT-2398" },
];
const providerNav = [
  ["clients", "Clients", Search], ["requests", "My requests", ClipboardCheck],
] as const;
const adminNav = [
  ["approvals", "Review queue", ShieldCheck],
  ["requests", "All requests", ClipboardCheck],
  ["acknowledgments", "Acknowledgments", HandCoins],
  ["fulfillment", "Fulfillment", Send],
  ["reports", "Reports & audit", LayoutDashboard],
] as const;
const allStatuses: Status[] = ["Needs review", "Pending acknowledgment", "Ready to fulfill", "Fulfilled", "Denied"];
const concreteGoods: ConcreteGood[] = ["Gift Cards", "Food & Nutrition", "Clothing", "Baby & Child Supplies", "Furniture", "Household Essentials", "Hygiene & Personal Care", "School Supplies", "Other Essential Goods"];
const merchantForGood = (good: ConcreteGood) => good === "Food & Nutrition" ? "Aldi" : good === "Gift Cards" ? "" : good === "Hygiene & Personal Care" || good === "Other Essential Goods" ? "Walmart" : "Amazon";
const money = (n: number) => `$${n.toFixed(2)}`;
const emailOK = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const officeHierarchyFor = (office: string) => officeOrgHierarchy[normalizeOffice(office)];
const routeFor = (r: { program: string; amount: number; office: string }) => {
  if (r.program === "Placement / TAY") return "Brooke → Britt → pickup coordination";
  const org = officeHierarchyFor(r.office);
  return r.amount >= 200
    ? `${org.rod} or ${org.clinicalManager} · ${org.code}`
    : `Supervisor / In-Home Navigator · ${org.code}`;
};
const signatureMethodFor = (request: Request): SignatureMethod =>
  request.signatureMethod ||
  (request.proxy
    ? request.wetSignatureFile
      ? "proxy wet signature"
      : "proxy digital e-signature"
    : "direct-client e-signature");
const demoWetSignatureAliases: Record<string, string> = {
  "GCR-2413-wet-signature-photo.jpg": "gcr-2413-wet-signature-photo.svg",
  "GCR-2401-handoff.jpg": "gcr-2401-handoff.svg",
};
const normalizeRequest = (request: Request): Request => ({
  ...request,
  office: normalizeOffice(request.office),
  merchant: normalizeMerchant(request.merchant),
  signatureMethod: signatureMethodFor(request),
  proxyRole: request.proxy ? request.proxyRole || "Caseworker" : request.proxyRole,
  wetSignatureFile: request.wetSignatureFile ? demoWetSignatureAliases[request.wetSignatureFile] || request.wetSignatureFile : request.wetSignatureFile,
});
const isProxyDigital = (request: Request) => request.proxy && signatureMethodFor(request) === "proxy digital e-signature";
const auditMethodFor = (event: Partial<Audit>, request?: Request) => {
  if (event.method) return event.method;
  const action = `${event.action || ""}`.toLowerCase();
  if (action.includes("link sent")) return "Acknowledgment link sent";
  if (action.includes("wet-signature") || action.includes("wet signature") || action.includes("photo")) return "Wet signature photo captured";
  if (action.includes("proxy") && (action.includes("e-sign") || action.includes("digital"))) return "Proxy e-signature";
  if (action.includes("e-signature") || action.includes("signature received") || action.includes("acknowledg")) return request?.proxy ? "Proxy e-signature" : "Client e-signature";
  if (action.includes("approval")) return "Supervisor approval";
  if (action.includes("denied") || action.includes("denial")) return "Supervisor denial";
  if (action.includes("resubmit")) return "Request resubmitted";
  if (action.includes("fulfillment")) return "Tango fulfillment confirmed";
  if (action.includes("submitted") || action.includes("created")) return "Request initiated";
  return "Workflow activity";
};
const normalizeAudit = (event: Partial<Audit>, requests: Request[]): Audit => {
  const request = requests.find((candidate) => candidate.id === event.requestId || candidate.id === event.id);
  const requestId = event.requestId || event.id || request?.id || "Unknown request";
  const method = auditMethodFor(event, request);
  const acknowledgmentEvent = method === "Client e-signature" || method === "Proxy e-signature" || method === "Wet signature photo captured";
  return {
    time: event.time || "Unknown time",
    person: event.person || "System",
    action: event.action || method,
    id: event.id || requestId,
    initiatedBy: event.initiatedBy || request?.requester || event.person || "System",
    acknowledgedBy: event.acknowledgedBy ?? (acknowledgmentEvent ? event.person || null : null),
    method,
    requestId,
    externalReferenceId: event.externalReferenceId || request?.externalReference || request?.clientId || "Not assigned",
  };
};
const createAudit = (request: Request, person: string, action: string, method: string, acknowledgedBy: string | null = null): Audit => ({
  time: "Just now",
  person,
  action,
  id: request.id,
  initiatedBy: person,
  acknowledgedBy,
  method,
  requestId: request.id,
  externalReferenceId: request.externalReference || request.clientId,
});
const mergeSeedRequests = (stored: unknown): Request[] => {
  const existing = Array.isArray(stored) ? stored.map((request) => normalizeRequest(request as Request)) : [];
  const ids = new Set(existing.map((request) => request.id));
  return [...existing, ...seed.filter((request) => !ids.has(request.id)).map(normalizeRequest)];
};
const auditKey = (event: Audit) => `${event.requestId}|${event.method}|${event.action}`;
const mergeSeedAudit = (stored: unknown, requests: Request[]): Audit[] => {
  const existing = Array.isArray(stored)
    ? stored.map((event) => normalizeAudit(event as Partial<Audit>, requests))
    : [];
  const keys = new Set(existing.map(auditKey));
  const missing = seedAudit
    .map((event) => normalizeAudit(event, requests))
    .filter((event) => {
      const key = auditKey(event);
      if (keys.has(key)) return false;
      keys.add(key);
      return true;
    });
  return [...existing, ...missing];
};

function Button({ children, onClick, variant = "primary", disabled, id, className = "" }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "text" | "danger"; disabled?: boolean; id?: string; className?: string }) {
  const colors = { primary: "bg-zinc-950 text-white hover:bg-zinc-800", secondary: "border border-zinc-400 bg-white text-zinc-900 hover:bg-zinc-100", text: "text-zinc-700 hover:bg-zinc-100", danger: "border border-zinc-500 bg-white text-zinc-900 hover:bg-zinc-100" };
  return <button data-testid={id} disabled={disabled} onClick={onClick} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 disabled:cursor-not-allowed disabled:opacity-45 ${colors[variant]} ${className}`}>{children}</button>;
}
function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 flex items-center gap-1 text-sm font-semibold text-zinc-800">{label}{required && <span className="text-zinc-500">*</span>}</span>{children}{hint && <span className="mt-1.5 block text-xs leading-5 text-zinc-500">{hint}</span>}</label>;
}
function Chip({ status }: { status: Status }) {
  const style = status === "Needs review" ? "bg-zinc-900 text-white" : status === "Fulfilled" ? "bg-zinc-700 text-white" : status === "Denied" ? "border border-zinc-400 bg-white" : "border border-zinc-300 bg-zinc-100 text-zinc-700";
  return <span data-testid={`status-${status.replaceAll(" ", "-").toLowerCase()}`} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${style}`}><span className={`h-1.5 w-1.5 rounded-full ${status === "Needs review" || status === "Fulfilled" ? "bg-white" : "bg-zinc-500"}`} />{status}</span>;
}
function Header({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  void description;
  return <div className="mb-7 flex flex-col justify-between gap-4 border-b border-zinc-300 pb-6 sm:flex-row sm:items-end"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">{eyebrow}</p><h1 data-testid={`heading-${title.toLowerCase().replaceAll(" ", "-")}`} className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">{title}</h1></div>{action}</div>;
}
function RoleSwitcher({ role, change }: { role: Role; change: (next: Role) => void }) {
  return <div className="flex shrink-0 items-center gap-2 border-l border-zinc-700 pl-3" aria-label="Role"><span className="hidden text-[10px] font-black uppercase tracking-[0.13em] text-zinc-400 xl:inline">Role</span><div className="flex items-center gap-0.5 rounded-md border border-zinc-700 bg-zinc-900 p-0.5"><button data-testid="toggle-role-provider" onClick={() => change("Provider")} className={`min-h-8 rounded px-2.5 text-[11px] font-bold ${role === "Provider" ? "bg-zinc-100 text-zinc-950" : "text-zinc-300 hover:bg-zinc-800"}`}>Provider</button><button data-testid="toggle-role-admin" onClick={() => change("Admin")} className={`min-h-8 rounded px-2.5 text-[11px] font-bold ${role === "Admin" ? "bg-zinc-100 text-zinc-950" : "text-zinc-300 hover:bg-zinc-800"}`}>Admin</button><button data-testid="toggle-role-proxy" onClick={() => change("Proxy")} className={`min-h-8 rounded px-2.5 text-[11px] font-bold ${role === "Proxy" ? "bg-zinc-100 text-zinc-950" : "text-zinc-300 hover:bg-zinc-800"}`}>Proxy</button></div></div>;
}

function ClientHistory({ clientId, requests }: { clientId: string; requests: Request[] }) {
  const matches = requests.filter((request) => request.clientId.toLowerCase() === clientId.trim().toLowerCase());
  return <div data-testid="client-history-panel" className="rounded-md border border-zinc-300 bg-zinc-50 p-4">
    <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold">Client request history</p><p className="mt-1 text-xs leading-5 text-zinc-600">Matches the client ID above so staff can check for recent or duplicate support before continuing.</p></div><ClipboardCheck size={17} className="shrink-0 text-zinc-500" /></div>
  {clientId.trim() && matches.length ? <div className="mt-3 divide-y divide-zinc-200 border-t border-zinc-200">{matches.slice(0, 3).map((request) => <div data-testid={`history-row-${request.id}`} key={request.id} className="grid gap-1 py-3 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="text-sm font-semibold">{request.id} · {request.program}</p><p className="text-xs text-zinc-500">{request.submitted} · {request.merchant}</p></div><div className="flex items-center gap-2 sm:justify-end"><span className="text-sm font-semibold">{money(request.amount)}</span><Chip status={request.status} /></div></div>)}</div> : <p data-testid={clientId.trim() ? "client-history-no-matches" : "client-history-empty"} className="mt-3 border-t border-zinc-200 pt-3 text-sm text-zinc-500">{clientId.trim() ? "No matching requests found." : "Enter a client ID to review recent request history."}</p>}
  </div>;
}

type ClientProfile = { clientId: string; clientName: string; program: string; office: string };

function Clients({ requests, startRequest }: { requests: Request[]; startRequest: (client: ClientProfile, good: ConcreteGood) => void }) {
  const [query, setQuery] = useState("");
  const profiles = useMemo(() => {
    const unique = new Map<string, ClientProfile>();
    requests.forEach((request) => {
      if (request.clientName === "New client request") return;
      if (!unique.has(request.clientId)) unique.set(request.clientId, { clientId: request.clientId, clientName: request.clientName, program: request.program, office: request.office });
    });
    return Array.from(unique.values());
  }, [requests]);
  const filtered = profiles.filter((client) => `${client.clientId} ${client.clientName} ${client.program}`.toLowerCase().includes(query.toLowerCase()));
  const [selectedId, setSelectedId] = useState(profiles[0]?.clientId || "");
  const selected = filtered.find((client) => client.clientId === selectedId) || filtered[0];
  const history = selected ? requests.filter((request) => request.clientId === selected.clientId) : [];
  return <div>
    <Header eyebrow="Provider workspace" title="Clients" description="Find a client before requesting concrete goods or reviewing recent support." />
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
        <div className="border-b p-4"><label className="label">Find a client</label><div className="relative mt-2"><Search size={17} className="absolute left-3 top-3 text-zinc-500" /><input data-testid="input-client-search" value={query} onChange={(event) => setQuery(event.target.value)} className="field pl-9" placeholder="Name or client ID" /></div></div>
        <div className="max-h-[620px] overflow-y-auto">{filtered.map((client) => <button data-testid={`button-client-${client.clientId}`} key={client.clientId} onClick={() => setSelectedId(client.clientId)} className={`w-full border-b px-4 py-4 text-left ${selected?.clientId === client.clientId ? "border-l-4 border-l-zinc-950 bg-zinc-100" : "hover:bg-zinc-50"}`}><p className="font-bold">{client.clientName}</p><p className="mt-1 font-mono text-xs text-zinc-600">{client.clientId}</p><p className="mt-1 text-xs text-zinc-500">{client.program}</p></button>)}{!filtered.length && <p className="p-6 text-center text-sm text-zinc-500">No clients match this search.</p>}</div>
      </section>
      {selected ? <div className="space-y-5">
        <section className="rounded-lg border bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-5"><div><p className="label">Client record</p><h2 className="mt-1 text-2xl font-bold">{selected.clientName}</h2><p className="mt-1 font-mono text-sm text-zinc-600">{selected.clientId}</p></div><div className="text-right"><p className="text-sm font-semibold">{selected.program}</p><p className="mt-1 text-xs text-zinc-500">{selected.office}</p></div></div>
          <div className="mt-5"><h3 className="font-bold">Request a concrete good</h3><p className="mt-1 text-sm text-zinc-600">Choose the category that best matches the client’s documented need.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{concreteGoods.map((good) => <button data-testid={`button-good-${good.toLowerCase().replaceAll(" ", "-").replaceAll("&", "and")}`} key={good} onClick={() => startRequest(selected, good)} className="group min-h-24 rounded-md border border-zinc-300 bg-white p-4 text-left transition-colors hover:border-zinc-700 hover:bg-zinc-50"><Store size={18} className="text-zinc-500 group-hover:text-zinc-900" /><span className="mt-3 block text-sm font-bold">{good}</span></button>)}</div></div>
        </section>
        <section className="rounded-lg border bg-white shadow-sm"><div className="border-b px-5 py-4"><h3 className="font-bold">Recent support</h3><p className="mt-1 text-xs text-zinc-500">Review previous requests before submitting another item.</p></div>{history.map((request) => <div key={request.id} className="grid gap-2 border-b px-5 py-4 last:border-0 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="text-sm font-semibold">{request.goodCategory || request.merchant}</p><p className="mt-1 text-xs text-zinc-500">{request.id} · {request.submitted}</p></div><div className="flex items-center gap-3"><b className="text-sm">{money(request.amount)}</b><Chip status={request.status} /></div></div>)}</section>
      </div> : <div className="rounded-lg border bg-white p-10 text-center text-sm text-zinc-500">Select a client to view their record.</div>}
    </div>
  </div>;
}

function tangoStageFor(request: Request): TangoStage {
  if (request.tangoStage) return request.tangoStage;
  if (request.status === "Fulfilled" || request.fulfillmentStatus?.toLowerCase().includes("delivered")) return "Fulfilled";
  if (request.fulfillmentStatus?.toLowerCase().includes("ready for tango")) return "Validated";
  if (request.orderId || request.fulfillmentStatus?.toLowerCase().includes("queued")) return "Submitted";
  return "Validated";
}

function TangoFulfillment({ requests, setRequests, setAudit, notify }: {
  requests: Request[];
  setRequests: React.Dispatch<React.SetStateAction<Request[]>>;
  setAudit: React.Dispatch<React.SetStateAction<Audit[]>>;
  notify: (message: string) => void;
}) {
  const eligible = requests.filter((request) => request.status === "Ready to fulfill" || request.status === "Fulfilled");
  const [selectedId, setSelectedId] = useState(eligible[0]?.id || "");
  const selected = eligible.find((request) => request.id === selectedId) || eligible[0];
  const [merchant, setMerchant] = useState(selected?.merchant || "");
  const [recipient, setRecipient] = useState(selected?.recipient || "");
  useEffect(() => {
    if (selected) {
      setSelectedId(selected.id);
      setMerchant(selected.merchant);
      setRecipient(selected.recipient);
    }
  }, [selected?.id]);
  if (!selected) return <div className="mb-6 rounded-lg border bg-white p-8 text-center"><CheckCircle2 className="mx-auto text-zinc-500" /><h2 className="mt-3 font-bold">No orders ready for Tango</h2><p className="mt-1 text-sm text-zinc-600">Requests appear here after the required acknowledgment is received.</p></div>;

  const stage = tangoStageFor(selected);
  const steps: TangoStage[] = ["Validated", "Submitted", "Fulfilled"];
  const activeIndex = stage === "Rejected" ? 1 : steps.indexOf(stage);
  const save = (changes: Partial<Request>, action: string, method: string) => {
    const updated = { ...selected, ...changes };
    setRequests((old) => old.map((request) => request.id === selected.id ? updated : request));
    setAudit((old) => [createAudit(updated, "Avery Shah", action, method), ...old]);
  };
  const submitOrder = () => {
    if (!merchant || !emailOK(recipient)) {
      notify("Enter a merchant and valid recipient email before submitting.");
      return;
    }
    const digits = Number(selected.id.replace(/\D/g, "")) || 1;
    save({
      merchant,
      recipient,
      tangoStage: "Submitted",
      orderId: selected.orderId || `TNG-${88000 + digits % 1000}`,
      externalReference: selected.externalReference || `TANGO-EXT-${digits}`,
      fulfillmentStatus: "Submitted to Tango",
    }, `${stage === "Rejected" ? "Corrected and resubmitted" : "Submitted"} Tango order for ${selected.id}`, "Tango order submitted");
    notify(`${selected.id} submitted to Tango.`);
  };
  const recordFulfillment = () => {
    save({ tangoStage: "Fulfilled", status: "Fulfilled", fulfillmentStatus: selected.cardType === "Physical" ? "Released for Alliance mailing" : "Digital card delivered", redemptionStatus: selected.redemptionStatus || "Not yet redeemed" }, `Tango fulfillment confirmed for ${selected.id}`, "Tango fulfillment confirmed");
    notify(`${selected.id} fulfillment recorded.`);
  };
  const reconcile = () => {
    save({ tangoReconciled: true }, `Reconciled Tango order for ${selected.id}`, "Fiscal reconciliation");
    notify(`${selected.id} reconciled.`);
  };
  const recordAlliance = () => {
    save({ allianceNoticeRecorded: true }, `Recorded Alliance mailed-card notice for ${selected.id}`, "Alliance mailed-card notice");
    notify(`Alliance notice recorded for ${selected.id}.`);
  };

  return <section data-testid="tango-fulfillment-workspace" className="mb-7 overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-sm">
    <div className="border-b border-zinc-300 bg-zinc-950 px-5 py-5 text-white sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">Gift-card fulfillment</p><h2 className="mt-1 text-xl font-bold">Tango orders</h2><p className="mt-1 text-sm text-zinc-300">Send acknowledged requests to Tango and track the returned result.</p></div><span className="rounded-full border border-zinc-600 px-3 py-1.5 text-xs font-semibold">{eligible.filter((request) => { const requestStage = tangoStageFor(request); return requestStage === "Validated" || requestStage === "Rejected"; }).length} ready to send</span></div>
    </div>
    <div className="grid lg:grid-cols-[300px_1fr]">
      <div className="border-b border-zinc-300 bg-zinc-50 lg:border-b-0 lg:border-r">
        <p className="px-4 pb-2 pt-4 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">Fulfillment queue</p>
        {eligible.map((request) => <button data-testid={`button-select-tango-${request.id}`} key={request.id} onClick={() => setSelectedId(request.id)} className={`w-full border-t px-4 py-4 text-left transition-colors ${selected.id === request.id ? "border-l-4 border-l-zinc-950 bg-white" : "hover:bg-zinc-100"}`}><div className="flex items-center justify-between gap-3"><b className="text-sm">{request.id}</b><span className="text-sm font-bold">{money(request.amount)}</span></div><p className="mt-1 text-sm">{request.clientName}</p><div className="mt-2 flex items-center justify-between gap-2 text-xs text-zinc-500"><span>{request.merchant} · {request.cardType}</span><span className="font-semibold">{tangoStageFor(request)}</span></div></button>)}
      </div>
      <div className="min-w-0 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-5"><div><p className="label">Selected request</p><h3 className="mt-1 text-xl font-bold">{selected.id} · {selected.clientName}</h3><p className="mt-1 text-sm text-zinc-600">{selected.program} · requested by {selected.requester}</p></div><span data-testid="status-tango-lifecycle" className={`rounded-full px-3 py-1.5 text-xs font-bold ${stage === "Rejected" ? "border border-zinc-500 bg-white" : stage === "Fulfilled" ? "bg-zinc-800 text-white" : "bg-zinc-200 text-zinc-800"}`}>{stage}</span></div>

        <div className="my-6 grid grid-cols-3 gap-2">{steps.map((step, index) => <div key={step} className={`border-t-2 pt-3 ${index <= activeIndex && stage !== "Rejected" ? "border-zinc-900" : "border-zinc-300"}`}><div className="flex items-center gap-2"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${index <= activeIndex && stage !== "Rejected" ? "bg-zinc-900 text-white" : "border border-zinc-400 text-zinc-500"}`}>{index < activeIndex && stage !== "Rejected" ? <Check size={13} /> : index + 1}</span><span className="text-xs font-semibold">{step}</span></div></div>)}</div>

        {stage === "Rejected" && <div data-testid="tango-error-correction" className="mb-5 rounded-md border border-zinc-400 bg-zinc-100 p-4 text-sm"><b>Tango rejected this order.</b><p className="mt-1 text-zinc-600">Correct the highlighted order details, then resubmit the request.</p></div>}

        <div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
          <div className="rounded-md border border-zinc-300 p-4">
            <h4 className="text-sm font-bold">Order sent to Tango</h4>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><p className="label">Amount</p><p className="value text-lg font-bold">{money(selected.amount)}</p></div>
              <div><p className="label">Card type</p><p className="value">{selected.cardType} · {selected.delivery}</p></div>
              <label><span className="label">Gift card merchant</span><select data-testid="select-tango-correction-merchant" disabled={stage !== "Validated" && stage !== "Rejected"} value={merchant} onChange={(event) => setMerchant(event.target.value)} className="field mt-1 disabled:bg-zinc-100">{giftCardMerchants.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span className="label">Recipient email</span><input data-testid="input-tango-correction-email" disabled={stage !== "Validated" && stage !== "Rejected"} value={recipient} onChange={(event) => setRecipient(event.target.value)} className="field mt-1 disabled:bg-zinc-100" /></label>
              <div><p className="label">Card template</p><p className="mt-1 break-words font-mono text-xs">{selected.cardType === "Physical" ? "DHS-PHYSICAL-ESSENTIALS" : "DHS-DIGITAL-ESSENTIALS"}</p></div>
              <div><p className="label">DHS request reference</p><p className="mt-1 font-mono text-xs">{selected.id}</p></div>
            </div>
          </div>
          <div className="rounded-md border border-zinc-300 bg-zinc-50 p-4">
            <h4 className="text-sm font-bold">Tango response</h4>
            <div className="mt-4 space-y-4">
              <div><p className="label">Tango order ID</p><p data-testid="text-tango-order-id" className="mt-1 font-mono text-sm">{selected.orderId || "Assigned after submission"}</p></div>
              <div><p className="label">External reference</p><p data-testid="text-tango-external-id" className="mt-1 break-words font-mono text-sm">{selected.externalReference || "Not assigned"}</p></div>
              <div><p className="label">Fulfillment result</p><p data-testid="text-tango-card-status" className="mt-1 text-sm font-semibold">{selected.fulfillmentStatus || "Not submitted"}</p></div>
              <div><p className="label">Redemption</p><p className="mt-1 text-sm">{selected.redemptionStatus || "Not reported"}</p></div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t pt-5">
          {(stage === "Validated" || stage === "Rejected") && <Button onClick={submitOrder} id="button-submit-tango-order"><Send size={16} />{stage === "Rejected" ? "Resubmit corrected order" : "Send order to Tango"}</Button>}
          {stage === "Submitted" && <Button onClick={recordFulfillment} id="button-record-tango-fulfillment"><CheckCircle2 size={16} />Record Tango fulfillment</Button>}
          {stage === "Fulfilled" && !selected.tangoReconciled && <Button variant="secondary" onClick={reconcile} id="button-reconcile-order"><ClipboardCheck size={16} />Mark reconciled</Button>}
          {selected.tangoReconciled && <span data-testid="status-tango-reconciled" className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-3 py-2 text-sm font-semibold"><Check size={16} />Reconciled</span>}
          {selected.cardType === "Physical" && stage !== "Validated" && !selected.allianceNoticeRecorded && <Button variant="secondary" onClick={recordAlliance} id="button-alliance-billing"><Mail size={16} />Record Alliance mailing notice</Button>}
          {selected.allianceNoticeRecorded && <span data-testid="status-alliance-recorded" className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-3 py-2 text-sm font-semibold"><Check size={16} />Alliance notice recorded</span>}
        </div>
      </div>
    </div>
  </section>;
}

function AccessibilityPanel() {
  const [open, setOpen] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  useEffect(() => {
    const showAccessibility = () => setOpen(true);
    window.addEventListener("open-dhs-accessibility", showAccessibility);
    return () => window.removeEventListener("open-dhs-accessibility", showAccessibility);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dhs-large-text", largeText);
    return () => document.documentElement.classList.remove("dhs-large-text");
  }, [largeText]);
  useEffect(() => {
    document.documentElement.classList.toggle("dhs-high-contrast", highContrast);
    return () => document.documentElement.classList.remove("dhs-high-contrast");
  }, [highContrast]);
  if (!open) return null;
  return <div data-testid="accessibility-panel" className="fixed right-6 top-20 z-50 w-72 rounded-md border border-zinc-300 bg-white p-4 text-zinc-950 shadow-xl">
    <div className="flex items-center justify-between"><p className="font-bold">Accessibility settings</p><button data-testid="button-close-accessibility" onClick={() => setOpen(false)} className="rounded p-1 text-zinc-500"><X size={18} /></button></div>
    <p className="mt-1 text-xs text-zinc-500">Display preferences</p>
    <label className="mt-4 flex gap-2 text-sm"><input data-testid="checkbox-large-text" type="checkbox" checked={largeText} onChange={(event) => setLargeText(event.target.checked)} /> Larger text</label>
    <label className="mt-3 flex gap-2 text-sm"><input data-testid="checkbox-high-contrast" type="checkbox" checked={highContrast} onChange={(event) => setHighContrast(event.target.checked)} /> Higher contrast</label>
  </div>;
}

function NewRequest({ add, cancel, historyRequests, client, good }: { add: (request: Request) => void; cancel: () => void; historyRequests: Request[]; client: ClientProfile; good: ConcreteGood }) {
  const [step, setStep] = useState(1); const [error, setError] = useState(""); const [done, setDone] = useState(false);
  const [form, setForm] = useState({ clientId: client.clientId, program: client.program, office: normalizeOffice(client.office) as string, amount: "85", merchant: merchantForGood(good), cardType: "Digital" as "Digital" | "Physical", delivery: "Email" as Request["delivery"], reason: "", recipient: "", proxy: false, proxyName: "", proxyRelationship: "", proxyRole: "" as ProxyRole | "", proxyBarrier: "", signatureMethod: "direct-client e-signature" as SignatureMethod, emergencyException: false, exceptionReason: "" });
  const set = (key: keyof typeof form, value: string | boolean) => setForm((old) => ({ ...old, [key]: value }));
  const selectedOrg = officeHierarchyFor(form.office);
  const previewRoute = routeFor({ program: form.program, amount: Number(form.amount) || 0, office: form.office });
  const next = () => {
    setError("");
    if (step === 1 && (!form.clientId.trim() || !form.program || !form.office)) return setError("Enter a client ID, select a program, and choose a CYF Program Office before continuing.");
    if (step === 2 && (!form.merchant || Number(form.amount) < 25 || Number(form.amount) > 500 || (form.emergencyException && !form.exceptionReason.trim()))) return setError(form.emergencyException ? "Document the supervisor-approved emergency exception before continuing." : "Enter an amount from $25 to $500 and select a gift card merchant.");
    if (step === 3 && (!form.reason.trim() || !emailOK(form.recipient) || (form.proxy && (!form.proxyName.trim() || !form.proxyRole || !form.proxyBarrier.trim() || !form.signatureMethod || form.signatureMethod === "direct-client e-signature")))) return setError(form.proxy ? "Add a justification, valid proxy email, proxy name, authorized role, documented digital-access barrier, and signature method." : "Add a justification and valid delivery email.");
    setStep((old) => Math.min(4, old + 1));
  };
  const submit = () => { const id = `GCR-${2421 + Math.floor(Math.random() * 50)}`; add({ id, clientId: form.clientId, clientName: client.clientName, program: form.program, office: form.office, amount: Number(form.amount), merchant: form.merchant, goodCategory: good, cardType: form.cardType, delivery: form.delivery, status: "Needs review", submitted: "Just now", requester: "Jordan Lee", reason: form.reason, recipient: form.recipient, proxy: form.proxy, proxyName: form.proxyName, proxyRelationship: form.proxyRelationship, proxyRole: form.proxy ? form.proxyRole as ProxyRole : undefined, proxyBarrier: form.proxy ? form.proxyBarrier : undefined, signatureMethod: form.proxy ? form.signatureMethod : "direct-client e-signature", signatureStatus: "not required", emergencyException: form.emergencyException, exceptionReason: form.emergencyException ? form.exceptionReason : undefined }); setDone(true); };
  if (done) return <div className="mx-auto max-w-2xl"><div className="rounded-lg border border-zinc-300 bg-white p-8 text-center shadow-sm sm:p-12"><div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white"><Check size={28} /></div><p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Request submitted</p><h2 data-testid="text-request-submitted" className="mt-2 text-2xl font-bold text-zinc-950">Gift card request is in review</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-600">The request was routed to {previewRoute}. Track its status from My requests.</p><Button onClick={cancel} className="mt-7" id="button-view-requests">View my requests <ArrowRight size={16} /></Button></div></div>;
  const labels = ["Client & office", "Gift card details", "Delivery & signature", "Review"];
  return <div><Header eyebrow="Request entry" title="New gift card request" description="Document the need, route for approval, and preserve a clear record for every card." action={<span className="text-sm text-zinc-500">Autosaved locally</span>} /><div className="mb-8 grid grid-cols-4 gap-1 sm:gap-3">{labels.map((label, index) => { const n = index + 1; return <div key={label} className={`border-t-2 pt-3 ${n <= step ? "border-zinc-900" : "border-zinc-300"}`}><div className="flex items-center gap-2"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${n < step ? "bg-zinc-900 text-white" : n === step ? "border-2 border-zinc-900" : "border border-zinc-400 text-zinc-500"}`}>{n < step ? <Check size={13} /> : n}</span><span className="hidden text-xs font-semibold sm:inline">{label}</span></div></div>; })}</div>{error && <div data-testid="status-new-request-error" className="mb-5 flex items-start gap-2 rounded-md border border-zinc-400 bg-zinc-100 px-4 py-3 text-sm text-zinc-800"><XCircle size={18} />{error}</div>}<div className="max-w-3xl rounded-lg border border-zinc-300 bg-white p-5 shadow-sm sm:p-7">
    {step === 1 && <div className="grid gap-5 sm:grid-cols-2"><div className="sm:col-span-2"><h2 className="text-lg font-bold">Who is this request for?</h2><p className="mt-1 text-sm text-zinc-600">Use the DHS client identifier from the case record. Do not enter a Social Security number.</p></div><Field label="Client ID" required hint="Example: CL-008472"><input data-testid="input-client-id" value={form.clientId} onChange={(e) => set("clientId", e.target.value)} className="field" placeholder="CL-000000" /></Field><Field label="Program" required><select data-testid="select-program" value={form.program} onChange={(e) => set("program", e.target.value)} className="field"><option value="">Select a program</option>{["Emergency Assistance", "Family Stabilization", "Youth Services", "Housing Prevention", "Placement / TAY"].map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="CYF Program Office" required hint="Maps requests $200+ to the office ROD or Clinical Manager."><select data-testid="select-office" value={form.office} onChange={(e) => set("office", e.target.value)} className="field">{cyfOffices.map((office) => <option key={office}>{office}</option>)}</select></Field><Field label="Case contact"><input data-testid="input-case-contact" className="field" defaultValue="Jordan Lee" /></Field><div data-testid="office-org-hierarchy" className="sm:col-span-2 rounded-md border border-zinc-300 bg-zinc-50 p-4"><div className="flex gap-3"><ShieldCheck size={18} className="shrink-0 text-zinc-600" /><div><p className="text-sm font-semibold">Office approval hierarchy · {selectedOrg.code}</p><p className="mt-1 text-xs leading-5 text-zinc-600">Requests of $200.00 or greater route to <b>{selectedOrg.rod}</b> or <b>{selectedOrg.clinicalManager}</b>.</p></div></div></div><div className="sm:col-span-2"><ClientHistory clientId={form.clientId} requests={historyRequests} /></div></div>}
    {step === 2 && <div className="grid gap-5 sm:grid-cols-2"><div className="sm:col-span-2"><h2 className="text-lg font-bold">What support is needed?</h2><p className="mt-1 text-sm text-zinc-600">Gift card amounts must be between $25.00 and $500.00 and match the immediate, documented need.</p></div><Field label="Requested amount" required hint="Minimum: $25.00 · Maximum per request: $500.00"><input data-testid="input-amount" type="number" min="25" max="500" value={form.amount} onChange={(e) => set("amount", e.target.value)} className="field" /></Field><Field label="Gift card merchant" required><select data-testid="select-merchant" value={form.merchant} onChange={(e) => set("merchant", e.target.value)} className="field"><option value="">Select a merchant</option>{giftCardMerchants.map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Gift card type" required hint="Digital is preferred when the recipient can receive email."><select data-testid="select-card-type" value={form.cardType} onChange={(e) => { const cardType = e.target.value as Request["cardType"]; setForm((old) => ({ ...old, cardType, delivery: cardType === "Physical" ? "Mailed" : "Email", emergencyException: cardType === "Digital" ? false : old.emergencyException, exceptionReason: cardType === "Digital" ? "" : old.exceptionReason })); }} className="field"><option>Digital</option><option>Physical</option></select></Field><div className="sm:col-span-2 rounded-md border border-zinc-300 bg-zinc-50 p-4"><div className="flex gap-3"><ShieldCheck size={19} className="shrink-0" /><div><p className="text-sm font-semibold">Approval routing · {Number(form.amount) >= 200 ? "$200.00 or greater" : "Under $200.00"}</p><p data-testid="status-step2-approval-route" className="mt-1 text-xs leading-5 text-zinc-600">Routes to <b>{previewRoute}</b>.</p>{form.merchant === "Giant Eagle" && <p data-testid="status-giant-eagle-note" className="mt-2 text-xs font-semibold text-zinc-700">Giant Eagle fulfillment is subject to active Tango catalog availability.</p>}{form.cardType === "Physical" && <p data-testid="status-physical-warning" className="mt-2 text-xs font-semibold">Physical cards use limited central stock and require acknowledgment before handoff unless a supervisor records an emergency exception.</p>}</div></div></div></div>}
    {step === 2 && form.cardType === "Physical" && <div className="mt-5 rounded-md border border-zinc-300 bg-zinc-50 p-4"><label className="flex items-start gap-3 text-sm font-semibold"><input data-testid="checkbox-emergency-exception" type="checkbox" checked={form.emergencyException} onChange={(event) => set("emergencyException", event.target.checked)} className="mt-1 h-4 w-4 accent-zinc-900" /><span>Request supervisor emergency exception<span className="mt-1 block text-xs font-normal leading-5 text-zinc-600">Use only when pre-handoff acknowledgment cannot be obtained before an urgent physical-card handoff.</span></span></label>{form.emergencyException && <div className="mt-4"><Field label="Emergency exception justification" required hint="A supervisor must review this before physical inventory is released."><textarea data-testid="input-emergency-exception-reason" value={form.exceptionReason} onChange={(event) => set("exceptionReason", event.target.value)} className="field min-h-24" /></Field></div>}</div>}
     {step === 3 && <div className="grid gap-5">
       <div><h2 className="text-lg font-bold">Delivery and client signature</h2></div>
       <div className="grid gap-3 rounded-md border border-zinc-300 bg-zinc-50 p-4 sm:grid-cols-2">
         <div><p className="label">Gift card delivery</p><p data-testid="text-card-delivery-method" className="mt-1 text-sm font-semibold">{form.cardType === "Physical" ? "Mailed physical card" : "Digital card by email"}</p></div>
         <div><p className="label">Gift card type</p><p className="mt-1 text-sm font-semibold">{form.cardType}</p></div>
       </div>
       <fieldset>
         <legend className="mb-2 text-sm font-semibold">Client signature collection method <span className="text-zinc-500">*</span></legend>
         <div className="grid gap-3 sm:grid-cols-2">
           <label className={`cursor-pointer rounded-md border p-4 ${!form.proxy ? "border-zinc-900 bg-zinc-100" : "border-zinc-300"}`}><input data-testid="radio-signature-direct-email" type="radio" name="signature-collection-path" checked={!form.proxy} onChange={() => setForm((old) => ({ ...old, proxy: false, proxyBarrier: "", signatureMethod: "direct-client e-signature" }))} className="mr-2 accent-zinc-900" /><span className="text-sm font-semibold">Email client for signature</span><span className="mt-1 block text-xs leading-5 text-zinc-600">The client receives the acknowledgment directly by email.</span></label>
           <label className={`cursor-pointer rounded-md border p-4 ${form.proxy ? "border-zinc-900 bg-zinc-100" : "border-zinc-300"}`}><input data-testid="input-authorized-proxy" type="radio" name="signature-collection-path" checked={form.proxy} onChange={() => setForm((old) => ({ ...old, proxy: true, signatureMethod: old.signatureMethod === "direct-client e-signature" ? "proxy digital e-signature" : old.signatureMethod }))} className="mr-2 accent-zinc-900" /><span className="text-sm font-semibold">Collect signature through proxy</span><span className="mt-1 block text-xs leading-5 text-zinc-600">For clients who cannot reliably access digital communications.</span></label>
         </div>
       </fieldset>
       <Field label="Justification" required><textarea data-testid="input-justification" value={form.reason} onChange={(e) => set("reason", e.target.value)} className="field min-h-28 resize-y" placeholder="Describe the immediate need and how this amount was determined..." /></Field>
       <Field label={form.proxy ? "Authorized proxy email" : "Client email"} required><input data-testid="input-recipient-email" type="email" value={form.recipient} onChange={(e) => set("recipient", e.target.value)} className="field" placeholder="name@example.org" /></Field>
       {form.proxy && <div className="grid gap-5 border-l-2 border-zinc-300 pl-4 sm:grid-cols-2">
         <Field label="Proxy full name" required><input data-testid="input-proxy-name" value={form.proxyName} onChange={(e) => set("proxyName", e.target.value)} className="field" /></Field>
         <Field label="Proxy role" required><select data-testid="select-proxy-role" value={form.proxyRole} onChange={(e) => set("proxyRole", e.target.value as ProxyRole)} className="field"><option value="">Select a proxy role</option><option>Caseworker</option><option>In-Home Worker</option></select></Field>
         <Field label="Relationship to client"><input data-testid="input-proxy-relationship" value={form.proxyRelationship} onChange={(e) => set("proxyRelationship", e.target.value)} className="field" /></Field>
         <Field label="Documented digital-access barrier" required><textarea data-testid="input-proxy-barrier" value={form.proxyBarrier} onChange={(event) => set("proxyBarrier", event.target.value)} className="field min-h-24" /></Field>
         <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-semibold">Proxy signature format <span className="text-zinc-500">*</span></legend><div className="grid gap-3 sm:grid-cols-2"><label className={`cursor-pointer rounded-md border p-4 ${form.signatureMethod === "proxy digital e-signature" ? "border-zinc-900 bg-zinc-100" : "border-zinc-300"}`}><input data-testid="radio-proxy-digital-signature" type="radio" name="proxy-signature-method" value="proxy digital e-signature" checked={form.signatureMethod === "proxy digital e-signature"} onChange={() => set("signatureMethod", "proxy digital e-signature")} className="mr-2 accent-zinc-900" /><span className="text-sm font-semibold">Digital signatures</span></label><label className={`cursor-pointer rounded-md border p-4 ${form.signatureMethod === "proxy wet signature" ? "border-zinc-900 bg-zinc-100" : "border-zinc-300"}`}><input data-testid="radio-proxy-wet-signature" type="radio" name="proxy-signature-method" value="proxy wet signature" checked={form.signatureMethod === "proxy wet signature"} onChange={() => set("signatureMethod", "proxy wet signature")} className="mr-2 accent-zinc-900" /><span className="text-sm font-semibold">Wet-signature upload</span></label></div></fieldset>
       </div>}
     </div>}
     {step === 4 && <div><h2 className="text-lg font-bold">Review and submit</h2><p className="mt-1 text-sm text-zinc-600">Check the details below. Submitting routes this request to an approver.</p><div className="mt-6 divide-y divide-zinc-200 rounded-md border border-zinc-300">{[["Client", form.clientId], ["Program", form.program], ["CYF Program Office", form.office], ["Approval route", previewRoute], ["Request", `${money(Number(form.amount))} · ${form.merchant} · ${form.cardType}`], ["Delivery", `${form.delivery} · ${form.proxy ? `${form.proxyName} · ${form.proxyRole} · authorized proxy` : form.recipient}`], ...(form.proxy ? [["Signature method", form.signatureMethod]] : []), ["Justification", form.reason]].map(([label, value]) => <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr]"><span className="label">{label}</span><span data-testid={`review-${label.toLowerCase().replaceAll(" ", "-")}`} className="text-sm">{value || "Not provided"}</span></div>)}</div><div className="mt-5 flex gap-3 rounded-md bg-zinc-100 p-4 text-sm"><ShieldCheck size={18} />By submitting, you confirm this request is documented in the client record and follows county gift card policy.</div></div>}
    <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-zinc-200 pt-5 sm:flex-row"><Button variant="text" onClick={step === 1 ? cancel : () => setStep((old) => old - 1)} id="button-request-back">{step === 1 ? "Cancel" : <><ArrowLeft size={16} />Back</>}</Button>{step < 4 ? <Button onClick={next} id="button-request-continue">Continue <ArrowRight size={16} /></Button> : <Button onClick={submit} id="button-submit-request"><FileCheck2 size={16} />Submit request</Button>}</div>
  </div></div>;
}

function WetSignaturePreview({ request }: { request: Request }) {
  const file = request.wetSignatureFile;
  if (signatureMethodFor(request) !== "proxy wet signature" || !file) return null;
  const isDemoPreview = file.startsWith("gcr-") && file.endsWith(".svg");
  return <div data-testid={`wet-signature-preview-${request.id}`} className="rounded-md border border-zinc-300 bg-zinc-50 p-4">
    <div className="mb-3 flex items-start justify-between gap-3">
      <div><p className="label">Uploaded wet signature</p><p className="mt-1 text-sm font-semibold">Photo captured and attached</p></div>
      <span className="rounded-full bg-zinc-200 px-2.5 py-1 text-[11px] font-bold text-zinc-700">Photo uploaded</span>
    </div>
    {isDemoPreview && <div className="overflow-hidden rounded-md border border-zinc-300 bg-white p-2"><img src={`${import.meta.env.BASE_URL}demo-wet-signatures/${file}`} alt={`Uploaded wet signature for ${request.id}`} className="h-40 w-full object-contain" /></div>}
    <div className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-600"><span className="font-mono break-all">{file}</span><span className="shrink-0">Attachment</span></div>
  </div>;
}

function Detail({ request, close, update, role }: { request: Request; close: () => void; update: (id: string, status: Status) => void; role: "Provider" | "Admin" }) {
  const rows: [string, string][] = [["Program", request.program], ["CYF Program Office", request.office], ["Amount", money(request.amount)], ["Gift card merchant", request.merchant], ["Gift card type", request.cardType], ["Delivery", `${request.delivery} · ${request.recipient}`], ...(request.proxy ? [["Proxy role", request.proxyRole || "Caseworker"], ["Proxy eligibility", request.proxyBarrier || "Client cannot reliably receive digital communications"], ["Signature method", signatureMethodFor(request)]] as [string, string][] : []), ...(request.emergencyException ? [["Emergency exception", request.exceptionReason || "Supervisor review required"]] as [string, string][] : []), ...(role === "Admin" ? [["Approval route", routeFor(request)], ...(signatureMethodFor(request) === "proxy wet signature" ? [["Wet signature attachment", request.wetSignatureFile || "Pending from proxy"]] as [string, string][] : []), ["External reference", request.externalReference || request.clientId], ["Tango order ID", request.orderId || "Created after acknowledgment"], ["Fulfillment", request.fulfillmentStatus || "Not submitted"], ["Redemption", request.redemptionStatus || "Not reported"]] as [string, string][] : [])];
  return <div className="fixed inset-0 z-30 flex items-end justify-center bg-zinc-950/30 sm:items-center sm:p-6"><div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-xl border bg-white shadow-xl sm:rounded-lg"><div className="flex items-start justify-between border-b px-5 py-5"><div><p className="label">{role === "Admin" ? "Administrative request detail" : "Your request"}</p><h2 data-testid={`detail-heading-${request.id}`} className="mt-1 text-xl font-bold">{request.id}</h2></div><button data-testid="button-close-detail" onClick={close} className="rounded-md p-2 text-zinc-500"><X size={20} /></button></div><div className="space-y-6 px-5 py-6"><div className="flex items-center justify-between gap-3"><div><p className="font-semibold">{request.clientName}</p><p className="text-sm text-zinc-500">{request.clientId} · submitted {request.submitted}</p></div><Chip status={request.status} /></div><div className="grid gap-5 sm:grid-cols-2">{rows.map(([label, value]) => <div key={label}><p className="label">{label}</p><p data-testid={`detail-${label.toLowerCase().replaceAll(" ", "-")}`} className="value">{value}</p></div>)}</div><div className="rounded-md border bg-zinc-50 p-4"><p className="label">Justification</p><p className="mt-2 text-sm leading-6">{request.reason}</p></div>{role === "Admin" && <WetSignaturePreview request={request} />}{request.denialReason && <div className="rounded-md bg-zinc-100 p-4 text-sm"><strong>Denial note:</strong> {request.denialReason}</div>}<div className="border-t pt-5">{role === "Admin" && request.status === "Needs review" && <Button onClick={() => update(request.id, "Pending acknowledgment")} id={`button-approve-${request.id}`}>Mark approved <Check size={16} /></Button>}{role === "Admin" && request.status === "Pending acknowledgment" && <div className="flex gap-2 rounded-md bg-zinc-100 p-3 text-sm"><Mail size={16} />{isProxyDigital(request) ? "Proxy e-signature email sent; waiting for the proxy to sign." : request.proxy ? "Waiting for proxy wet-signature upload." : "Waiting for client e-signature from the email link."}</div>}{role === "Admin" && request.status === "Ready to fulfill" && <Button onClick={() => update(request.id, "Fulfilled")} id={`button-fulfill-${request.id}`}>Mark fulfilled <CheckCircle2 size={16} /></Button>}{role === "Provider" && request.status === "Denied" && <Button variant="secondary" onClick={() => update(request.id, "Needs review")} id={`button-resubmit-${request.id}`}>Resubmit for review <ArrowRight size={16} /></Button>}{request.status === "Fulfilled" && <span data-testid={`status-fulfilled-${request.id}`} className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 size={17} /> {role === "Admin" ? "Fulfillment recorded in Tango" : "Gift card delivery completed"}</span>}{role === "Provider" && request.status !== "Denied" && request.status !== "Fulfilled" && <p className="text-sm text-zinc-600">No action is needed from you right now. Status updates will appear here.</p>}</div></div></div></div>;
}

function Requests({ requests, newRequest, update, onAccess, role }: { requests: Request[]; newRequest: () => void; update: (id: string, status: Status) => void; onAccess: (request: Request) => void; role: "Provider" | "Admin" }) {
  const [query, setQuery] = useState(""); const [filter, setFilter] = useState<Status | "All">("All"); const [show, setShow] = useState(false); const [detail, setDetail] = useState<Request | null>(null);
  const list = requests.filter((r) => `${r.id} ${r.clientName} ${r.program} ${r.office}`.toLowerCase().includes(query.toLowerCase()) && (filter === "All" || r.status === filter));
  return <div><Header eyebrow={role === "Admin" ? "Administration" : "Provider workspace"} title={role === "Admin" ? "All requests" : "My requests"} description={role === "Admin" ? "Review the complete request history and open a record when administrative action is required." : "Track requests you submitted and see where each one is in the review and delivery journey."} action={role === "Provider" ? <Button onClick={newRequest} id="button-new-request"><FilePlus2 size={17} />New request</Button> : undefined} /><div className="mb-4 flex gap-3"><div className="relative flex-1"><Search size={17} className="absolute left-3 top-3 text-zinc-500" /><input data-testid="input-request-search" value={query} onChange={(e) => setQuery(e.target.value)} className="field pl-9" placeholder="Search by request, client, program, or office" /></div><button data-testid="button-toggle-filters" onClick={() => setShow(!show)} className="inline-flex min-h-10 items-center gap-2 rounded-md border bg-white px-4 text-sm font-semibold"><Filter size={16} />Filter</button></div>{show && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border bg-zinc-50 px-4 py-3"><label className="text-sm font-semibold">Status</label><select data-testid="select-request-status-filter" value={filter} onChange={(e) => setFilter(e.target.value as Status | "All")} className="field max-w-xs"><option>All</option>{allStatuses.map((x) => <option key={x}>{x}</option>)}</select><button data-testid="button-clear-filters" onClick={() => setFilter("All")} className="text-sm underline">Clear filters</button></div>}<div className="overflow-hidden rounded-lg border bg-white shadow-sm"><div className="hidden grid-cols-[1.1fr_1.3fr_1fr_.7fr_1.2fr_auto] gap-4 border-b bg-zinc-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500 md:grid"><span>Request</span><span>Client / program</span><span>Submitted</span><span>Amount</span><span>Status</span><span /></div>{list.map((r) => <button data-testid={`row-request-${r.id}`} key={r.id} onClick={() => { setDetail(r); onAccess(r); }} className="grid w-full gap-2 border-b px-5 py-4 text-left last:border-0 hover:bg-zinc-50 md:grid-cols-[1.1fr_1.3fr_1fr_.7fr_1.2fr_auto] md:items-center"><div><p className="text-sm font-bold">{r.id}</p><p className="text-xs text-zinc-500">{r.office}</p></div><div><p className="text-sm">{r.clientName} · {r.clientId}</p><p className="text-xs text-zinc-500">{r.program}</p></div><span className="text-xs text-zinc-600">{r.submitted}</span><span className="font-semibold">{money(r.amount)}</span><Chip status={r.status} /><MoreHorizontal size={18} className="hidden md:block" /></button>)}{!list.length && <div data-testid="empty-request-results" className="p-12 text-center text-sm text-zinc-600">No requests match “{query}”.</div>}</div>{detail && <Detail role={role} request={detail} close={() => setDetail(null)} update={(id, status) => { update(id, status); setDetail((old) => old ? { ...old, status } : null); }} />}</div>;
}

function ApprovalNotification({ request }: { request: Request }) {
  const [sent, setSent] = useState(false);
  return <div className="my-5 rounded-md border border-zinc-300 bg-zinc-50 p-4"><p className="label">Approver notification</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">{sent ? "Notification sent" : "Notification pending"}</p><p data-testid={`status-approval-notification-${request.id}`} className="mt-1 text-xs text-zinc-600">{sent ? `Email and queue alert sent to ${routeFor(request)}.` : routeFor(request)}</p></div><button data-testid={`button-notify-approver-${request.id}`} onClick={() => setSent(true)} disabled={sent} className="rounded-md border bg-white px-3 py-2 text-xs font-bold disabled:text-zinc-500">{sent ? "Sent" : "Send notification"}</button></div></div>;
}

function Approvals({ requests, update }: { requests: Request[]; update: (id: string, status: Status, note?: string) => void }) {
  const pending = requests.filter((r) => r.status === "Needs review"); const [selectedId, setSelectedId] = useState(pending[0]?.id || ""); const [decision, setDecision] = useState<"approve" | "deny" | null>(null); const [note, setNote] = useState("");
  const selected = pending.find((r) => r.id === selectedId);
  useEffect(() => { if (!selected && pending[0]) setSelectedId(pending[0].id); }, [pending, selected]);
  const submit = () => { if (!selected || !decision || !note.trim()) return; update(selected.id, decision === "deny" ? "Denied" : "Pending acknowledgment", note); setDecision(null); setNote(""); };
  return <div><Header eyebrow="Supervisor queue" title="Approvals" description="Review the documented need before a gift card can be sent for client or proxy acknowledgment." action={<span data-testid="text-pending-count" className="rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white">{pending.length} pending</span>} />{!pending.length ? <div className="rounded-lg border bg-white p-10 text-center"><CheckCircle2 className="mx-auto" /><h2 className="mt-3 font-bold">Approval queue is clear</h2><p className="mt-1 text-sm text-zinc-600">New requests will appear here when they are submitted.</p></div> : <div className="grid gap-5 lg:grid-cols-[300px_1fr]"><div className="rounded-lg border bg-white">{pending.map((r) => <button data-testid={`button-select-approval-${r.id}`} key={r.id} onClick={() => { setSelectedId(r.id); setDecision(null); }} className={`w-full border-b px-4 py-4 text-left ${selectedId === r.id ? "border-l-4 border-l-zinc-950 bg-zinc-100" : "hover:bg-zinc-50"}`}><div className="flex justify-between"><b>{r.id}</b><b>{money(r.amount)}</b></div><p className="mt-1 text-sm">{r.clientName}</p><p className="mt-1 text-xs text-zinc-500">{r.program} · {r.submitted}</p></button>)}</div>{selected && <div className="rounded-lg border bg-white p-5 shadow-sm sm:p-7"><div className="flex justify-between border-b pb-5"><div><p className="label">Reviewing {selected.id}</p><h2 className="mt-1 text-xl font-bold">{selected.clientName} · {money(selected.amount)}</h2><p className="mt-1 text-sm text-zinc-600">{selected.program} · requested by {selected.requester}</p></div><Chip status={selected.status} /></div><div className="my-5 flex gap-3 rounded-md border bg-zinc-50 p-4"><ShieldCheck size={18} /><div><b>Approval route</b><p data-testid="text-approval-route" className="mt-1 text-sm">{routeFor(selected)}</p><p className="mt-1 text-xs text-zinc-500">{selected.program === "Placement / TAY" ? "Placement / TAY routes to Brooke, then Britt, then pickup coordination." : selected.amount >= 200 ? `Amount threshold: $200.00 or greater routes to the ${officeHierarchyFor(selected.office).code} ROD or Clinical Manager via org hierarchy.` : `Amount threshold: under $200.00 routes to the ${officeHierarchyFor(selected.office).code} Supervisor or In-Home Navigator.`}</p></div></div><ApprovalNotification request={selected} /><div className="grid gap-5 sm:grid-cols-2"><div><p className="label">Client ID</p><p className="value">{selected.clientId}</p></div><div><p className="label">CYF Program Office</p><p className="value">{selected.office}</p></div><div><p className="label">Merchant</p><p className="value">{selected.merchant}</p></div><div><p className="label">Delivery path</p><p className="value">{selected.proxy ? "Authorized proxy" : "Direct to client"}</p></div><div><p className="label">Recipient</p><p className="value">{selected.recipient}</p></div><div className="sm:col-span-2"><p className="label">Staff justification</p><p className="mt-2 rounded-md bg-zinc-50 p-4 text-sm leading-6">{selected.reason}</p></div></div>{decision ? <div className="mt-5 border-t pt-5"><p className="text-sm font-bold">{decision === "approve" ? "Approval note" : "Reason for denial"} <span className="font-normal text-zinc-500">(required)</span></p><textarea data-testid="input-approval-justification" value={note} onChange={(e) => setNote(e.target.value)} className="field mt-2 min-h-24" /><div className="mt-3 flex gap-2"><Button variant="secondary" onClick={() => { setDecision(null); setNote(""); }} id="button-cancel-decision">Cancel</Button><Button onClick={submit} disabled={!note.trim()} id="button-submit-decision">{decision === "approve" ? "Approve request" : "Deny request"}</Button></div></div> : <div className="mt-5 flex gap-3 border-t pt-5"><Button onClick={() => setDecision("approve")} id={`button-start-approve-${selected.id}`}><Check size={16} />Approve</Button><Button variant="danger" onClick={() => setDecision("deny")} id={`button-start-deny-${selected.id}`}><X size={16} />Deny</Button></div>}</div>}</div>}</div>;
}

function Acknowledgments({ requests, update }: { requests: Request[]; update: (id: string, status: Status, note?: string, context?: AuditContext) => void }) {
  const awaiting = requests.filter((r) => r.status === "Pending acknowledgment"); const [selectedId, setSelectedId] = useState(awaiting[0]?.id || ""); const selected = awaiting.find((r) => r.id === selectedId);
  useEffect(() => { if (!selected && awaiting[0]) setSelectedId(awaiting[0].id); }, [awaiting, selected]);
  return <div><Header eyebrow="Client handoff" title="Acknowledgments" description="A gift card cannot be fulfilled until the client or their authorized proxy confirms the handoff path." action={<span className="flex items-center gap-2 text-sm text-zinc-600"><Clock3 size={16} />{awaiting.length} awaiting response</span>} />{!awaiting.length ? <div className="rounded-lg border bg-white p-10 text-center"><BadgeCheck className="mx-auto" /><h2 className="mt-3 font-bold">No acknowledgments pending</h2><p className="mt-1 text-sm text-zinc-600">Approved requests will appear here before fulfillment.</p></div> : <div className="grid gap-5 lg:grid-cols-[300px_1fr]"><div className="rounded-lg border bg-white">{awaiting.map((r) => <button data-testid={`button-select-ack-${r.id}`} key={r.id} onClick={() => setSelectedId(r.id)} className={`w-full border-b px-4 py-4 text-left ${selectedId === r.id ? "border-l-4 border-l-zinc-950 bg-zinc-100" : ""}`}><div className="flex justify-between"><b>{r.id}</b><b>{money(r.amount)}</b></div><p className="mt-1 text-sm">{r.clientName}</p><p className="mt-1 text-xs text-zinc-500">{r.proxy ? (isProxyDigital(r) ? "Proxy pathway · digital signature by email" : "Proxy pathway · wet signature upload") : "Direct email · automatic e-signature"}</p></button>)}</div>{selected && <div className="rounded-lg border bg-white p-5 shadow-sm sm:p-7"><div className="flex gap-4 border-b pb-5"><HandCoins /><div><p className="label">Handoff status · {selected.id}</p><h2 className="mt-1 text-xl font-bold">{selected.proxy ? "Authorized proxy acknowledgment" : "Client acknowledgment"}</h2><p className="mt-1 text-sm text-zinc-600">Staff do not collect or select a signature method here.</p></div></div><div className="my-6 rounded-md border bg-zinc-50 p-5"><p className="label">Recipient</p><p data-testid="ack-recipient" className="mt-1 font-semibold">{selected.recipient}</p>{selected.proxy && <p data-testid="ack-proxy-role" className="mt-1 text-sm text-zinc-600">{selected.proxyRole || "Caseworker"} · authorized proxy</p>}<div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-3"><div><p className="label">Amount</p><p className="value">{money(selected.amount)}</p></div><div><p className="label">Category</p><p className="value">{selected.merchant}</p></div><div><p className="label">Program</p><p className="value">{selected.program}</p></div></div></div>{isProxyDigital(selected) ? <div data-testid="status-proxy-digital-pending" className="border-l-4 border-zinc-700 bg-zinc-100 p-4 text-sm leading-6"><b>Proxy e-signature email sent</b><p className="mt-1">The card email is addressed to the authorized proxy as PROXY. The {selected.proxyRole || "Caseworker"} receives the secure signing link and delivers the card to the client.</p><Button className="mt-4" onClick={() => update(selected.id, "Ready to fulfill", "Proxy digital e-signature received")} id={`button-simulate-proxy-esign-${selected.id}`}>Simulate proxy e-signature received <Check size={15} /></Button></div> : selected.proxy ? <div data-testid="status-proxy-handoff" className="border-l-4 border-zinc-700 bg-zinc-100 p-4 text-sm leading-6"><b>Proxy return pending</b><p className="mt-1">The client does not have reliable email access. The proxy collects the client's wet signature and uploads the signed form from the proxy view.</p><p className="mt-2 text-xs font-semibold">No e-signature email is sent for this wet-signature request.</p></div> : <div data-testid="status-esignature-pending" className="border-l-4 border-zinc-700 bg-zinc-100 p-4 text-sm leading-6"><b>Client e-signature email sent</b><p className="mt-1">The client receives a secure acknowledgment link. When the electronic signature is received, the system attaches it to this request automatically.</p><p className="mt-2 text-xs font-semibold">No staff or proxy action is needed on this page.</p><Button className="mt-4" onClick={() => update(selected.id, "Ready to fulfill", "Client e-signature received automatically")} id={`button-simulate-esign-${selected.id}`}>Simulate e-signature received <Check size={15} /></Button></div>}{selected.proxy && !isProxyDigital(selected) && <p className="mt-4 text-xs font-semibold text-zinc-500">Guidance: proxy wet signatures are uploaded from the proxy view in the top bar.</p>}<div className="mt-6 flex items-center gap-2 text-sm font-semibold"><Clock3 size={17} />Fulfillment unlocks automatically when acknowledgment arrives.</div></div>}</div>}</div>;
}

function Fulfillment({ requests, setRequests, setAudit, notify }: { requests: Request[]; setRequests: React.Dispatch<React.SetStateAction<Request[]>>; setAudit: React.Dispatch<React.SetStateAction<Audit[]>>; notify: (message: string) => void }) {
  return <div><Header eyebrow="Operations" title="Fulfillment" description="Send acknowledged gift-card requests to Tango and track the returned result." /><TangoFulfillment requests={requests} setRequests={setRequests} setAudit={setAudit} notify={notify} /></div>;
}

function Reports({ requests, audit, setRequests, setAudit, notify }: { requests: Request[]; audit: Audit[]; setRequests: React.Dispatch<React.SetStateAction<Request[]>>; setAudit: React.Dispatch<React.SetStateAction<Audit[]>>; notify: (message: string) => void }) {
  const [statusFilter, setStatusFilter] = useState<Status | "All">("All");
  const [clientFilter, setClientFilter] = useState("");
  const visible = requests.filter((request) => (statusFilter === "All" || request.status === statusFilter) && `${request.clientId} ${request.clientName}`.toLowerCase().includes(clientFilter.toLowerCase()));
  const total = visible.reduce((sum, r) => sum + r.amount, 0);
  const group = (key: "program" | "office" | "merchant") => Object.entries(visible.reduce<Record<string, number>>((out, r) => { out[r[key]] = (out[r[key]] || 0) + r.amount; return out; }, {}));
  const programs = group("program"); const offices = group("office"); const merchants = group("merchant");
  void setRequests; void setAudit; void notify;
  const ExternalLifecycle = () => null;
  const exportCsv = () => { const rows = [["Request ID", "Client ID", "Client", "Program", "Office", "Merchant", "Amount", "Status", "Delivery", "Signature method", "Tango order ID", "External reference", "Fulfillment", "Redemption"], ...visible.map((r) => [r.id, r.clientId, r.clientName, r.program, r.office, r.merchant, money(r.amount), r.status, r.delivery, signatureMethodFor(r), r.orderId || "", r.externalReference || "", r.fulfillmentStatus || "", r.redemptionStatus || ""])]; const csv = rows.map((row) => row.map((x) => `"${String(x).replaceAll('"', '""')}"`).join(",")).join("\n"); const filename = "dhs-gift-card-spend.csv"; const host = (window as unknown as { claude?: { use: (name: string) => Promise<{ save: (f: { filename: string; data: string }) => Promise<unknown> } | null> } }).claude; if (host) { void host.use("downloads").then((d) => d?.save({ filename, data: csv })).catch(() => { /* viewer declined */ }); return; } const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); const link = document.createElement("a"); link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url); };
  const Bars = ({ title, data }: { title: string; data: [string, number][] }) => <div className="rounded-lg border bg-white p-5 shadow-sm"><div className="mb-5 flex justify-between"><div><h2 className="font-bold">{title}</h2><p className="mt-1 text-xs text-zinc-500">Requested amount · current period</p></div><LayoutDashboard size={19} /></div>{data.map(([name, value]) => <div key={name} className="mb-5 last:mb-0"><div className="mb-2 flex justify-between text-sm"><span>{name}</span><b>{money(value)}</b></div><div className="h-2 rounded-full bg-zinc-200"><div className="h-full rounded-full bg-zinc-800" style={{ width: `${Math.max(8, value / Math.max(...data.map(([, n]) => n), 1) * 100)}%` }} /></div></div>)}</div>;
   return <div><Header eyebrow="Oversight" title="Reports & audit" description="A compact view of spend, workflow health, and the activity record for this prototype workspace." action={<Button variant="secondary" onClick={exportCsv} id="button-export-csv"><Download size={16} />Export CSV</Button>} /><ExternalLifecycle /><div className="mb-6 grid gap-4 rounded-md border bg-white p-4 sm:grid-cols-2"><Field label="Filter by client"><input data-testid="input-report-client-filter" value={clientFilter} onChange={(event) => setClientFilter(event.target.value)} className="field" placeholder="Client ID or name" /></Field><Field label="Policy / status filter"><select data-testid="select-report-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as Status | "All")} className="field"><option>All</option>{allStatuses.map((status) => <option key={status}>{status}</option>)}</select></Field><p data-testid="text-report-filter-count" className="text-xs text-zinc-600 sm:col-span-2">{visible.length} requests included. Filters apply to metrics, merchant distribution, and CSV export.</p></div><div className="mb-6 grid gap-3 sm:grid-cols-3"><div className="metric"><p className="label">Total requested</p><p data-testid="metric-total-requested" className="metric-value">{money(total)}</p><p className="metric-note">Across {visible.length} filtered requests</p></div><div className="metric"><p className="label">Ready to fulfill</p><p data-testid="metric-ready-count" className="metric-value">{visible.filter((r) => r.status === "Ready to fulfill").length}</p><p className="metric-note">Acknowledgment complete</p></div><div className="metric"><p className="label">Average request</p><p data-testid="metric-average-request" className="metric-value">{money(total / Math.max(1, visible.length))}</p><p className="metric-note">Current filtered view</p></div></div><div className="grid gap-5 lg:grid-cols-2"><Bars title="Spend by program" data={programs} /><Bars title="Spend by office" data={offices} /><div className="rounded-lg border bg-white p-5 shadow-sm"><div className="mb-5 flex justify-between"><div><h2 className="font-bold">Spend by merchant</h2><p className="mt-1 text-xs text-zinc-500">Category controls and card configuration</p></div><Store size={19} /></div>{merchants.map(([name, amount]) => <div key={name} className="flex justify-between border-b py-3 text-sm last:border-0"><span>{name}</span><b>{money(amount)}</b></div>)}{!merchants.length && <p className="text-sm text-zinc-500">No merchant activity matches these filters.</p>}</div><div className="rounded-lg border bg-white shadow-sm lg:col-span-2"><div className="flex justify-between border-b px-5 py-4"><div><h2 className="font-bold">Recent audit activity</h2><p className="mt-1 text-xs text-zinc-500">Every status change and client-record access is attributable and timestamped.</p></div><span data-testid="text-audit-count" className="text-xs text-zinc-500">{audit.length} events</span></div><div className="hidden grid-cols-[1.1fr_1.2fr_1.2fr_1fr_1.3fr_1fr] gap-4 border-b bg-zinc-50 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-500 md:grid"><span>Initiated by</span><span>Acknowledged by</span><span>Time</span><span>Method</span><span>Request ID</span><span>Tango external reference</span></div>{audit.map((event, index) => <div data-testid={`row-audit-${event.id}-${index}`} key={`${event.time}-${event.id}-${index}`} className="grid gap-3 border-b px-5 py-4 last:border-0 md:grid-cols-[1.1fr_1.2fr_1.2fr_1fr_1.3fr_1fr] md:items-start md:gap-4"><div data-testid={`audit-initiated-by-${event.requestId}-${index}`}><span className="label md:hidden">Initiated by</span><p className="text-sm font-semibold">{event.initiatedBy}</p></div><div data-testid={`audit-acknowledged-by-${event.requestId}-${index}`}><span className="label md:hidden">Acknowledged by</span><p className="text-sm">{event.acknowledgedBy || "Not applicable"}</p></div><div data-testid={`audit-time-${event.requestId}-${index}`}><span className="label md:hidden">Time</span><p className="text-sm text-zinc-600">{event.time}</p></div><div data-testid={`audit-method-${event.requestId}-${index}`}><span className="label md:hidden">Method</span><p className="text-sm font-semibold">{event.method}</p></div><div data-testid={`audit-request-id-${event.requestId}-${index}`}><span className="label md:hidden">Request ID</span><p className="text-sm font-mono">{event.requestId}</p></div><div data-testid={`audit-external-reference-${event.requestId}-${index}`}><span className="label md:hidden">Tango external reference</span><p className="break-words text-sm font-mono">{event.externalReferenceId}</p></div></div>)}</div></div></div>;
}

type ProxySubmission = { method: SignatureMethod; clientName: string; proxyName: string; attestation: string; digitalSignatureName?: string; wetSignatureFile?: string };

function Proxy({ request, role, changeRole, submitted, submit, onBack }: { request: Request; role: Role; changeRole: (next: Role) => void; submitted: boolean; submit: (submission: ProxySubmission) => void; onBack: () => void }) {
  const [checked, setChecked] = useState(false); const [client, setClient] = useState(""); const [proxy, setProxy] = useState(request.proxyName || ""); const [file, setFile] = useState(""); const [signatureName, setSignatureName] = useState(""); const [error, setError] = useState("");
  const digital = isProxyDigital(request);
  const signatureMethod = signatureMethodFor(request);
  const send = () => {
    if (!checked || !client.trim() || !proxy.trim() || (digital ? !signatureName.trim() : !file)) {
      return setError(digital ? "Check the confirmation box, enter both names, and type your digital signature name." : "Check the confirmation box, enter both attestation names, and upload a wet-signature photo or PDF.");
    }
    submit({ method: signatureMethod, clientName: client.trim(), proxyName: proxy.trim(), attestation: "I received the gift card on behalf of the client and will deliver it to the client.", ...(digital ? { digitalSignatureName: signatureName.trim() } : { wetSignatureFile: file }) });
  };
  if (submitted) {
    const recordedDigital = signatureMethod === "proxy digital e-signature";
    return <div className="min-h-[100dvh] bg-[#f5f5f3] px-4 py-16"><div className="mx-auto max-w-2xl"><div className="mb-7 flex items-center gap-3"><button onClick={onBack} aria-label="Back to dashboard" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100 transition-colors"><ArrowLeft size={18} /></button><div className="flex h-10 w-10 items-center justify-center border bg-white text-xs font-black">DHS</div><div><b>Gift Card delivery</b><p className="text-[11px] text-zinc-500">Authorized proxy confirmation</p></div><div className="ml-auto"><RoleSwitcher role={role} change={changeRole} /></div></div><div className="rounded-lg border bg-white p-7 shadow-sm sm:p-10"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white"><Check size={28} /></div><p className="mt-7 label">Confirmation sent to DHS</p><h1 data-testid="proxy-submitted-heading" className="mt-2 text-2xl font-bold sm:text-3xl">Thank you. Your acknowledgment was submitted.</h1><p className="mt-3 text-sm leading-6 text-zinc-600">DHS recorded {recordedDigital ? "the proxy digital e-signature." : "the proxy wet-signature file."} The request can now continue to fulfillment.</p><div className="mt-7 rounded-md border divide-y">{[["Request", request.id], ["For", request.clientName], ["Amount", money(request.amount)], ["Proxy role", request.proxyRole || "Caseworker"], ["Client attestation", client], ["Proxy name", proxy], [recordedDigital ? "Digital e-signature" : "Wet-signature file", recordedDigital ? signatureName : file], ["Status", "Ready for fulfillment"]].map(([label, value]) => <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr]"><span className="label">{label}</span><span data-testid={`proxy-confirmation-${label.toLowerCase().replaceAll(" ", "-")}`} className="text-sm font-semibold">{value}</span></div>)}</div><div className="mt-6 flex gap-3 rounded-md bg-zinc-100 p-4 text-sm"><LockKeyhole size={18} />This confirmation is linked to the request record and visible to the assigned DHS worker.</div></div></div></div>;
  }
  return <div className="min-h-[100dvh] overflow-x-hidden bg-[#f5f5f3]"><header className="border-b border-zinc-800 bg-zinc-950 text-white"><div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:flex-nowrap"><div className="flex min-w-0 items-center gap-3"><button onClick={onBack} aria-label="Back to dashboard" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"><ArrowLeft size={18} /></button><div className="flex h-9 w-9 shrink-0 items-center justify-center border border-zinc-500 text-xs font-black">DHS</div><div className="min-w-0"><b className="block truncate text-sm">Gift Card delivery</b><p className="truncate text-[11px] text-zinc-400">Authorized proxy confirmation</p></div></div><RoleSwitcher role={role} change={changeRole} /><span className="hidden items-center gap-2 text-xs sm:flex"><LockKeyhole size={15} />Secure confirmation</span></div></header><main className="mx-auto max-w-5xl px-4 py-8 sm:py-12"><p className="label">{digital ? "Secure proxy e-signature" : "Proxy handoff"}</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">{digital ? "Review and sign the proxy delivery email" : "Review and return the signed handoff"}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">{digital ? `This secure email was sent to the authorized ${request.proxyRole || "Caseworker"} as PROXY. Confirm that you received the card details and will deliver the card to the client.` : "You are receiving this card on behalf of the client because they cannot reliably receive email. Collect the client's wet signature at handoff, then upload the signed form to DHS."}</p><div className="my-8 grid grid-cols-3 gap-2 sm:gap-5">{["Review card", digital ? "Sign by email" : "Confirm receipt", "Sent to DHS"].map((label, index) => <div key={label} className={`border-t-2 pt-3 ${index < 2 ? "border-zinc-900" : "border-zinc-300"}`}><span className="flex items-center gap-2 text-xs font-semibold"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${index < 2 ? "bg-zinc-900 text-white" : "border"}`}>{index + 1}</span><span className="break-words">{label}</span></span></div>)}</div>{error && <div data-testid="status-proxy-error" className="mb-5 flex gap-2 rounded-md border bg-zinc-100 p-3 text-sm"><CircleHelp size={18} />{error}</div>}<div className="grid gap-5 lg:grid-cols-2"><section className="rounded-lg border bg-white shadow-sm"><div className="border-b px-5 py-5"><p className="label">Gift card details</p><h2 className="mt-2 text-xl font-bold">{request.merchant} gift card</h2><p className="mt-1 text-sm text-zinc-600">Request {request.id} · {request.program}</p></div><div className="p-5"><div className="rounded-md border bg-zinc-50 p-5"><p className="label">Card amount</p><p data-testid="proxy-card-amount" className="mt-2 text-4xl font-bold">{money(request.amount)}</p><p className="mt-2 text-sm text-zinc-600">Use for documented {request.merchant.toLowerCase()} needs.</p></div><div className="mt-6 grid gap-5 sm:grid-cols-2"><div><p className="label">Client</p><p className="value">{request.clientName}</p></div><div><p className="label">Client ID</p><p className="value">{request.clientId}</p></div><div><p className="label">Authorized proxy</p><p className="value">{request.proxyName || request.recipient}</p></div><div><p className="label">Proxy role</p><p data-testid="proxy-recipient-role" className="value">{request.proxyRole || "Caseworker"}</p></div></div><div className="mt-6 border-l-4 border-zinc-700 bg-zinc-100 p-4 text-sm leading-6">The card email is addressed to you as PROXY. Deliver the card to the client and keep card details private.</div></div></section><section className="rounded-lg border bg-white p-5 shadow-sm">{digital ? <><div className="flex gap-3 border-b pb-5"><Mail /><div><h2 className="font-bold">Secure email signing</h2><p className="mt-1 break-all text-sm leading-6 text-zinc-600">Recipient: {request.recipient} · {request.proxyRole || "Caseworker"}</p></div></div><div className="mt-5 rounded-md border bg-zinc-50 p-4 text-sm leading-6"><b>Proxy attestation</b><p className="mt-1">I received the gift card on behalf of the client and will deliver it to the client.</p></div></> : <div className="flex gap-3"><HandCoins /><div><h2 className="font-bold">Upload the wet signature</h2><p className="mt-1 text-sm leading-6 text-zinc-600">DHS will attach this photo or PDF after you submit the handoff.</p></div></div>}<label className="mt-7 flex gap-3 rounded-md border p-4 text-sm"><input data-testid="input-proxy-confirmed" type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-zinc-900" />I confirm that I received these gift card details on behalf of the client and will deliver the card to the client.</label><Field label={digital ? "Client typed signature" : "Client name on signed form"} required><input data-testid="input-proxy-client-name" value={client} onChange={(e) => setClient(e.target.value)} className="field" /></Field><div className="mt-5"><Field label={digital ? "Proxy co-signature" : "Proxy full name"} required><input data-testid={digital ? "input-proxy-digital-signature" : "input-proxy-full-name"} value={digital ? signatureName : proxy} onChange={(e) => digital ? setSignatureName(e.target.value) : setProxy(e.target.value)} className="field" placeholder={digital ? "Type the proxy's full name" : undefined} /></Field></div>{digital ? <p className="mt-2 text-xs leading-5 text-zinc-500">Submitting records two attestations: the client's typed signature and the authorized proxy's co-signature.</p> : <label className="mt-5 block"><span className="mb-1.5 block text-sm font-semibold">Wet-signature photo or PDF *</span><span className="mb-2 block text-xs text-zinc-500">Upload a clear photo or PDF containing both the client's and proxy's signatures.</span><input data-testid="input-wet-signature-file" type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0]?.name || "")} className="block w-full rounded-md border px-3 py-2 text-sm file:mr-3 file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5" /></label>}{file && !digital && <div data-testid="status-wet-signature-attached" className="mt-3 flex gap-2 rounded-md bg-zinc-100 p-3 text-xs font-semibold"><Upload size={15} />Attached: {file}</div>}<Button className="mt-7 w-full" onClick={send} id="button-submit-proxy-acknowledgment"><Send size={16} />Submit acknowledgment</Button></section></div></main></div>;
}

function ProxyDashboard({ request, role, changeRole, submitted, onOpenForm }: { request: Request; role: Role; changeRole: (next: Role) => void; submitted: boolean; onOpenForm: () => void }) {
  const isReady = request.status === "Pending acknowledgment";
  const digital = isProxyDigital(request);
  return (
    <div className="min-h-[100dvh] bg-[#f5f5f3]">
      <header className="border-b border-zinc-800 bg-zinc-950 text-white">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center border border-zinc-500 text-xs font-black">DHS</div>
            <div>
              <b className="block text-sm">Proxy Dashboard</b>
              <p className="text-[11px] text-zinc-400">Assigned handoff view</p>
            </div>
          </div>
          <RoleSwitcher role={role} change={changeRole} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
        <div className="mb-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Assigned Request</p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">Handoff for {request.clientName}</h1>
          <div className="mt-4 flex flex-wrap gap-2 items-center">
            <Chip status={request.status} />
            {submitted && <span data-testid="status-proxy-completed" className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold"><CheckCircle2 size={13} className="text-zinc-700"/> Acknowledgment completed</span>}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <div className="rounded-lg border border-zinc-300 bg-white p-5 sm:p-6 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold"><FileCheck2 size={18} className="text-zinc-500" /> Handoff Details</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><span className="label block">Client</span><span data-testid="proxy-dash-client" className="value block font-semibold">{request.clientName}</span><span className="text-xs text-zinc-500">{request.clientId}</span></div>
                <div><span className="label block">Proxy Assignment</span><span data-testid="proxy-dash-assignment" className="value block font-semibold">{request.proxyName}</span><span className="text-xs text-zinc-500">{request.proxyRole}{request.proxyRelationship ? ` · ${request.proxyRelationship}` : ""}</span></div>
                <div><span className="label block">Amount & Merchant</span><span data-testid="proxy-dash-amount" className="value block font-semibold">{money(request.amount)}</span><span className="text-xs text-zinc-500">{request.merchant}</span></div>
                <div><span className="label block">Delivery</span><span data-testid="proxy-dash-delivery" className="value block font-semibold">{request.cardType} ({request.delivery})</span><span className="text-xs text-zinc-500">Sent to: {request.recipient}</span></div>
                <div className="sm:col-span-2"><span className="label block">Reason for request</span><span data-testid="proxy-dash-reason" className="value block mt-1 leading-6">{request.reason}</span></div>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-300 bg-white p-5 sm:p-6 shadow-sm">
               <h2 className="mb-4 flex items-center gap-2 text-sm font-bold"><ShieldCheck size={18} className="text-zinc-500" /> Delivery Instructions</h2>
               <p className="text-sm leading-6 text-zinc-700">As the authorized proxy for this request, you are responsible for receiving this gift card and delivering it directly to the client. {digital ? "You must capture the client's typed signature and provide your co-signature." : "You must capture a wet signature from both yourself and the client on the provided form, and upload a clear photo or PDF of the completed form."}</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-5 shadow-sm">
              <h2 className="mb-4 text-sm font-bold">Action Required</h2>
              {submitted ? (
                <div>
                  <p className="mb-4 text-sm leading-6 text-zinc-600">The handoff acknowledgment has been successfully recorded. No further action is required.</p>
                  <Button className="w-full" onClick={onOpenForm} id="button-view-acknowledgment">View acknowledgment</Button>
                </div>
              ) : isReady ? (
                <div>
                  <p className="mb-4 text-sm leading-6 text-zinc-600">This gift card is pending your acknowledgment. Please review the details and complete the handoff form.</p>
                  <Button className="w-full" onClick={onOpenForm} id="button-open-acknowledgment">Acknowledge handoff</Button>
                </div>
              ) : (
                <div>
                  <p className="mb-4 text-sm leading-6 text-zinc-600">This request is currently in <b className="text-zinc-900">{request.status.toLowerCase()}</b> status. You cannot complete the handoff acknowledgment until the request is approved and ready.</p>
                  <Button className="w-full" disabled id="button-open-acknowledgment-disabled">Acknowledge handoff</Button>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-zinc-300 bg-white p-5 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold"><Clock3 size={18} className="text-zinc-500" /> Request Timeline</h2>
              <div className="space-y-4 relative before:absolute before:inset-y-1.5 before:left-[5px] before:w-[2px] before:bg-zinc-200">
                <div className="relative pl-5">
                  <span className="absolute left-[1px] top-1.5 h-2.5 w-2.5 rounded-full bg-zinc-400"></span>
                  <p className="text-xs font-semibold">Initiated</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{request.submitted}</p>
                </div>
                {(isReady || submitted) && (
                  <div className="relative pl-5">
                    <span className="absolute left-[1px] top-1.5 h-2.5 w-2.5 rounded-full bg-zinc-400"></span>
                    <p className="text-xs font-semibold">Approved</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Awaiting proxy handoff</p>
                  </div>
                )}
                {submitted && (
                  <div className="relative pl-5">
                    <span className="absolute left-[-1px] top-1.5 h-3.5 w-3.5 rounded-full bg-zinc-900 border-2 border-white"></span>
                    <p className="text-xs font-semibold">Acknowledged</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">By {request.digitalSignatureName || request.proxyName}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function ProxyDashboardContainer({ request, role, changeRole, requests, setRequests, setAudit, notify, proxyRequestId }: { request: Request; role: Role; changeRole: (next: Role) => void; requests: Request[]; setRequests: React.Dispatch<React.SetStateAction<Request[]>>; setAudit: React.Dispatch<React.SetStateAction<Audit[]>>; notify: (msg: string) => void; proxyRequestId: string }) {
  const proxyDigital = isProxyDigital(request);
  const submitted = (request.status === "Ready to fulfill" || request.status === "Fulfilled") && (proxyDigital ? !!request.digitalSignatureName : !!request.wetSignatureFile);
  const [view, setView] = useState<"dashboard" | "form">("dashboard");

  const submit = (submission: ProxySubmission) => {
    const currentRequest = requests.find((r) => r.id === proxyRequestId);
    if (role !== "Proxy" || !currentRequest?.proxy || currentRequest.status !== "Pending acknowledgment") {
      notify("This proxy handoff is not available.");
      return;
    }
    const acknowledgedBy = submission.method === "proxy digital e-signature" ? submission.digitalSignatureName || submission.proxyName : submission.proxyName;
    const updatedRequest = { ...currentRequest, status: "Ready to fulfill" as Status, signatureStatus: "received" as const, signatureMethod: submission.method, digitalSignatureName: submission.digitalSignatureName, signatureAttestation: submission.attestation, wetSignatureFile: submission.wetSignatureFile, fulfillmentStatus: "Ready for Tango" };
    setRequests((old) => old.map((r) => r.id === currentRequest.id ? updatedRequest : r));
    setAudit((old) => [createAudit(updatedRequest, acknowledgedBy, `${submission.method === "proxy digital e-signature" ? "Completed proxy digital e-signature" : "Uploaded wet-signature file"} and acknowledged ${currentRequest.id}`, submission.method === "proxy digital e-signature" ? "Proxy e-signature" : "Wet signature photo captured", acknowledgedBy), ...old]);
    notify("Proxy acknowledgment recorded.");
    // stays on form view which now displays the submission success screen
  };

  if (view === "form") {
    return <Proxy request={request} role={role} changeRole={changeRole} submitted={submitted} submit={submit} onBack={() => setView("dashboard")} />;
  }
  return <ProxyDashboard request={request} role={role} changeRole={changeRole} submitted={submitted} onOpenForm={() => setView("form")} />;
}
function ProxyLinkStatus({ role, changeRole, reason }: { role: Role; changeRole: (next: Role) => void; reason: "missing" | "not-ready" }) {
  return <div className="min-h-[100dvh] bg-[#f5f5f3]"><header className="border-b border-zinc-800 bg-zinc-950 text-white"><div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center border border-zinc-500 text-xs font-black">DHS</div><div><b className="block text-sm">Gift Card delivery</b><p className="text-[11px] text-zinc-400">Authorized proxy confirmation</p></div></div><RoleSwitcher role={role} change={changeRole} /></div></header><main className="mx-auto max-w-2xl px-4 py-16"><div data-testid="proxy-link-status" className="rounded-lg border bg-white p-8 shadow-sm"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100"><LockKeyhole size={22} /></div><p className="mt-6 label">Proxy link status</p><h1 className="mt-2 text-2xl font-bold">{reason === "not-ready" ? "This handoff is not ready yet" : "This handoff link is unavailable"}</h1><p className="mt-3 text-sm leading-6 text-zinc-600">{reason === "not-ready" ? "An administrator must approve the gift card request before a proxy can review or acknowledge the handoff. No action is needed from you yet." : "This link does not match an assigned proxy request. Ask the provider or administrator to send the correct handoff link."}</p></div></main></div>;
}

function AppShell() {
  const [mobile, setMobile] = useState(false);
  const [role, setRole] = useState<Role>(() => {
    const urlRole = new URLSearchParams(window.location.search).get("role");
    return (urlRole === "Provider" || urlRole === "Admin" || urlRole === "Proxy") ? urlRole as Role : "Provider";
  });
  const [section, setSection] = useState<Section>(() => {
    const requested = new URLSearchParams(window.location.search).get("section");
    return requested === "clients" || requested === "new" || requested === "requests" || requested === "approvals" || requested === "acknowledgments" || requested === "fulfillment" || requested === "reports" ? requested : role === "Provider" ? "clients" : "requests";
  });
  const [requests, setRequests] = useState<Request[]>(() => { try { return mergeSeedRequests(JSON.parse(localStorage.getItem("dhs-gift-card-requests") || "null")); } catch { return mergeSeedRequests(null); } });
  const [audit, setAudit] = useState<Audit[]>(() => { try { return mergeSeedAudit(JSON.parse(localStorage.getItem("dhs-gift-card-audit") || "null"), requests); } catch { return mergeSeedAudit(null, requests); } });
  const [toast, setToast] = useState("");
  const [proxyRequestId] = useState(() => new URLSearchParams(window.location.search).get("request") || "GCR-2417");
  const [requestDraft, setRequestDraft] = useState<{ client: ClientProfile; good: ConcreteGood } | null>(null);
  useEffect(() => { try { localStorage.setItem("dhs-gift-card-requests", JSON.stringify(requests)); } catch { /* storage unavailable */ } }, [requests]);
  useEffect(() => { try { localStorage.setItem("dhs-gift-card-audit", JSON.stringify(audit)); } catch { /* storage unavailable */ } }, [audit]);
  useEffect(() => {
    const allowed: Section[] = role === "Provider" ? ["clients", "new", "requests"] : role === "Admin" ? ["requests", "approvals", "acknowledgments", "fulfillment", "reports"] : [];
    if (allowed.length && !allowed.includes(section)) setSection(role === "Provider" ? "clients" : "approvals");
  }, [role, section]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2800); };
  const update = (id: string, status: Status, note?: string) => {
    const request = requests.find((candidate) => candidate.id === id);
    if (!request) return;
    const providerResubmission = role === "Provider" && request.requester === "Jordan Lee" && request.status === "Denied" && status === "Needs review";
    if (role !== "Admin" && !providerResubmission) return;
    const acknowledgment = status === "Ready to fulfill";
    const method = acknowledgment
      ? note?.toLowerCase().includes("proxy digital") ? "Proxy e-signature" : note?.toLowerCase().includes("wet") ? "Wet signature photo captured" : "Client e-signature"
      : status === "Pending acknowledgment" ? "Supervisor approval"
        : status === "Denied" ? "Supervisor denial"
          : status === "Needs review" ? "Request resubmitted"
            : status === "Fulfilled" ? "Tango fulfillment confirmed" : "Workflow activity";
    const acknowledgedBy = acknowledgment
      ? request.proxy ? request.digitalSignatureName || request.proxyName || "Authorized proxy" : request.clientName
      : null;
    const person = acknowledgment ? acknowledgedBy || "Avery Shah" : role === "Admin" ? "Avery Shah" : "Jordan Lee";
    const updatedRequest = { ...request, status, signatureStatus: status === "Ready to fulfill" || status === "Fulfilled" ? "received" as const : request.signatureStatus, orderId: status === "Fulfilled" ? request.orderId || `TNG-${Math.floor(88000 + Math.random() * 1000)}` : request.orderId, externalReference: status === "Fulfilled" ? request.externalReference || request.clientId : request.externalReference, fulfillmentStatus: status === "Fulfilled" ? "Delivered" : request.fulfillmentStatus, denialReason: status === "Denied" ? note : undefined };
    setRequests((old) => old.map((item) => item.id === id ? updatedRequest : item));
    setAudit((old) => [createAudit(updatedRequest, person, `${status} recorded for ${id}${note ? ` — ${note}` : ""}`, method, acknowledgedBy), ...old]);
    notify(`${id} updated to ${status.toLowerCase()}.`);
  };
  const add = (request: Request) => {
    if (role !== "Provider") return;
    setRequests((old) => [request, ...old]);
    setAudit((old) => [createAudit(request, "Jordan Lee", `Created ${request.id} and routed it for approval`, "Request initiated"), ...old]);
    setSection("requests");
    notify(`${request.id} submitted for approval.`);
  };
  const recordAccess = (request: Request) => {
    const providerOwnsRequest = role === "Provider" && request.requester === "Jordan Lee";
    if (role !== "Admin" && !providerOwnsRequest) return;
    const actor = role === "Admin" ? "Avery Shah" : "Jordan Lee";
    setAudit((old) => [createAudit(request, actor, `Viewed client data for ${request.id}`, "Client record access"), ...old]);
  };
  const proxyRequest = useMemo(() => requests.find((request) => request.id === proxyRequestId && request.proxy), [requests, proxyRequestId]);

  const changeRole = (next: Role) => {
    setRole(next);
    const params = new URLSearchParams(window.location.search);
    params.set("role", next);
    window.history.replaceState({}, "", `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`);
    if (next === "Provider") setSection("clients");
    if (next === "Admin") setSection("approvals");
  };

  if (role === "Proxy") {
    if (!proxyRequest) return <ProxyLinkStatus role={role} changeRole={changeRole} reason="missing" />;
    return <ProxyDashboardContainer request={proxyRequest} role={role} changeRole={changeRole} requests={requests} setRequests={setRequests} setAudit={setAudit} notify={notify} proxyRequestId={proxyRequestId} />;
  }

  const currentNav = role === "Provider" ? providerNav : adminNav;
  const providerRequests = requests.filter((request) => request.requester === "Jordan Lee");
  const startClientRequest = (client: ClientProfile, good: ConcreteGood) => { setRequestDraft({ client, good }); setSection("new"); };
  const content = section === "clients" || (section === "new" && !requestDraft) ? <Clients requests={providerRequests} startRequest={startClientRequest} /> :
    section === "new" && requestDraft ? <div><div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-zinc-300 bg-white px-4 py-3"><div><p className="label">Request for {requestDraft.client.clientName}</p><p className="mt-1 text-sm font-bold">{requestDraft.good}</p></div><button onClick={() => setSection("clients")} className="text-sm font-semibold underline">Choose another client or good</button></div><NewRequest add={add} cancel={() => setSection("clients")} historyRequests={providerRequests} client={requestDraft.client} good={requestDraft.good} /></div> :
    section === "requests" ? <Requests key={role} role={role} requests={role === "Provider" ? providerRequests : requests} newRequest={() => { setRequestDraft(null); setSection("clients"); }} update={update} onAccess={recordAccess} /> :
    section === "approvals" ? <Approvals requests={requests} update={update} /> :
    section === "acknowledgments" ? <Acknowledgments requests={requests} update={update} /> :
    section === "fulfillment" ? <Fulfillment requests={requests} setRequests={setRequests} setAudit={setAudit} notify={notify} /> :
    <Reports requests={requests} audit={audit} setRequests={setRequests} setAudit={setAudit} notify={notify} />;

  return <div className="min-h-[100dvh] overflow-x-hidden bg-[#f5f5f3] text-zinc-950"><header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950 text-white shadow-md"><div className="flex min-h-16 flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap sm:gap-3 sm:px-6"><div className="flex min-w-0 items-center gap-2 sm:gap-3"><button data-testid="button-toggle-mobile-nav" onClick={() => setMobile(!mobile)} className="shrink-0 rounded-md p-2 text-zinc-300 lg:hidden"><Menu size={20} /></button><div className="flex h-8 w-8 shrink-0 items-center justify-center border border-zinc-500 text-[10px] font-black sm:h-9 sm:w-9 sm:text-xs">DHS</div><div className="min-w-0"><b className="block truncate text-xs sm:text-sm">Gift Card Requests</b><p className="hidden text-[11px] text-zinc-400 sm:block">Human Services Operations</p></div></div><div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3"><button data-testid="button-accessibility" onClick={() => window.dispatchEvent(new Event("open-dhs-accessibility"))} className="shrink-0 text-[11px] font-semibold text-zinc-300 underline sm:text-xs">Accessibility</button><RoleSwitcher role={role} change={changeRole} /><div className="hidden text-right sm:block"><b className="text-xs">{role === "Provider" ? "Jordan Lee" : "Avery Shah"}</b><p className="text-[11px] text-zinc-400">{role === "Provider" ? "Provider · CRO" : "Admin · CRO ROD"}</p></div><div className="hidden h-8 w-8 items-center justify-center rounded-full bg-zinc-700 text-xs font-bold sm:flex">{role === "Provider" ? "JL" : "AS"}</div><Bell size={18} className="hidden text-zinc-400 sm:block" /></div></div></header><AccessibilityPanel /><div className="mx-auto flex max-w-[1500px]"><aside className={`fixed inset-y-24 left-0 z-10 w-64 border-r border-zinc-300 bg-[#eeeee9] px-3 py-5 sm:inset-y-16 lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-4rem)] ${mobile ? "block" : "hidden"}`}><div className="mb-6"><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">Current Role</p><p data-testid="sidebar-role-name" className="mt-1 font-bold text-zinc-950">{role}</p><p className="mt-1 text-xs text-zinc-600">{role === "Provider" ? "Can create and view own requests." : "Can review, fulfill, and view reports."}</p></div><p className="px-3 pb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">Workspace</p><nav className="space-y-1">{currentNav.map(([id, label, Icon]) => { const count = requests.filter((r) => r.status === "Needs review").length; return <button data-testid={`nav-${id}`} key={id} onClick={() => { setSection(id as Section); setMobile(false); }} className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-semibold ${section === id ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-200"}`}><Icon size={18} />{label}{id === "approvals" && count > 0 && <span data-testid="nav-approvals-count" className="ml-auto rounded-full bg-zinc-300 px-2 py-0.5 text-[11px] text-zinc-800">{count}</span>}</button>; })}</nav><div className="mt-8 border-t border-zinc-300 px-3 pt-5"><p className="text-xs font-semibold">Phase 1 prototype</p><p className="mt-1 text-xs leading-5 text-zinc-500">{role === "Provider" ? "Submit requests and track their status." : "Review requests, monitor acknowledgments, and complete fulfillment."}</p></div></aside><main className="min-w-0 max-w-full flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{content}</main></div>{toast && <div data-testid="status-toast" className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-md bg-zinc-950 px-4 py-3 text-sm font-semibold text-white shadow-lg"><CheckCircle2 size={17} />{toast}</div>}</div>;
}
export default function App() { return <AppShell />; }