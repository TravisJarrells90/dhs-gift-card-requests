import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CircleHelp,
  Clock3,
  Download,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  Filter,
  HandCoins,
  LayoutDashboard,
  LockKeyhole,
  Mail,
  Menu,
  MoreHorizontal,
  Search,
  Send,
  ShieldCheck,
  Store,
  Upload,
  X,
  XCircle,
} from "lucide-react";

type Section = "new" | "requests" | "approvals" | "acknowledgments" | "reports";
type ViewMode = "staff" | "proxy";
type RequestStatus =
  | "Needs review"
  | "Pending acknowledgment"
  | "Ready to fulfill"
  | "Fulfilled"
  | "Denied";

type GiftRequest = {
  id: string;
  clientId: string;
  clientName: string;
  program: string;
  office: string;
  amount: number;
  merchant: string;
  cardType: "Digital" | "Physical";
  delivery: "Instant digital" | "Email" | "Mailed";
  status: RequestStatus;
  submitted: string;
  requester: string;
  reason: string;
  recipient: string;
  proxy: boolean;
  orderId?: string;
  externalReference?: string;
  acknowledgedBy?: string;
  acknowledgmentMethod?: "E-signature" | "Wet signature photo";
};

type AuditEvent = {
  time: string;
  person: string;
  action: string;
  id: string;
};

const initialRequests: GiftRequest[] = [
  {
    id: "GCR-2418",
    clientId: "CL-008472",
    clientName: "Marisol R.",
    program: "Emergency Assistance",
    office: "North County",
    amount: 85,
    merchant: "Grocery",
    cardType: "Digital",
    delivery: "Email",
    status: "Needs review",
    submitted: "Today, 9:18 AM",
    requester: "Jordan Lee",
    reason: "Food support while SNAP benefits are being restored after a case change.",
    recipient: "marisol.r@example.org",
    proxy: false,
  },
  {
    id: "GCR-2417",
    clientId: "CL-006105",
    clientName: "Darnell W.",
    program: "Family Stabilization",
    office: "Central Office",
    amount: 120,
    merchant: "Transit",
    cardType: "Digital",
    delivery: "Email",
    status: "Pending acknowledgment",
    submitted: "Yesterday, 3:42 PM",
    requester: "Avery Shah",
    reason: "Transportation to work and required appointments following a housing transition.",
    recipient: "Tanya W. (authorized proxy)",
    proxy: true,
  },
  {
    id: "GCR-2412",
    clientId: "CL-009330",
    clientName: "Linh N.",
    program: "Youth Services",
    office: "East County",
    amount: 60,
    merchant: "Pharmacy",
    cardType: "Digital",
    delivery: "Instant digital",
    status: "Ready to fulfill",
    submitted: "May 14, 2024",
    requester: "Morgan Ellis",
    reason: "Prescribed over-the-counter supplies not covered by current benefits.",
    recipient: "linh.n@example.org",
    proxy: false,
  },
  {
    id: "GCR-2401",
    clientId: "CL-007901",
    clientName: "Reggie B.",
    program: "Emergency Assistance",
    office: "West County",
    amount: 95,
    merchant: "Grocery",
    cardType: "Physical",
    delivery: "Mailed",
    status: "Fulfilled",
    submitted: "May 10, 2024",
    requester: "Jordan Lee",
    reason: "Short-term food support during a documented interruption in income.",
    recipient: "reggie.b@example.org",
    proxy: false,
    orderId: "TNG-88421",
    externalReference: "CL-007901",
  },
];

const initialAudit: AuditEvent[] = [
  { time: "Today, 9:24 AM", person: "Jordan Lee", action: "Submitted GCR-2418 for approval", id: "GCR-2418" },
  { time: "Yesterday, 4:06 PM", person: "Avery Shah", action: "Approval recorded for GCR-2417", id: "GCR-2417" },
  { time: "Yesterday, 3:43 PM", person: "System", action: "Acknowledgment link sent to authorized proxy", id: "GCR-2417" },
  { time: "May 14, 2:18 PM", person: "Morgan Ellis", action: "Tango fulfillment confirmed", id: "GCR-2412" },
];

function approvalRoute(request: GiftRequest) {
  if (request.program === "Placement / TAY") return "Brooke → Britt → Pickup coordination";
  if (request.amount <= 50) return "In-Home Navigator";
  return "ROD or Clinical Manager";
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

const navItems: Array<{
  id: Section;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}> = [
  { id: "new", label: "New request", icon: FilePlus2 },
  { id: "requests", label: "My requests", icon: ClipboardCheck },
  { id: "approvals", label: "Approvals", icon: ShieldCheck },
  { id: "acknowledgments", label: "Acknowledgments", icon: HandCoins },
  { id: "reports", label: "Reports", icon: LayoutDashboard },
];

function formatCurrency(value: number) {
  return `$${value.toFixed(2)}`;
}

function StatusChip({ status }: { status: RequestStatus }) {
  const styles: Record<RequestStatus, string> = {
    "Needs review": "bg-zinc-900 text-white",
    "Pending acknowledgment": "bg-zinc-200 text-zinc-800 border border-zinc-300",
    "Ready to fulfill": "bg-zinc-100 text-zinc-700 border border-zinc-300",
    Fulfilled: "bg-zinc-700 text-white",
    Denied: "bg-white text-zinc-700 border border-zinc-400",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${styles[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status === "Needs review" || status === "Fulfilled" ? "bg-white" : "bg-zinc-500"}`} />
      {status}
    </span>
  );
}

function Field({
  label,
  required = false,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1 text-sm font-semibold text-zinc-800">
        {label}
        {required && <span className="text-zinc-500">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-5 text-zinc-500">{hint}</span>}
    </label>
  );
}

function AppButton({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "text" | "danger";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  const variants = {
    primary: "bg-zinc-950 text-white hover:bg-zinc-800 shadow-sm",
    secondary: "border border-zinc-400 bg-white text-zinc-900 hover:bg-zinc-100",
    text: "text-zinc-700 hover:bg-zinc-100",
    danger: "border border-zinc-500 bg-white text-zinc-900 hover:bg-zinc-100",
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 border-b border-zinc-300 pb-6 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">{eyebrow}</p>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">{description}</p>
      </div>
      {action}
    </div>
  );
}

function NewRequest({
  onComplete,
  onCancel,
}: {
  onComplete: (request: GiftRequest) => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [proxy, setProxy] = useState(false);
  const [form, setForm] = useState({
    clientId: "",
    program: "",
    amount: "85",
    merchant: "",
    cardType: "Digital" as "Digital" | "Physical",
    delivery: "Email" as "Instant digital" | "Email" | "Mailed",
    reason: "",
    recipient: "",
    proxyName: "",
    proxyRelationship: "",
  });
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const next = () => {
    setError("");
    if (step === 1 && (!form.clientId.trim() || !form.program)) {
      setError("Enter a client ID and select a program before continuing.");
      return;
    }
    if (step === 2 && (!form.amount || Number(form.amount) <= 0 || Number(form.amount) > 250 || !form.merchant || !form.cardType || !form.delivery)) {
      setError("Enter an amount up to $250, select a gift card type, delivery method, and merchant category before continuing.");
      return;
    }
    if (step === 3 && (!form.reason.trim() || !form.recipient.trim() || !isValidEmail(form.recipient) || (proxy && !form.proxyName.trim()))) {
      setError(proxy ? "Add a justification, valid delivery email, and proxy name." : "Add a justification and valid delivery email.");
      return;
    }
    setStep((current) => Math.min(current + 1, 4));
  };

  const submit = () => {
    const request: GiftRequest = {
      id: "GCR-2421",
      clientId: form.clientId,
      clientName: "New client request",
      program: form.program,
      office: "Central Office",
      amount: Number(form.amount),
      merchant: form.merchant,
      cardType: form.cardType,
      delivery: form.delivery,
      status: "Needs review",
      submitted: "Just now",
      requester: "You",
      reason: form.reason,
      recipient: proxy ? `${form.proxyName} (authorized proxy)` : form.recipient,
      proxy,
    };
    onComplete(request);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-lg border border-zinc-300 bg-white p-8 text-center shadow-sm sm:p-12">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white">
            <Check size={28} />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Request submitted</p>
          <h2 className="mt-2 text-2xl font-bold text-zinc-950">Gift card request GCR-2421 is in review</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-600">
            The request was routed to the designated approver. You can track its status from My requests.
          </p>
          <AppButton className="mt-7" onClick={onCancel}>
            View my requests <ArrowRight size={16} />
          </AppButton>
        </div>
      </div>
    );
  }

  const steps = ["Client & program", "Gift card details", "Delivery", "Review"];
  return (
    <div>
      <PageHeader eyebrow="Request entry" title="New gift card request" description="Document the need, route for approval, and preserve a clear record for every card." action={<span className="text-sm text-zinc-500">Autosaved locally</span>} />
      <div className="mb-8 grid grid-cols-4 gap-1 sm:gap-3">
        {steps.map((label, index) => {
          const current = index + 1;
          return (
            <div key={label} className={`border-t-2 pt-3 ${current <= step ? "border-zinc-900" : "border-zinc-300"}`}>
              <div className="flex items-center gap-2">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${current < step ? "bg-zinc-900 text-white" : current === step ? "border-2 border-zinc-900 text-zinc-900" : "border border-zinc-400 text-zinc-500"}`}>
                  {current < step ? <Check size={13} /> : current}
                </span>
                <span className={`hidden text-xs font-semibold sm:inline ${current === step ? "text-zinc-950" : "text-zinc-500"}`}>{label}</span>
              </div>
            </div>
          );
        })}
      </div>
      {error && <div className="mb-5 flex items-start gap-2 rounded-md border border-zinc-400 bg-zinc-100 px-4 py-3 text-sm text-zinc-800" role="alert"><XCircle size={18} className="mt-0.5 shrink-0" />{error}</div>}
      <div className="max-w-3xl rounded-lg border border-zinc-300 bg-white p-5 shadow-sm sm:p-7">
        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><h2 className="text-lg font-bold text-zinc-950">Who is this request for?</h2><p className="mt-1 text-sm text-zinc-600">Use the DHS client identifier from the case record. Do not enter a Social Security number.</p></div>
            <Field label="Client ID" required hint="Example: CL-008472"><input value={form.clientId} onChange={(e) => update("clientId", e.target.value)} className="field" placeholder="CL-000000" /></Field>
            <Field label="Program" required><select value={form.program} onChange={(e) => update("program", e.target.value)} className="field"><option value="">Select a program</option><option>Emergency Assistance</option><option>Family Stabilization</option><option>Youth Services</option><option>Housing Prevention</option></select></Field>
            <Field label="County office" hint="Based on your staff profile"><select className="field" defaultValue="Central Office"><option>Central Office</option><option>North County</option><option>East County</option><option>West County</option></select></Field>
            <Field label="Case contact"><input className="field" placeholder="Search staff name" defaultValue="You" /></Field>
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><h2 className="text-lg font-bold text-zinc-950">What support is needed?</h2><p className="mt-1 text-sm text-zinc-600">Gift card amounts should match the immediate, documented need.</p></div>
            <Field label="Requested amount" required hint="Maximum single request: $250.00"><div className="relative"><span className="pointer-events-none absolute left-3 top-2.5 text-sm text-zinc-500">$</span><input type="number" min="1" max="250" value={form.amount} onChange={(e) => update("amount", e.target.value)} className="field pl-7" /></div></Field>
            <Field label="Merchant category" required><select value={form.merchant} onChange={(e) => update("merchant", e.target.value)} className="field"><option value="">Select a category</option><option>Grocery</option><option>Transit</option><option>Pharmacy</option><option>Utilities</option><option>General essentials</option></select></Field>
            <Field label="Gift card type" required hint="Digital is preferred when the recipient can receive email."><select value={form.cardType} onChange={(e) => { const cardType = e.target.value as "Digital" | "Physical"; setForm((current) => ({ ...current, cardType, delivery: cardType === "Physical" ? "Mailed" : current.delivery === "Mailed" ? "Email" : current.delivery })); }} className="field"><option>Digital</option><option>Physical</option></select></Field>
            <Field label="Delivery method" required><select value={form.delivery} onChange={(e) => update("delivery", e.target.value)} className="field"><option>Instant digital</option><option>Email</option><option>Mailed</option></select></Field>
            <div className="sm:col-span-2 rounded-md border border-zinc-300 bg-zinc-50 p-4"><div className="flex gap-3"><Store size={19} className="mt-0.5 text-zinc-600" /><div><p className="text-sm font-semibold text-zinc-800">Spend controls apply at fulfillment</p><p className="mt-1 text-xs leading-5 text-zinc-600">The selected category is included in the audit record and used to configure the Tango card.</p>{form.cardType === "Physical" && <p className="mt-2 text-xs font-semibold text-zinc-800">Physical cards require acknowledgment before handoff unless a supervisor records an emergency exception.</p>}</div></div></div>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-5">
            <div><h2 className="text-lg font-bold text-zinc-950">How will the card reach the recipient?</h2><p className="mt-1 text-sm text-zinc-600">Confirm the delivery path before requesting approval.</p></div>
            <Field label="Justification" required hint="Describe the immediate need and how this amount was determined."><textarea value={form.reason} onChange={(e) => update("reason", e.target.value)} className="field min-h-28 resize-y" placeholder="Example: Client needs short-term grocery support while benefits are restored..." /></Field>
            <Field label={proxy ? "Recipient or proxy email" : "Recipient email"} required hint="Tango requires a valid email. Direct recipients receive an e-signature link by email; proxy recipients return a wet-signature photo from the confirmation page."><input type="email" value={form.recipient} onChange={(e) => update("recipient", e.target.value)} className="field" placeholder="name@example.org" /></Field>
            <label className="flex cursor-pointer items-start gap-3 rounded-md border border-zinc-300 p-4 hover:bg-zinc-50"><input type="checkbox" checked={proxy} onChange={(e) => setProxy(e.target.checked)} className="mt-1 h-4 w-4 accent-zinc-900" /><span><span className="block text-sm font-semibold text-zinc-900">Use an authorized proxy pathway</span><span className="mt-1 block text-xs leading-5 text-zinc-600">Use when the client cannot receive or access a digital acknowledgment. Record the proxy relationship in the case file.</span></span></label>
            {proxy && <div className="grid gap-5 border-l-2 border-zinc-300 pl-4 sm:grid-cols-2"><Field label="Proxy full name" required><input value={form.proxyName} onChange={(e) => update("proxyName", e.target.value)} className="field" placeholder="Full name" /></Field><Field label="Relationship to client"><input value={form.proxyRelationship} onChange={(e) => update("proxyRelationship", e.target.value)} className="field" placeholder="Caregiver, case manager..." /></Field></div>}
          </div>
        )}
        {step === 4 && (
          <div>
            <h2 className="text-lg font-bold text-zinc-950">Review and submit</h2><p className="mt-1 text-sm text-zinc-600">Check the details below. Submitting routes this request to an approver.</p>
            <div className="mt-6 divide-y divide-zinc-200 rounded-md border border-zinc-300">
               {[["Client", form.clientId || "Not provided"], ["Program", form.program || "Not selected"], ["Request", `${formatCurrency(Number(form.amount) || 0)} · ${form.merchant || "No category"} · ${form.cardType}`], ["Delivery", `${form.delivery} · ${proxy ? `${form.proxyName || "Proxy not named"} · proxy pathway` : form.recipient || "Not provided"}`], ["Justification", form.reason || "Not provided"]].map(([label, value]) => <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr] sm:gap-4"><span className="text-xs font-bold uppercase tracking-wide text-zinc-500">{label}</span><span className="text-sm text-zinc-800">{value}</span></div>)}
            </div>
            <div className="mt-5 flex gap-3 rounded-md bg-zinc-100 p-4 text-sm leading-5 text-zinc-700"><ShieldCheck size={18} className="mt-0.5 shrink-0" />By submitting, you confirm this request is documented in the client record and follows county gift card policy.</div>
          </div>
        )}
        <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-zinc-200 pt-5 sm:flex-row">
          <AppButton variant="text" onClick={step === 1 ? onCancel : () => setStep((current) => current - 1)}>{step === 1 ? "Cancel" : <><ArrowLeft size={16} />Back</>}</AppButton>
          {step < 4 ? <AppButton onClick={next}>Continue <ArrowRight size={16} /></AppButton> : <AppButton onClick={submit}><FileCheck2 size={16} />Submit request</AppButton>}
        </div>
      </div>
    </div>
  );
}

function RequestDetail({ request, onClose, onAdvance }: { request: GiftRequest; onClose: () => void; onAdvance: (status: RequestStatus) => void }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-zinc-950/30 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-xl border border-zinc-300 bg-white shadow-xl sm:rounded-lg">
        <div className="flex items-start justify-between border-b border-zinc-200 px-5 py-5 sm:px-7"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Request detail</p><h2 className="mt-1 text-xl font-bold text-zinc-950">{request.id}</h2></div><button onClick={onClose} className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100" aria-label="Close detail"><X size={20} /></button></div>
        <div className="space-y-6 px-5 py-6 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-zinc-900">{request.clientName}</p><p className="text-sm text-zinc-500">{request.clientId} · submitted {request.submitted}</p></div><StatusChip status={request.status} /></div>
           <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">{[["Program", request.program], ["Approval route", approvalRoute(request)], ["Office", request.office], ["Amount", formatCurrency(request.amount)], ["Merchant category", request.merchant], ["Gift card type", request.cardType], ["Delivery", `${request.delivery} · ${request.recipient}`], ["External reference", request.externalReference || request.clientId], ["Tango order ID", request.orderId || "Created after acknowledgment"]].map(([label, value]) => <div key={label}><p className="text-xs font-bold uppercase tracking-wide text-zinc-500">{label}</p><p className="mt-1 text-sm text-zinc-800">{value}</p></div>)}</div>
          <div className="rounded-md border border-zinc-300 bg-zinc-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Justification</p><p className="mt-2 text-sm leading-6 text-zinc-800">{request.reason}</p></div>
            <div className="border-t border-zinc-200 pt-5"><p className="mb-3 text-sm font-bold text-zinc-900">Prototype actions</p><div className="flex flex-wrap items-center gap-2">{request.status === "Needs review" && <AppButton onClick={() => onAdvance("Pending acknowledgment")}>Mark approved <Check size={16} /></AppButton>}{request.status === "Pending acknowledgment" && <div className="flex items-start gap-2 rounded-md bg-zinc-100 p-3 text-sm leading-5 text-zinc-700"><Mail size={16} className="mt-0.5 shrink-0" />{request.proxy ? "Waiting for the proxy to return the wet-signature photo." : "Waiting for the client to complete the e-signature from the email link."}</div>}{request.status === "Ready to fulfill" && <AppButton onClick={() => onAdvance("Fulfilled")}>Mark fulfilled <CheckCircle2 size={16} /></AppButton>}{request.status === "Fulfilled" && <span className="flex items-center gap-2 text-sm font-semibold text-zinc-700"><CheckCircle2 size={17} /> Fulfillment recorded in Tango</span>}{request.status === "Denied" && <><span className="text-sm text-zinc-600">This request was denied and remains in the audit trail.</span><AppButton variant="secondary" onClick={() => onAdvance("Needs review")}>Resubmit for review <ArrowRight size={16} /></AppButton></>}{request.status === "Fulfilled" && <button onClick={() => window.open("https://tango.example.org/orders", "_blank", "noopener,noreferrer")} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-zinc-400 bg-white px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"><ExternalLink size={16} />Open Tango order</button>}</div></div>
           {request.status === "Fulfilled" && <div className="mt-5 flex items-center gap-2 rounded-md bg-zinc-100 p-3 text-xs text-zinc-700"><CheckCircle2 size={16} />Redemption status: not yet reported by Tango.</div>}
        </div>
      </div>
    </div>
  );
}

function MyRequests({ requests, onNew, onUpdate }: { requests: GiftRequest[]; onNew: () => void; onUpdate: (id: string, status: RequestStatus) => void }) {
  const [selected, setSelected] = useState<GiftRequest | null>(null);
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "All">("All");
  const filtered = requests.filter((request) => `${request.id} ${request.clientName} ${request.program}`.toLowerCase().includes(query.toLowerCase()) && (statusFilter === "All" || request.status === statusFilter));
  return <div><PageHeader eyebrow="Work queue" title="My requests" description="Track requests you submitted and see where each one is in the approval and fulfillment journey." action={<AppButton onClick={onNew}><FilePlus2 size={17} />New request</AppButton>} />
     <div className="mb-4 flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search size={17} className="absolute left-3 top-3 text-zinc-500" /><input value={query} onChange={(e) => setQuery(e.target.value)} className="field pl-9" placeholder="Search by request, client, or program" /></div><button onClick={() => setShowFilters((current) => !current)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"><Filter size={16} />Filter{statusFilter !== "All" && <span className="rounded-full bg-zinc-900 px-1.5 text-[10px] text-white">1</span>}</button></div>
     {showFilters && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-zinc-300 bg-zinc-50 px-4 py-3"><label className="text-sm font-semibold text-zinc-800" htmlFor="request-status-filter">Status</label><select id="request-status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as RequestStatus | "All")} className="field max-w-xs"><option>All</option><option>Needs review</option><option>Pending acknowledgment</option><option>Ready to fulfill</option><option>Fulfilled</option><option>Denied</option></select><button onClick={() => setStatusFilter("All")} className="text-sm font-semibold text-zinc-700 underline underline-offset-2">Clear filters</button></div>}
    <div className="overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-sm"><div className="hidden grid-cols-[1.1fr_1.3fr_1fr_.7fr_1.2fr_auto] gap-4 border-b border-zinc-300 bg-zinc-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-zinc-500 md:grid"><span>Request</span><span>Client / program</span><span>Submitted</span><span>Amount</span><span>Status</span><span /></div>
      {filtered.map((request) => <button key={request.id} onClick={() => setSelected(request)} className="grid w-full gap-2 border-b border-zinc-200 px-5 py-4 text-left transition-colors last:border-0 hover:bg-zinc-50 md:grid-cols-[1.1fr_1.3fr_1fr_.7fr_1.2fr_auto] md:items-center md:gap-4"><div><p className="text-sm font-bold text-zinc-900">{request.id}</p><p className="text-xs text-zinc-500">{request.office}</p></div><div><p className="text-sm text-zinc-800">{request.clientName} <span className="text-zinc-500">· {request.clientId}</span></p><p className="text-xs text-zinc-500">{request.program}</p></div><span className="text-xs text-zinc-600 md:text-sm">{request.submitted}</span><span className="text-sm font-semibold text-zinc-900">{formatCurrency(request.amount)}</span><span><StatusChip status={request.status} /></span><MoreHorizontal size={18} className="hidden text-zinc-500 md:block" /></button>)}
      {!filtered.length && <div className="p-12 text-center text-sm text-zinc-600">No requests match “{query}”.</div>}
    </div>{selected && <RequestDetail request={selected} onClose={() => setSelected(null)} onAdvance={(status) => { onUpdate(selected.id, status); setSelected((current) => current ? { ...current, status } : null); }} />}</div>;
}

function Approvals({ requests, onUpdate }: { requests: GiftRequest[]; onUpdate: (id: string, status: RequestStatus) => void }) {
  const pending = requests.filter((request) => request.status === "Needs review");
  const [selectedId, setSelectedId] = useState(pending[0]?.id ?? "");
  const [decision, setDecision] = useState<"approve" | "deny" | null>(null);
  const [justification, setJustification] = useState("");
  const selected = pending.find((request) => request.id === selectedId);
  const submitDecision = () => {
    if (!selected || !justification.trim()) return;
    onUpdate(selected.id, decision === "deny" ? "Denied" : "Pending acknowledgment");
    setDecision(null);
    setJustification("");
    setSelectedId("");
  };
  return <div><PageHeader eyebrow="Supervisor queue" title="Approvals" description="Review the documented need before a gift card can be sent for client or proxy acknowledgment." action={<span className="rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white">{pending.length} pending</span>} />
    {!pending.length ? <div className="rounded-lg border border-zinc-300 bg-white p-10 text-center shadow-sm"><CheckCircle2 className="mx-auto text-zinc-700" size={30} /><h2 className="mt-3 font-bold text-zinc-950">Approval queue is clear</h2><p className="mt-1 text-sm text-zinc-600">New requests will appear here when they are submitted.</p></div> : <div className="grid gap-5 lg:grid-cols-[300px_1fr]"><div className="rounded-lg border border-zinc-300 bg-white shadow-sm"><div className="border-b border-zinc-200 px-4 py-3 text-sm font-bold text-zinc-900">Requests awaiting review</div>{pending.map((request) => <button key={request.id} onClick={() => { setSelectedId(request.id); setDecision(null); }} className={`w-full border-b border-zinc-200 px-4 py-4 text-left last:border-0 ${selectedId === request.id ? "border-l-4 border-l-zinc-950 bg-zinc-100 pl-3" : "hover:bg-zinc-50"}`}><div className="flex items-start justify-between gap-2"><span className="text-sm font-bold text-zinc-900">{request.id}</span><span className="text-sm font-semibold">{formatCurrency(request.amount)}</span></div><p className="mt-1 text-sm text-zinc-700">{request.clientName}</p><p className="mt-1 text-xs text-zinc-500">{request.program} · {request.submitted}</p></button>)}</div>
       {selected && <div className="rounded-lg border border-zinc-300 bg-white p-5 shadow-sm sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-5"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Reviewing {selected.id}</p><h2 className="mt-1 text-xl font-bold text-zinc-950">{selected.clientName} · {formatCurrency(selected.amount)}</h2><p className="mt-1 text-sm text-zinc-600">{selected.program} · requested by {selected.requester}</p></div><StatusChip status={selected.status} /></div><div className="my-5 flex items-start gap-3 rounded-md border border-zinc-300 bg-zinc-50 p-4"><ShieldCheck size={18} className="mt-0.5 text-zinc-700" /><div><p className="text-sm font-bold text-zinc-900">Approval route</p><p className="mt-1 text-sm text-zinc-700">{approvalRoute(selected)}</p><p className="mt-1 text-xs text-zinc-500">Routing is based on program and requested amount.</p></div></div><div className="grid gap-5 py-1 sm:grid-cols-2"><div><p className="label">Client ID</p><p className="value">{selected.clientId}</p></div><div><p className="label">Merchant category</p><p className="value">{selected.merchant}</p></div><div><p className="label">Delivery path</p><p className="value">{selected.proxy ? "Authorized proxy" : "Direct to client"}</p></div><div><p className="label">Recipient</p><p className="value">{selected.recipient}</p></div><div className="sm:col-span-2"><p className="label">Staff justification</p><p className="mt-2 rounded-md bg-zinc-50 p-4 text-sm leading-6 text-zinc-800">{selected.reason}</p></div></div>
        {decision ? <div className="border-t border-zinc-200 pt-5"><p className="text-sm font-bold text-zinc-900">{decision === "approve" ? "Approval note" : "Reason for denial"} <span className="font-normal text-zinc-500">(required)</span></p><textarea value={justification} onChange={(e) => setJustification(e.target.value)} className="field mt-2 min-h-24" placeholder={decision === "approve" ? "Confirm why this request meets policy..." : "Document the reason this request cannot be approved..."} /><div className="mt-3 flex gap-2"><AppButton variant="secondary" onClick={() => { setDecision(null); setJustification(""); }}>Cancel</AppButton><AppButton onClick={submitDecision} disabled={!justification.trim()}>{decision === "approve" ? "Approve request" : "Deny request"}</AppButton></div></div> : <div className="flex flex-col gap-3 border-t border-zinc-200 pt-5 sm:flex-row"><AppButton onClick={() => setDecision("approve")}><Check size={16} />Approve</AppButton><AppButton variant="danger" onClick={() => setDecision("deny")}><X size={16} />Deny</AppButton></div>}</div>}
    </div>}</div>;
}

function AcknowledgmentStatus({ request }: { request: GiftRequest }) {
  if (request.proxy) {
    return <div className="mt-6 rounded-md border-l-4 border-zinc-700 bg-zinc-100 p-4 text-sm leading-6 text-zinc-700"><div className="flex items-start gap-3"><Upload size={18} className="mt-1 shrink-0" /><div><p className="font-bold text-zinc-900">Proxy return pending</p><p className="mt-1">The client does not have reliable email access. The proxy collects the client's wet signature at handoff and uploads the signed form from the proxy confirmation page.</p><p className="mt-2 text-xs font-semibold text-zinc-600">No e-signature email is sent for this request.</p></div></div></div>;
  }
  return <div className="mt-6 rounded-md border-l-4 border-zinc-700 bg-zinc-100 p-4 text-sm leading-6 text-zinc-700"><div className="flex items-start gap-3"><Mail size={18} className="mt-1 shrink-0" /><div><p className="font-bold text-zinc-900">Client e-signature email sent</p><p className="mt-1">The client receives a secure acknowledgment link by email. When the electronic signature is received, the system attaches it to this request automatically.</p><p className="mt-2 text-xs font-semibold text-zinc-600">No staff or proxy action is needed on this page.</p></div></div></div>;
}

function Acknowledgments({ requests }: { requests: GiftRequest[] }) {
  const awaiting = requests.filter((request) => request.status === "Pending acknowledgment");
  const [selectedId, setSelectedId] = useState(awaiting[0]?.id ?? "");
  const selected = awaiting.find((request) => request.id === selectedId);
  return <div><PageHeader eyebrow="Client handoff" title="Acknowledgments" description="A gift card cannot be fulfilled until the client or their authorized proxy confirms the handoff path." action={<div className="flex items-center gap-2 text-sm text-zinc-600"><Clock3 size={16} />{awaiting.length} awaiting response</div>} />
    {!awaiting.length ? <div className="rounded-lg border border-zinc-300 bg-white p-10 text-center shadow-sm"><BadgeCheck className="mx-auto text-zinc-700" size={32} /><h2 className="mt-3 font-bold text-zinc-950">No acknowledgments pending</h2><p className="mt-1 text-sm text-zinc-600">Approved requests will appear here before fulfillment.</p></div> : <div className="grid gap-5 lg:grid-cols-[300px_1fr]"><div className="rounded-lg border border-zinc-300 bg-white shadow-sm"><div className="border-b border-zinc-200 px-4 py-3 text-sm font-bold text-zinc-900">Pending handoffs</div>{awaiting.map((request) => <button key={request.id} onClick={() => setSelectedId(request.id)} className={`w-full border-b border-zinc-200 px-4 py-4 text-left last:border-0 ${selectedId === request.id ? "border-l-4 border-l-zinc-950 bg-zinc-100 pl-3" : "hover:bg-zinc-50"}`}><div className="flex items-start justify-between"><span className="text-sm font-bold">{request.id}</span><span className="font-semibold">{formatCurrency(request.amount)}</span></div><p className="mt-1 text-sm text-zinc-700">{request.clientName}</p><p className="mt-1 text-xs text-zinc-500">{request.proxy ? "Proxy pathway · wet signature upload" : "Direct email · automatic e-signature"}</p></button>)}</div>
         {selected && <div className="rounded-lg border border-zinc-300 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-4 border-b border-zinc-200 pb-5"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700"><HandCoins size={22} /></div><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Handoff status · {selected.id}</p><h2 className="mt-1 text-xl font-bold text-zinc-950">{selected.proxy ? "Authorized proxy acknowledgment" : "Client acknowledgment"}</h2><p className="mt-1 text-sm text-zinc-600">This is the staff view of the confirmation request. Staff do not collect or select a signature method here.</p></div></div><div className="my-6 rounded-md border border-zinc-300 bg-zinc-50 p-5"><div className="flex items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Recipient</p><p className="mt-1 text-sm font-semibold text-zinc-900">{selected.recipient}</p></div><span className="rounded-full border border-zinc-400 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700">{selected.proxy ? "Proxy route" : "Digital route"}</span></div><div className="mt-5 grid gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-3"><div><p className="label">Amount</p><p className="value">{formatCurrency(selected.amount)}</p></div><div><p className="label">Category</p><p className="value">{selected.merchant}</p></div><div><p className="label">Program</p><p className="value">{selected.program}</p></div></div></div><AcknowledgmentStatus request={selected} /><div className="mt-6 flex items-center gap-2 text-sm font-semibold text-zinc-700"><Clock3 size={17} />Fulfillment unlocks automatically when the acknowledgment arrives.</div></div>}</div>}</div>;
}

function exportAuditCsv(audit: AuditEvent[]) {
  const csv = ["Time,Person,Action,Request ID", ...audit.map((event) => [event.time, event.person, event.action, event.id].map((value) => `"${value.replaceAll('"', '""')}"`).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "dhs-gift-card-audit.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

function Reports({ requests, audit }: { requests: GiftRequest[]; audit: AuditEvent[] }) {
  const total = requests.reduce((sum, request) => sum + request.amount, 0);
  const byProgram = useMemo(() => Object.entries(requests.reduce<Record<string, number>>((acc, request) => { acc[request.program] = (acc[request.program] || 0) + request.amount; return acc; }, {})), [requests]);
  const byMerchant = useMemo(() => Object.entries(requests.reduce<Record<string, number>>((acc, request) => { acc[request.merchant] = (acc[request.merchant] || 0) + request.amount; return acc; }, {})), [requests]);
  return <div><PageHeader eyebrow="Oversight" title="Reports & audit" description="A compact view of spend, workflow health, and the activity record for this prototype workspace." action={<button onClick={() => exportAuditCsv(audit)} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-zinc-400 bg-white px-4 text-sm font-semibold hover:bg-zinc-50"><Download size={16} />Export audit CSV</button>} />
    <div className="mb-6 grid gap-3 sm:grid-cols-3"><div className="metric"><p className="label">Total requested</p><p className="metric-value">{formatCurrency(total)}</p><p className="metric-note">Across {requests.length} requests</p></div><div className="metric"><p className="label">Ready to fulfill</p><p className="metric-value">{requests.filter((r) => r.status === "Ready to fulfill").length}</p><p className="metric-note">Acknowledgment complete</p></div><div className="metric"><p className="label">Average request</p><p className="metric-value">{formatCurrency(total / Math.max(requests.length, 1))}</p><p className="metric-note">Current workspace</p></div></div>
    <div className="grid gap-5 lg:grid-cols-2"><div className="rounded-lg border border-zinc-300 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-zinc-950">Spend by program</h2><p className="mt-1 text-xs text-zinc-500">Requested amount · current period</p></div><LayoutDashboard size={19} className="text-zinc-500" /></div>{byProgram.map(([name, amount]) => <div key={name} className="mb-5 last:mb-0"><div className="mb-2 flex justify-between gap-3 text-sm"><span className="text-zinc-700">{name}</span><span className="font-semibold text-zinc-900">{formatCurrency(amount)}</span></div><div className="h-2 overflow-hidden rounded-full bg-zinc-200"><div className="h-full rounded-full bg-zinc-800" style={{ width: `${Math.max(8, (amount / Math.max(...byProgram.map(([, value]) => value), 1)) * 100)}%` }} /></div></div>)}</div>
      <div className="rounded-lg border border-zinc-300 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-zinc-950">Spend by merchant</h2><p className="mt-1 text-xs text-zinc-500">Category controls and card configuration</p></div><Store size={19} className="text-zinc-500" /></div><div className="divide-y divide-zinc-200">{byMerchant.map(([name, amount]) => <div key={name} className="flex items-center justify-between py-3 text-sm"><span className="text-zinc-700">{name}</span><span className="font-semibold text-zinc-900">{formatCurrency(amount)}</span></div>)}</div></div>
       <div className="rounded-lg border border-zinc-300 bg-white shadow-sm lg:col-span-2"><div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4"><div><h2 className="font-bold text-zinc-950">Recent audit activity</h2><p className="mt-1 text-xs text-zinc-500">Every status change is attributable and timestamped.</p></div><span className="text-xs font-semibold text-zinc-500">{audit.length} events</span></div><div className="divide-y divide-zinc-200">{audit.map(({ time, person, action, id }) => <div key={`${time}-${id}-${action}`} className="grid gap-2 px-5 py-4 sm:grid-cols-[150px_1fr_auto] sm:items-center"><span className="text-xs text-zinc-500">{time}</span><p className="text-sm text-zinc-800"><span className="font-semibold">{person}</span> {action}</p><span className="text-xs font-semibold text-zinc-500">{id}</span></div>)}</div></div>
    </div></div>;
}

function PrototypeViewToggle({ mode, onChange }: { mode: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-l border-zinc-700 pl-3" aria-label="Prototype view control">
      <span className="hidden text-[10px] font-black uppercase tracking-[0.13em] text-zinc-400 xl:inline">Demo view</span>
      <div className="flex items-center gap-0.5 rounded-md border border-zinc-700 bg-zinc-900 p-0.5">
        <button type="button" onClick={() => onChange("staff")} className={`min-h-8 rounded px-2.5 text-[11px] font-bold transition-colors ${mode === "staff" ? "bg-zinc-100 text-zinc-950 shadow-sm" : "text-zinc-300 hover:bg-zinc-800"}`}>Staff</button>
        <button type="button" onClick={() => onChange("proxy")} className={`min-h-8 rounded px-2.5 text-[11px] font-bold transition-colors ${mode === "proxy" ? "bg-zinc-100 text-zinc-950 shadow-sm" : "text-zinc-300 hover:bg-zinc-800"}`}>Proxy</button>
      </div>
    </div>
  );
}

function ProxyView({ request, submitted, onSubmitted, viewMode, onChangeView }: { request: GiftRequest; submitted: boolean; onSubmitted: (id: string) => void; viewMode: ViewMode; onChangeView: (mode: ViewMode) => void }) {
  const [confirmed, setConfirmed] = useState(false);
  const [signature, setSignature] = useState("");
  const [clientSignature, setClientSignature] = useState("");
  const [wetSignatureFile, setWetSignatureFile] = useState("");
  const [error, setError] = useState("");

  if (submitted) {
    return (
      <div className="min-h-[100dvh] bg-[#f5f5f3] px-4 py-16 text-zinc-950">
        <div className="mx-auto max-w-2xl">
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border border-zinc-400 bg-white text-xs font-black tracking-tight">DHS</div>
            <div><p className="text-sm font-bold leading-4">Gift Card Requests</p><p className="text-[11px] text-zinc-500">Human Services Operations</p></div>
            <div className="ml-auto"><PrototypeViewToggle mode={viewMode} onChange={onChangeView} /></div>
          </div>
          <div className="rounded-lg border border-zinc-300 bg-white p-7 shadow-sm sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white"><Check size={28} /></div>
            <p className="mt-7 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Confirmation sent to DHS</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">Thank you. Your acknowledgment was submitted.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-600">DHS has recorded your confirmation for this gift card handoff. The request can now continue to fulfillment.</p>
            <div className="mt-7 divide-y divide-zinc-200 rounded-md border border-zinc-300">
               {[["Request", request.id], ["For", request.clientName], ["Amount", formatCurrency(request.amount)], ["Client attestation", clientSignature], ["Proxy co-signature", signature || request.recipient], ["Signature file", wetSignatureFile], ["Status", "Ready for fulfillment"]].map(([label, value]) => <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr] sm:gap-4"><span className="text-xs font-bold uppercase tracking-wide text-zinc-500">{label}</span><span className="text-sm font-semibold text-zinc-800">{value}</span></div>)}
            </div>
            <div className="mt-6 flex items-start gap-3 rounded-md bg-zinc-100 p-4 text-sm leading-6 text-zinc-700"><LockKeyhole size={18} className="mt-1 shrink-0" /><span>This confirmation is linked to the request record and is visible to the assigned DHS worker.</span></div>
          </div>
        </div>
      </div>
    );
  }

  const submit = () => {
    if (!confirmed || !signature.trim() || !clientSignature.trim() || !wetSignatureFile) {
      setError("Check the confirmation box, enter both attestation names, and upload the wet-signature photo.");
      return;
    }
    setError("");
    onSubmitted(request.id);
  };

  return (
    <div className="min-h-[100dvh] bg-[#f5f5f3] text-zinc-950 [font-family:ui-sans-serif,system-ui,sans-serif]">
      <header className="border-b border-zinc-800 bg-zinc-950 text-white">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center border border-zinc-500 text-xs font-black tracking-tight">DHS</div><div className="min-w-0"><p className="text-sm font-bold leading-4">Gift Card delivery</p><p className="text-[11px] text-zinc-400">Authorized proxy confirmation</p></div><div className="ml-auto"><PrototypeViewToggle mode={viewMode} onChange={onChangeView} /></div></div>
          <div className="hidden items-center gap-2 text-xs text-zinc-300 sm:flex"><LockKeyhole size={15} />Secure confirmation</div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
         <div className="mb-8"><p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Proxy handoff</p><h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">Review and return the signed handoff</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">You are receiving this card on behalf of the client because they cannot reliably receive email. Collect the client's wet signature at handoff, then upload the signed form to DHS.</p></div>
         <div className="mb-8 grid grid-cols-3 gap-2 sm:gap-5">{[["1", "Review card", true], ["2", "Confirm receipt", true], ["3", "Sent to DHS", false]].map(([number, label, active]: [string, string, boolean]) => <div key={label} className={`border-t-2 pt-3 ${active ? "border-zinc-900" : "border-zinc-300"}`}><div className="flex items-center gap-2"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${active ? "bg-zinc-900 text-white" : "border border-zinc-400 text-zinc-500"}`}>{number}</span><span className={`text-xs font-semibold ${active ? "text-zinc-950" : "text-zinc-500"}`}>{label}</span></div></div>)}</div>
        {error && <div className="mb-5 flex items-start gap-2 rounded-md border border-zinc-400 bg-zinc-100 px-4 py-3 text-sm text-zinc-800" role="alert"><CircleHelp size={18} className="mt-0.5 shrink-0" />{error}</div>}
        <div className="grid gap-5 lg:grid-cols-[1.05fr_.95fr]">
          <section className="rounded-lg border border-zinc-300 bg-white shadow-sm">
            <div className="border-b border-zinc-200 px-5 py-5 sm:px-7"><p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Gift card details</p><h2 className="mt-2 text-xl font-bold text-zinc-950">{request.merchant} gift card</h2><p className="mt-1 text-sm text-zinc-600">Request {request.id} · {request.program}</p></div>
            <div className="px-5 py-6 sm:px-7">
              <div className="rounded-md border border-zinc-300 bg-zinc-50 p-5"><p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Card amount</p><p className="mt-2 text-4xl font-bold tracking-tight text-zinc-950">{formatCurrency(request.amount)}</p><p className="mt-2 text-sm text-zinc-600">Use for documented {request.merchant.toLowerCase()} needs.</p></div>
              <div className="mt-6 grid gap-5 sm:grid-cols-2"><div><p className="label">Client</p><p className="value">{request.clientName}</p></div><div><p className="label">Client ID</p><p className="value">{request.clientId}</p></div><div><p className="label">Authorized proxy</p><p className="value">{request.recipient.replace(" (authorized proxy)", "")}</p></div><div><p className="label">Program</p><p className="value">{request.program}</p></div></div>
              <div className="mt-6 rounded-md border-l-4 border-zinc-700 bg-zinc-100 p-4 text-sm leading-6 text-zinc-700">The card is being delivered to you because the client cannot reliably receive digital communications. Keep the card details private and share them only with the client.</div>
            </div>
          </section>
          <section className="rounded-lg border border-zinc-300 bg-white p-5 shadow-sm sm:p-7">
             <div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700"><HandCoins size={20} /></div><div><h2 className="font-bold text-zinc-950">Upload the wet signature</h2><p className="mt-1 text-sm leading-6 text-zinc-600">DHS will attach this photo to the request after you submit the handoff.</p></div></div>
            <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-md border border-zinc-300 p-4 hover:bg-zinc-50"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-zinc-900" /><span className="text-sm leading-6 text-zinc-800">I confirm that I received these gift card details on behalf of the client and understand the permitted use.</span></label>
             <label className="mt-5 block"><span className="mb-1.5 flex items-center gap-1 text-sm font-semibold text-zinc-800">Client full name <span className="text-zinc-500">*</span></span><input value={clientSignature} onChange={(event) => setClientSignature(event.target.value)} className="field" placeholder="Client full name" /></label>
             <label className="mt-5 block"><span className="mb-1.5 flex items-center gap-1 text-sm font-semibold text-zinc-800">Proxy full name <span className="text-zinc-500">*</span></span><input value={signature} onChange={(event) => setSignature(event.target.value)} className="field" placeholder="Your full name" /><span className="mt-1.5 block text-xs leading-5 text-zinc-500">This serves as the proxy co-signature for the handoff.</span></label>
              <label className="mt-5 block"><span className="mb-1.5 block text-sm font-semibold text-zinc-800">Wet-signature photo <span className="text-zinc-500">*</span></span><span className="mb-2 block text-xs leading-5 text-zinc-500">Upload a clear photo or PDF of the client's signed handoff form.</span><input type="file" accept="image/*,.pdf" onChange={(event) => setWetSignatureFile(event.target.files?.[0]?.name ?? "")} className="block w-full rounded-md border border-zinc-400 bg-white px-3 py-2 text-sm text-zinc-700 file:mr-3 file:rounded file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-zinc-800" /></label>
              {wetSignatureFile && <div className="mt-3 flex items-center gap-2 rounded-md bg-zinc-100 p-3 text-xs font-semibold text-zinc-700"><Upload size={15} />Attached: {wetSignatureFile}</div>}
            <AppButton className="mt-7 w-full" onClick={submit}><Send size={16} />Submit acknowledgment</AppButton>
            <div className="mt-5 flex items-start gap-2 text-xs leading-5 text-zinc-500"><Mail size={15} className="mt-0.5 shrink-0" />A copy of this confirmation will be available to the assigned DHS worker.</div>
          </section>
        </div>
      </main>
    </div>
  );
}

export function DhsGiftCardPrototype() {
  const [section, setSection] = useState<Section>("new");
  const [mobileNav, setMobileNav] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() => new URLSearchParams(window.location.search).get("view") === "proxy" ? "proxy" : "staff");
  const [proxySubmitted, setProxySubmitted] = useState(false);
  const [requests, setRequests] = useState<GiftRequest[]>(initialRequests);
  const [audit, setAudit] = useState<AuditEvent[]>(initialAudit);
  const [toast, setToast] = useState("");
  const updateRequest = (id: string, status: RequestStatus) => {
    setRequests((current) => current.map((request) => request.id === id ? { ...request, status, ...(status === "Fulfilled" ? { orderId: request.orderId || `TNG-${Math.floor(88000 + Math.random() * 1000)}`, externalReference: request.externalReference || request.clientId } : {}) } : request));
    setAudit((current) => [{ time: "Just now", person: "Jordan Lee", action: `${status} recorded for ${id}`, id }, ...current]);
    setToast(`${id} updated to ${status.toLowerCase()}.`);
    window.setTimeout(() => setToast(""), 2800);
  };
  const addRequest = (request: GiftRequest) => {
    setRequests((current) => [request, ...current]);
    setAudit((current) => [{ time: "Just now", person: "Jordan Lee", action: `Created ${request.id} and routed it for approval`, id: request.id }, ...current]);
    setSection("requests");
  };
  const proxyRequest = useMemo(
    () => requests.find((request) => request.id === "GCR-2417") ?? requests.find((request) => request.proxy) ?? initialRequests[1],
    [requests],
  );
  const switchView = (nextMode: ViewMode) => {
    setViewMode(nextMode);
    if (nextMode === "staff") setSection("acknowledgments");
  };
  if (viewMode === "proxy") {
    return (
      <>
        <ProxyView
          request={proxyRequest}
          submitted={proxySubmitted || proxyRequest.status === "Ready to fulfill"}
          viewMode={viewMode}
          onChangeView={switchView}
          onSubmitted={(id) => {
            updateRequest(id, "Ready to fulfill");
            setProxySubmitted(true);
          }}
        />
      </>
    );
  }
  const sectionContent = section === "new"
    ? <NewRequest onComplete={addRequest} onCancel={() => setSection("requests")} />
    : section === "requests"
      ? <MyRequests requests={requests} onNew={() => setSection("new")} onUpdate={updateRequest} />
      : section === "approvals"
        ? <Approvals requests={requests} onUpdate={updateRequest} />
        : section === "acknowledgments"
           ? <Acknowledgments requests={requests} />
           : <Reports requests={requests} audit={audit} />;
   return <div className="min-h-[100dvh] bg-[#f5f5f3] text-zinc-950 [font-family:ui-sans-serif,system-ui,sans-serif]">
    <style>{`.field{width:100%;min-height:42px;border:1px solid rgb(161 161 170);border-radius:6px;background:white;padding:9px 12px;font-size:14px;color:rgb(24 24 27);outline:none}.field:focus{border-color:rgb(24 24 27);box-shadow:0 0 0 2px rgb(24 24 27 / .16)}.label{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgb(113 113 122)}.value{margin-top:4px;font-size:14px;color:rgb(39 39 42)}.metric{border:1px solid rgb(212 212 216);border-radius:8px;background:white;padding:18px 20px;box-shadow:0 1px 2px rgb(0 0 0 / .04)}.metric-value{margin-top:7px;font-size:25px;font-weight:750;letter-spacing:-.03em;color:rgb(24 24 27)}.metric-note{margin-top:5px;font-size:12px;color:rgb(113 113 122)}`}</style>
     <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950 text-white shadow-md"><div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><button onClick={() => setMobileNav((open) => !open)} className="rounded-md p-2 text-zinc-300 hover:bg-zinc-800 lg:hidden" aria-label="Toggle navigation"><Menu size={20} /></button><div className="flex h-9 w-9 shrink-0 items-center justify-center border border-zinc-500 text-xs font-black tracking-tight">DHS</div><div className="min-w-0"><p className="text-sm font-bold leading-4">Gift Card Requests</p><p className="text-[11px] text-zinc-400">Human Services Operations</p></div></div><div className="flex min-w-0 items-center gap-3"><button onClick={() => setToast("Accessibility tools: keyboard navigation and screen reader labels are enabled.")} className="hidden text-xs font-semibold text-zinc-300 underline underline-offset-2 hover:text-white md:inline">Accessibility</button><PrototypeViewToggle mode={viewMode} onChange={switchView} /><div className="hidden text-right sm:block"><p className="text-xs font-semibold">Jordan Lee</p><p className="text-[11px] text-zinc-400">Benefits Specialist · Central Office · County credentials</p></div><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-700 text-xs font-bold">JL</div><Bell size={18} className="ml-2 shrink-0 text-zinc-400" /></div></div></header>
    <div className="mx-auto flex max-w-[1500px]"><aside className={`fixed inset-y-16 left-0 z-10 w-64 border-r border-zinc-300 bg-[#eeeee9] px-3 py-5 lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-4rem)] lg:shrink-0 ${mobileNav ? "block" : "hidden"}`}><p className="px-3 pb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">Workspace</p><nav className="space-y-1">{navItems.map((item) => { const Icon = item.icon; const active = section === item.id; return <button key={item.id} onClick={() => { setSection(item.id); setMobileNav(false); }} className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-semibold transition-colors ${active ? "bg-zinc-900 text-white shadow-sm" : "text-zinc-700 hover:bg-zinc-200"}`}><Icon size={18} />{item.label}{item.id === "approvals" && requests.some((request) => request.status === "Needs review") && <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] ${active ? "bg-white text-zinc-900" : "bg-zinc-300 text-zinc-800"}`}>{requests.filter((request) => request.status === "Needs review").length}</span>}</button>; })}</nav><div className="mt-8 border-t border-zinc-300 px-3 pt-5"><p className="text-xs font-semibold text-zinc-700">Phase 1 prototype</p><p className="mt-1 text-xs leading-5 text-zinc-500">Requests, approval, acknowledgment, Tango fulfillment, and audit visibility.</p></div></aside><main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{sectionContent}</main></div>
    {toast && <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-md bg-zinc-950 px-4 py-3 text-sm font-semibold text-white shadow-lg"><CheckCircle2 size={17} />{toast}</div>}
  </div>;
}

export default DhsGiftCardPrototype;