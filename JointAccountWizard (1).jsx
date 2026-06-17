import React, { useState } from "react";
import {
  Check, ChevronLeft, ChevronRight, ChevronDown, ShieldCheck, Info, RotateCcw,
  UserPlus, CreditCard, FileCheck, PenTool, Users, AlertCircle, Plus, Trash2, CalendarClock, Search
} from "lucide-react";

/* ---------- theme ---------- */
const C = {
  ink: "#1A1A2E", accent: "#7A1E2B", accent2: "#A8324A", bg: "#F4EFEA",
  card: "#FFFFFF", line: "#E7DDD3", muted: "#6B6B76", soft: "#F7F3EF",
  good: "#2F7D5B", goodBg: "#E8F3ED", warn: "#8A6500", warnBg: "#FBF3E0",
  errBg: "#FBEAEC", err: "#A8324A",
};
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v);
const errBorder = (bad) => bad ? { borderColor: C.err, boxShadow: "0 0 0 3px rgba(168,50,74,.12)" } : null;

/* ---------- step + layer model ---------- */
const STEPS = [
  { id: "start", label: "Get Started", layer: 1, primaryOnly: true },
  { id: "identity", label: "Identity & KYC", layer: 2 },
  { id: "details", label: "Your Details", layer: 2 },
  { id: "account", label: "Account Setup", layer: 3 },
  { id: "nomination", label: "Nomination", layer: 3 },
  { id: "review", label: "Review & Confirm", layer: 4 },
  { id: "consents", label: "Declarations & Consents", layer: 4 },
  { id: "esign", label: "e-Sign & Submit", layer: 4 },
];
const LAYERS = { 1: "Setup", 2: "Your details", 3: "Joint decisions", 4: "Review & verify" };
const MANDATES = [
  { v: "EOS", t: "Either or Survivor", d: "Either of you can operate the account alone. If one passes away, the other keeps full access." },
  { v: "FOS", t: "Former or Survivor", d: "Only the first holder operates the account while alive; the second gets access only after." },
  { v: "JOINT", t: "Jointly", d: "Every transaction needs both of you to approve. Note: debit card and net-banking are disabled." },
  { v: "MINOR", t: "Minor under guardian", d: "One holder is a minor; the guardian operates the account on their behalf until they turn 18." },
];
const blankApplicant = (role) => ({
  role, step: role === "primary" ? 0 : 1, status: "not_started", fetched: false, attempted: false,
  data: {
    mobile: "", otpSent: false, otp: "", aadhaar: "", ckyc: "", coName: "", coContact: "",
    pan: "", marital: "", parentType: "Father", parentName: "", email: "",
    taxResident: "India", foreignTin: "", sameAddr: true, currentLine: "",
    occ: "", occSub: "", income: "", pep: "", debitCard: true, cardName: "", sweep: false,
    tnc: false, fatca: false, marketing: false, esignSent: false, esignOtp: "",
  },
});
const blankJoint = () => ({ relationship: "", mandate: "", mandateBy: "", coDecision: "", changeReq: "", changeNote: "", settled: false, nominateChoice: "", nominees: [{ name: "", rel: "", dob: "", share: "" }] });

function JointAccountWizard({ onHome }) {
  const [view, setView] = useState("primary");
  const [primary, setPrimary] = useState(blankApplicant("primary"));
  const [co, setCo] = useState(blankApplicant("co"));
  const [coInvited, setCoInvited] = useState(false);
  const [joint, setJoint] = useState(blankJoint());
  const [toast, setToast] = useState("");

  const isCo = view === "co";
  const A = isCo ? co : primary;
  const setA = isCo ? setCo : setPrimary;
  const data = A.data;
  const step = STEPS[A.step];
  const update = (k, v) => setA((p) => ({ ...p, data: { ...p.data, [k]: v } }));
  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 2400); };

  const resetAll = () => {
    setPrimary(blankApplicant("primary")); setCo(blankApplicant("co"));
    setCoInvited(false); setJoint(blankJoint()); setView("primary"); flash("Form cleared");
  };

  const go = (delta) => {
    setA((p) => {
      let next = p.step + delta;
      if (p.role === "co" && next < 1) next = 1;
      next = Math.max(0, Math.min(STEPS.length - 1, next));
      const status = next >= STEPS.length - 1 ? p.status : "in_progress";
      return { ...p, step: next, status, attempted: false };
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const fetchKyc = () => {
    setA((p) => {
      const nm = p.role === "primary" ? "Aarav Sharma" : "Priya Nair";
      return { ...p, fetched: true, data: { ...p.data,
        _name: nm, _dob: p.role === "primary" ? "1990-04-12" : "1992-09-25", _gender: p.role === "primary" ? "Male" : "Female",
        _pan: p.role === "primary" ? "ABCPS1234F" : "XYZPN6789K", pan: p.data.pan || (p.role === "primary" ? "ABCPS1234F" : "XYZPN6789K"),
        cardName: p.data.cardName || nm.slice(0, 22),
        _address: p.role === "primary" ? "14 Rosewood Apartments, Banjara Hills, Hyderabad, Telangana 500034" : "8 Lake View Road, Indiranagar, Bengaluru, Karnataka 560038",
      } };
    });
    flash("Details fetched from UIDAI — please confirm");
  };

  const panOk = (v) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v);
  const age = (d) => d ? Math.floor((Date.now() - new Date(d)) / 3.15576e10) : null;

  const canAdvance = () => {
    switch (step.id) {
      case "start": return data.mobile.length === 10 && data.otp.length === 4 && A.fetched && data.coName && data.coContact && coInvited;
      case "identity": return A.fetched && panOk(data.pan);
      case "details": return data.parentName && emailOk(data.email) && data.occ && data.income && data.pep;
      case "account": return isCo ? !!joint.coDecision : (joint.relationship && joint.mandate);
      case "nomination": return joint.nominateChoice === "no" || (joint.nominateChoice === "yes" && joint.nominees.every((n) => n.name && n.dob));
      case "consents": return data.tnc && data.fatca;
      case "esign": return data.esignOtp.length === 4;
      default: return true;
    }
  };
  const tryNext = () => { if (canAdvance()) go(1); else { setA((p) => ({ ...p, attempted: true })); flash("Please complete the required fields"); } };
  const tryFinish = () => { if (canAdvance()) { setA((p) => ({ ...p, status: "complete" })); flash(isCo ? "Co-applicant track complete" : "Your track complete"); setView("status"); } else { setA((p) => ({ ...p, attempted: true })); flash("Please complete the required fields"); } };

  const totalForRole = A.role === "co" ? STEPS.length - 1 : STEPS.length;
  const numForRole = A.role === "co" ? A.step : A.step + 1;

  return (
    <div style={{ background: C.bg, color: C.ink, minHeight: "100vh", fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
      <style>{`*{box-sizing:border-box}input,select,button,textarea{font-family:inherit}
        .fld{width:100%;padding:11px 13px;border-radius:12px;border:1px solid ${C.line};background:#fff;font-size:14px;outline:none;color:${C.ink}}
        .fld:focus{border-color:${C.accent};box-shadow:0 0 0 3px rgba(122,30,43,.10)}
        .btn{border:none;cursor:pointer;font-weight:600;border-radius:12px;transition:.15s;font-size:14px}
        .lbl{font-size:12.5px;font-weight:600;color:${C.ink};margin-bottom:7px;display:block}
        .hint{font-size:12px;color:${C.muted};margin-top:5px;line-height:1.45}
        .err{font-size:12px;color:${C.err};margin-top:5px;display:flex;gap:5px;align-items:center}
        .sectionTitle{font-size:13px;font-weight:700;color:${C.accent};text-transform:uppercase;letter-spacing:.04em;margin:0 0 14px;padding-bottom:8px;border-bottom:1px solid ${C.line}}`}</style>

      <header style={{ background: C.card, borderBottom: `1px solid ${C.line}`, position: "sticky", top: 0, zIndex: 30 }}>
        <div style={{ maxWidth: 920, margin: "0 auto", padding: "12px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: C.accent, display: "grid", placeItems: "center" }}><Users size={17} color="#fff" /></div>
            <div style={{ lineHeight: 1.1 }}><div style={{ fontWeight: 700, fontSize: 14.5 }}>Joint Savings Account</div><div style={{ fontSize: 11, color: C.muted }}>Open online · both applicants</div></div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {onHome && <button className="btn" onClick={onHome} title="Back to home" style={{ background: "transparent", color: C.muted, fontSize: 12, display: "flex", alignItems: "center", gap: 4, padding: "6px 8px" }}><ChevronLeft size={13} /> Home</button>}
            <button className="btn" onClick={resetAll} title="Clear all form data" style={{ background: "transparent", color: C.muted, fontSize: 12, display: "flex", alignItems: "center", gap: 5, padding: "6px 8px" }}><RotateCcw size={13} /> Clear</button>
            <DemoSwitch view={view} setView={setView} coInvited={coInvited} />
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 920, margin: "0 auto", padding: "20px 18px 64px" }}>
        {view === "status"
          ? <StatusView {...{ primary, co, joint, setJoint, coInvited, flash }} />
          : (<>
              <ProgressTracker step={A.step} role={A.role} num={numForRole} total={totalForRole} />
              <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: "22px 22px 16px", marginTop: 16, boxShadow: "0 1px 2px rgba(26,26,46,.04)" }}>
                <StepHeader step={step} role={A.role} />
                <div style={{ marginTop: 18 }}>{renderStep({ step, data, update, A, setA, isCo, joint, setJoint, fetchKyc, panOk, age, coInvited, setCoInvited, flash })}</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18, gap: 12 }}>
                <button className="btn" onClick={() => go(-1)} disabled={A.step <= (A.role === "co" ? 1 : 0)} style={{ padding: "11px 16px", background: "#fff", border: `1px solid ${C.line}`, color: C.ink, opacity: A.step <= (A.role === "co" ? 1 : 0) ? .4 : 1, display: "flex", alignItems: "center", gap: 6 }}><ChevronLeft size={16} /> Back</button>
                {A.step < STEPS.length - 1
                  ? <button className="btn" onClick={tryNext} style={{ padding: "11px 20px", background: C.accent, color: "#fff", display: "flex", alignItems: "center", gap: 6 }}>Continue <ChevronRight size={16} /></button>
                  : <button className="btn" onClick={tryFinish} style={{ padding: "11px 20px", background: C.good, color: "#fff", display: "flex", alignItems: "center", gap: 6 }}><Check size={16} /> Finish my part</button>}
              </div>
              <p style={{ textAlign: "center", fontSize: 11.5, color: C.muted, marginTop: 14, display: "flex", gap: 6, justifyContent: "center", alignItems: "center" }}><ShieldCheck size={13} /> Progress saves automatically. You can close this and resume anytime.</p>
            </>)}
      </main>

      {toast && <div style={{ position: "fixed", bottom: 22, left: "50%", transform: "translateX(-50%)", background: C.ink, color: "#fff", padding: "10px 18px", borderRadius: 999, fontSize: 13, zIndex: 50, display: "flex", gap: 8, alignItems: "center", boxShadow: "0 8px 24px rgba(0,0,0,.18)" }}><Check size={15} /> {toast}</div>}
    </div>
  );
}

function DemoSwitch({ view, setView, coInvited }) {
  const tabs = [["primary", "Primary"], ["co", "Co-applicant"], ["status", "Status"]];
  return (
    <div style={{ display: "flex", gap: 4, background: C.soft, padding: 4, borderRadius: 12, border: `1px solid ${C.line}` }}>
      {tabs.map(([k, l]) => { const disabled = k === "co" && !coInvited; const active = view === k;
        return <button key={k} className="btn" disabled={disabled} onClick={() => setView(k)} title={disabled ? "Send the invite first (in Get Started)" : ""} style={{ padding: "7px 12px", fontSize: 12.5, background: active ? C.accent : "transparent", color: active ? "#fff" : disabled ? "#bbb" : C.ink, cursor: disabled ? "not-allowed" : "pointer" }}>{l}</button>; })}
    </div>
  );
}

/* ---------- reusable ---------- */
function Select({ value, onChange, invalid }) { return null; } // placeholder (unused)
function SelectBox({ value, onChange, children, invalid }) {
  return (<div style={{ position: "relative" }}>
    <select className="fld" value={value} onChange={onChange} style={{ appearance: "none", WebkitAppearance: "none", MozAppearance: "none", paddingRight: 40, ...errBorder(invalid) }}>{children}</select>
    <ChevronDown size={16} color={C.muted} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
  </div>);
}
function Radio({ active, onClick, label }) {
  return (<div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", padding: "6px 2px" }}>
    <span style={{ width: 19, height: 19, borderRadius: 999, border: `2px solid ${active ? C.accent : C.line}`, display: "grid", placeItems: "center", flexShrink: 0 }}>{active && <span style={{ width: 9, height: 9, borderRadius: 999, background: C.accent }} />}</span>
    <span style={{ fontSize: 14 }}>{label}</span></div>);
}
const Field = ({ label, children, hint, error, req }) => (
  <div style={{ marginBottom: 16 }}>
    {label && <label className="lbl">{label}{req && <span style={{ color: C.err }}> *</span>}</label>}
    {children}
    {error ? <div className="err"><AlertCircle size={12} />{error}</div> : hint ? <div className="hint">{hint}</div> : null}
  </div>
);
const ConfirmCard = ({ label, value }) => (<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", border: `1px solid ${C.good}`, background: C.goodBg, borderRadius: 12, marginBottom: 10 }}><div><div style={{ fontSize: 11.5, color: C.muted }}>{label}</div><div style={{ fontSize: 14, fontWeight: 600 }}>{value}</div></div><button className="btn" style={{ background: "transparent", color: C.good, fontSize: 12.5, padding: "4px 8px" }}>Edit</button></div>);
const Choice = ({ active, onClick, title, desc }) => (<div onClick={onClick} style={{ padding: "13px 15px", border: `1.5px solid ${active ? C.accent : C.line}`, background: active ? "rgba(122,30,43,.04)" : "#fff", borderRadius: 12, cursor: "pointer", marginBottom: 10 }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontWeight: 600, fontSize: 14 }}>{title}</span><span style={{ width: 18, height: 18, borderRadius: 999, border: `2px solid ${active ? C.accent : C.line}`, display: "grid", placeItems: "center", flexShrink: 0 }}>{active && <span style={{ width: 8, height: 8, borderRadius: 999, background: C.accent }} />}</span></div>{desc && <div style={{ fontSize: 12.5, color: C.muted, marginTop: 5, lineHeight: 1.45 }}>{desc}</div>}</div>);
const Toggle = ({ on, set, label, desc }) => (<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", border: `1px solid ${C.line}`, borderRadius: 12, marginBottom: 12 }}><div style={{ paddingRight: 12 }}><div style={{ fontWeight: 600, fontSize: 14 }}>{label}</div>{desc && <div style={{ fontSize: 12, color: C.muted, marginTop: 3, lineHeight: 1.4 }}>{desc}</div>}</div><button onClick={() => set(!on)} className="btn" style={{ width: 46, height: 26, borderRadius: 999, background: on ? C.accent : C.line, position: "relative", flexShrink: 0 }}><span style={{ position: "absolute", top: 3, left: on ? 23 : 3, width: 20, height: 20, borderRadius: 999, background: "#fff", transition: ".15s" }} /></button></div>);

function ProgressTracker({ step, role, num, total }) {
  return (<div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: "14px 16px" }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}><span style={{ fontSize: 12.5, fontWeight: 600 }}>{role === "co" ? "Co-applicant" : "Primary applicant"} · Step {num} of {total}</span><span style={{ fontSize: 12, color: C.muted }}>{STEPS[step].label}</span></div>
    <div style={{ display: "flex", gap: 5 }}>{[1, 2, 3, 4].map((ly) => { const stepsIn = STEPS.filter((s) => s.layer === ly); const done = stepsIn.filter((s) => STEPS.indexOf(s) < step).length; const inHere = STEPS[step].layer === ly; const pct = inHere ? ((done + 0.5) / stepsIn.length) * 100 : STEPS[step].layer > ly ? 100 : 0;
      return (<div key={ly} style={{ flex: stepsIn.length, minWidth: 0 }}><div style={{ height: 6, borderRadius: 999, background: C.line, overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: inHere ? C.accent : C.accent2, transition: "width .3s" }} /></div><div style={{ fontSize: 10.5, color: inHere ? C.accent : C.muted, fontWeight: inHere ? 700 : 500, marginTop: 5, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{LAYERS[ly]}</div></div>); })}</div>
  </div>);
}
function StepHeader({ step, role }) {
  const icons = { start: UserPlus, identity: ShieldCheck, details: FileCheck, account: CreditCard, nomination: Users, review: FileCheck, consents: FileCheck, esign: PenTool };
  const Icon = icons[step.id] || FileCheck;
  const blurb = { start: "Set up the account and invite your co-applicant.", identity: "Confirm the identity details we fetched, and your PAN.", details: "Your personal, address, and income details — all in one place.", account: role === "co" ? "Review how the account will run, and pick your extras." : "Choose your extras and how the account will run.", nomination: "Name up to four people who inherit the balance.", review: "Check everything before you commit.", consents: "Read and agree to proceed.", esign: "Sign digitally and finish your part." }[step.id];
  return (<div style={{ display: "flex", gap: 12, alignItems: "center" }}><div style={{ width: 40, height: 40, borderRadius: 11, background: C.soft, border: `1px solid ${C.line}`, display: "grid", placeItems: "center", flexShrink: 0 }}><Icon size={20} color={C.accent} /></div><div><h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>{step.label}</h2><p style={{ margin: "2px 0 0", fontSize: 12.5, color: C.muted }}>{blurb}</p></div></div>);
}

function renderStep(ctx) { const F = { start: StartStep, identity: IdentityStep, details: DetailsStep, account: AccountStep, nomination: NominationStep, review: ReviewStep, consents: ConsentsStep, esign: EsignStep }[ctx.step.id]; return <F {...ctx} />; }

function StartStep({ data, update, A, fetchKyc, coInvited, setCoInvited, flash }) {
  const at = A.attempted;
  return (<>
    <div style={{ padding: "11px 14px", background: C.soft, borderRadius: 12, marginBottom: 18, fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}><FileCheck size={16} color={C.accent} /> Product: <b>Joint Savings Account</b> (pre-selected)</div>
    <Field label="Your mobile number" req hint="We'll send a one-time password to verify it." error={at && data.mobile.length !== 10 ? "Enter a valid 10-digit mobile number." : ""}>
      <div style={{ display: "flex", gap: 8 }}><span style={{ display: "grid", placeItems: "center", padding: "0 12px", border: `1px solid ${C.line}`, borderRadius: 12, fontSize: 14, color: C.muted }}>+91</span>
        <input className="fld" inputMode="numeric" maxLength={10} placeholder="10-digit number" value={data.mobile} onChange={(e) => update("mobile", e.target.value.replace(/\D/g, ""))} style={errBorder(at && data.mobile.length !== 10)} />
        <button className="btn" disabled={data.mobile.length !== 10} onClick={() => { update("otpSent", true); flash("OTP sent to your mobile"); }} style={{ padding: "0 16px", whiteSpace: "nowrap", background: data.mobile.length === 10 ? C.accent : C.line, color: "#fff" }}>{data.otpSent ? "Resend OTP" : "Send OTP"}</button></div>
    </Field>
    {data.otpSent && <Field label="Enter OTP" req hint="Demo: type any 4 digits." error={at && data.otp.length !== 4 ? "Enter the 4-digit OTP." : ""}><input className="fld" inputMode="numeric" maxLength={4} placeholder="••••" value={data.otp} onChange={(e) => update("otp", e.target.value.replace(/\D/g, ""))} style={{ letterSpacing: 6, width: 130, ...errBorder(at && data.otp.length !== 4) }} /></Field>}
    <div style={{ height: 1, background: C.line, margin: "18px 0" }} />
    <Field label="Aadhaar number" req hint="We fetch your name, date of birth, PAN and address directly from UIDAI — so you barely have to type." error={at && !A.fetched ? "Verify your Aadhaar to continue." : ""}>
      <div style={{ display: "flex", gap: 8 }}><input className="fld" inputMode="numeric" maxLength={12} placeholder="XXXX XXXX XXXX" value={data.aadhaar} onChange={(e) => update("aadhaar", e.target.value.replace(/\D/g, ""))} style={errBorder(at && !A.fetched)} />
        <button className="btn" disabled={data.aadhaar.length !== 12 || A.fetched} onClick={fetchKyc} style={{ padding: "0 16px", whiteSpace: "nowrap", background: A.fetched ? C.good : (data.aadhaar.length === 12 ? C.accent : C.line), color: "#fff" }}>{A.fetched ? "Fetched ✓" : "Fetch from UIDAI"}</button></div>
    </Field>
    <Field label="CKYC number (optional)" hint="Already KYC-verified by another bank? Enter it as an alternative to Aadhaar."><input className="fld" placeholder="14-digit CKYC ID" value={data.ckyc} onChange={(e) => update("ckyc", e.target.value)} /></Field>
    <div style={{ height: 1, background: C.line, margin: "20px 0" }} />
    <h3 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 4px" }}>Invite your co-applicant</h3>
    <p style={{ fontSize: 12.5, color: C.muted, margin: "0 0 14px" }}>They'll get a secure link to complete their own part on their own device.</p>
    <Field label="Co-applicant's full name" req error={at && !data.coName ? "Required." : ""}><input className="fld" placeholder="e.g. Priya Nair" value={data.coName} onChange={(e) => update("coName", e.target.value)} style={errBorder(at && !data.coName)} /></Field>
    <Field label="Their mobile or email" req error={at && !data.coContact ? "Required." : ""}><input className="fld" placeholder="Mobile or email for the invite" value={data.coContact} onChange={(e) => update("coContact", e.target.value)} style={errBorder(at && !data.coContact)} /></Field>
    <button className="btn" disabled={!data.coName || !data.coContact} onClick={() => { setCoInvited(true); flash("Invite sent — switch to the Co-applicant view to continue"); }} style={{ width: "100%", padding: "12px", background: coInvited ? C.good : (!data.coName || !data.coContact ? C.line : C.accent), color: "#fff", display: "flex", justifyContent: "center", gap: 8, alignItems: "center" }}>{coInvited ? <><Check size={16} /> Invite sent</> : <><UserPlus size={16} /> Send invite</>}</button>
    {at && !coInvited && <div className="err" style={{ marginTop: 8 }}><AlertCircle size={12} /> Send the invite before continuing.</div>}
  </>);
}

function IdentityStep({ data, update, A, fetchKyc, panOk }) {
  const at = A.attempted;
  if (!A.fetched) {
    return (<>
      <div style={{ padding: "11px 14px", background: C.warnBg, borderRadius: 12, marginBottom: 16, fontSize: 13, display: "flex", gap: 8 }}><Info size={16} color={C.warn} style={{ flexShrink: 0, marginTop: 1 }} /> Verify your Aadhaar to fetch your details from UIDAI.</div>
      <Field label="Your mobile number" req><div style={{ display: "flex", gap: 8 }}><input className="fld" inputMode="numeric" maxLength={10} placeholder="10-digit number" value={data.mobile} onChange={(e) => update("mobile", e.target.value.replace(/\D/g, ""))} /><button className="btn" disabled={data.mobile.length !== 10} onClick={() => update("otpSent", true)} style={{ padding: "0 16px", whiteSpace: "nowrap", background: data.mobile.length === 10 ? C.accent : C.line, color: "#fff" }}>{data.otpSent ? "Resend" : "Send OTP"}</button></div></Field>
      {data.otpSent && <Field label="Enter OTP" req hint="Demo: any 4 digits."><input className="fld" inputMode="numeric" maxLength={4} value={data.otp} onChange={(e) => update("otp", e.target.value.replace(/\D/g, ""))} style={{ letterSpacing: 6, width: 130 }} /></Field>}
      <Field label="Aadhaar number" req hint="Demo: enter any 12 digits, then fetch." error={at && !A.fetched ? "Verify your Aadhaar to continue." : ""}><div style={{ display: "flex", gap: 8 }}><input className="fld" inputMode="numeric" maxLength={12} placeholder="XXXX XXXX XXXX" value={data.aadhaar} onChange={(e) => update("aadhaar", e.target.value.replace(/\D/g, ""))} style={errBorder(at && !A.fetched)} /><button className="btn" disabled={data.aadhaar.length !== 12} onClick={fetchKyc} style={{ padding: "0 16px", whiteSpace: "nowrap", background: data.aadhaar.length === 12 ? C.accent : C.line, color: "#fff" }}>Fetch from UIDAI</button></div></Field>
    </>);
  }
  const panErr = data.pan ? (!panOk(data.pan) ? "PAN must look like ABCDE1234F." : "") : (at ? "PAN is required." : "");
  return (<>
    <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 10, color: C.good, display: "flex", gap: 6, alignItems: "center" }}><Check size={14} /> Fetched from UIDAI — please confirm</div>
    <ConfirmCard label="Name" value={data._name} /><ConfirmCard label="Date of birth" value={data._dob} />
    <Field label="PAN" req hint={panErr ? "" : "Fetched and linked to your Aadhaar. Edit if needed."} error={panErr}>
      <input className="fld" maxLength={10} placeholder="ABCDE1234F" value={data.pan} onChange={(e) => update("pan", e.target.value.toUpperCase())} style={{ textTransform: "uppercase", ...errBorder(!!panErr) }} />
      {panOk(data.pan) && <div style={{ fontSize: 12, color: C.good, marginTop: 5, display: "flex", gap: 5, alignItems: "center" }}><Check size={12} /> Name matches PAN records</div>}
    </Field>
  </>);
}

function DetailsStep({ data, update, A }) {
  const at = A.attempted;
  const subs = { Salaried: ["Private sector", "Public sector", "Government"], "Self-employed": ["Professional", "Business owner"], Other: ["Homemaker", "Retired", "Student"] };
  const emailErr = data.email ? (!emailOk(data.email) ? "Enter a valid email like name@example.com." : "") : (at ? "Email is required." : "");
  return (<>
    <p className="sectionTitle">Personal details</p>
    {A.fetched && <ConfirmCard label="Gender" value={data._gender} />}
    <Field label="Marital status"><div style={{ display: "flex", gap: 8 }}>{["Single", "Married", "Other"].map((m) => (<div key={m} onClick={() => update("marital", m)} style={{ flex: 1, textAlign: "center", padding: 10, borderRadius: 10, border: `1px solid ${data.marital === m ? C.accent : C.line}`, background: data.marital === m ? "rgba(122,30,43,.05)" : "#fff", cursor: "pointer", fontSize: 13.5, fontWeight: data.marital === m ? 600 : 500 }}>{m}</div>))}</div></Field>
    <Field label="Parent / spouse name" req hint="Choose one and enter the name." error={at && !data.parentName ? "Required." : ""}>
      <div style={{ display: "flex", gap: 18, marginBottom: 10 }}>{["Father", "Mother", "Spouse"].map((t) => <Radio key={t} active={data.parentType === t} onClick={() => update("parentType", t)} label={t} />)}</div>
      <input className="fld" placeholder={`${data.parentType}'s full name`} value={data.parentName} onChange={(e) => update("parentName", e.target.value)} style={errBorder(at && !data.parentName)} />
    </Field>
    <Field label="Email" req error={emailErr}><input className="fld" placeholder="you@example.com" value={data.email} onChange={(e) => update("email", e.target.value)} style={errBorder(!!emailErr)} /></Field>
    <Field label="Country of tax residence" hint="Choosing anything other than India adds a tax field."><SelectBox value={data.taxResident} onChange={(e) => update("taxResident", e.target.value)}>{["India", "United States", "United Kingdom", "Other"].map((o) => <option key={o}>{o}</option>)}</SelectBox></Field>
    {data.taxResident !== "India" && <Field label="Foreign Tax Identification Number" req><input className="fld" value={data.foreignTin} onChange={(e) => update("foreignTin", e.target.value)} /></Field>}

    <p className="sectionTitle" style={{ marginTop: 26 }}>Address</p>
    {A.fetched && <ConfirmCard label="Permanent address (from UIDAI)" value={data._address} />}
    <Toggle on={data.sameAddr} set={(v) => update("sameAddr", v)} label="My current address is the same" desc="Turn off if you live somewhere else right now." />
    {!data.sameAddr && <Field label="Current address" req hint="We'll need a recent utility bill as proof (conditional upload)."><textarea className="fld" rows={3} placeholder="Flat, street, city, state, PIN" value={data.currentLine} onChange={(e) => update("currentLine", e.target.value)} /></Field>}

    <p className="sectionTitle" style={{ marginTop: 26 }}>Occupation & income</p>
    <Field label="What do you do?" req error={at && !data.occ ? "Select an occupation." : ""}>{Object.keys(subs).map((o) => <Choice key={o} active={data.occ === o} onClick={() => { update("occ", o); update("occSub", ""); }} title={o} />)}</Field>
    {data.occ && <Field label="More specifically"><SelectBox value={data.occSub} onChange={(e) => update("occSub", e.target.value)}><option value="">Select…</option>{subs[data.occ].map((s) => <option key={s}>{s}</option>)}</SelectBox></Field>}
    <Field label="Gross annual income" req error={at && !data.income ? "Select an income range." : ""}><SelectBox value={data.income} onChange={(e) => update("income", e.target.value)} invalid={at && !data.income}><option value="">Select a range…</option>{["Up to ₹5L", "₹5L – ₹10L", "₹10L – ₹25L", "₹25L – ₹50L", "Above ₹50L"].map((s) => <option key={s}>{s}</option>)}</SelectBox></Field>
    <Field label="Are you a Politically Exposed Person (PEP)?" req error={at && !data.pep ? "Please select." : ""}>
      <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 10, display: "flex", gap: 6 }}><Info size={13} style={{ flexShrink: 0, marginTop: 1 }} /> A PEP holds a prominent public position (e.g. senior politician or judge), or is a close relative of one.</div>
      <div style={{ display: "flex", gap: 28 }}>{["No", "Yes"].map((m) => <Radio key={m} active={data.pep === m} onClick={() => update("pep", m)} label={m} />)}</div>
    </Field>
  </>);
}

function AccountStep({ data, update, A, isCo, joint, setJoint }) {
  const at = A.attempted;
  return (<>
    <p className="sectionTitle">Your add-ons</p>
    <Toggle on={data.debitCard} set={(v) => update("debitCard", v)} label="Debit card" desc="A physical and virtual card for this account." />
    {data.debitCard && <Field label="Name on card" hint={`Auto-filled from your name · ${data.cardName.length}/22 characters`}><input className="fld" maxLength={22} placeholder="As it should appear" value={data.cardName} onChange={(e) => update("cardName", e.target.value)} /></Field>}
    <Toggle on={data.sweep} set={(v) => update("sweep", v)} label="Auto-sweep to fixed deposit" desc="Idle balance above a threshold moves to an FD automatically. You can turn this off later." />

    <p className="sectionTitle" style={{ marginTop: 26 }}>How the account works</p>
    {isCo ? <CoMandate joint={joint} setJoint={setJoint} at={at} /> : (<>
      <Field label="Your relationship" req error={at && !joint.relationship ? "Select your relationship." : ""}><SelectBox value={joint.relationship} onChange={(e) => setJoint((j) => ({ ...j, relationship: e.target.value }))} invalid={at && !joint.relationship}><option value="">Select…</option>{["Spouse", "Parent & child", "Siblings", "Business partners", "Other"].map((o) => <option key={o}>{o}</option>)}</SelectBox></Field>
      <Field label="How should the account run?" req hint="As the primary applicant you propose this; your co-applicant can agree or ask to change it." error={at && !joint.mandate ? "Choose how the account runs." : ""}>{MANDATES.map((m) => <Choice key={m.v} active={joint.mandate === m.v} onClick={() => setJoint((j) => ({ ...j, mandate: m.v, mandateBy: "primary" }))} title={m.t} desc={m.d} />)}</Field>
    </>)}
  </>);
}
function CoMandate({ joint, setJoint, at }) {
  const proposed = MANDATES.find((m) => m.v === joint.mandate);
  return (<>
    <div style={{ padding: "12px 14px", background: C.warnBg, borderRadius: 12, marginBottom: 16, fontSize: 13, display: "flex", gap: 8 }}><Info size={16} color={C.warn} style={{ flexShrink: 0, marginTop: 1 }} /><span>The primary applicant proposed <b>{proposed ? proposed.t : "a mandate"}</b>. Agree to lock it in, or request a different one.</span></div>
    {proposed && <div style={{ padding: "13px 15px", border: `1.5px solid ${C.accent}`, borderRadius: 12, marginBottom: 14 }}><b>{proposed.t}</b><div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>{proposed.d}</div></div>}
    <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
      <button className="btn" onClick={() => setJoint((j) => ({ ...j, coDecision: "agree", settled: true, changeReq: "" }))} style={{ flex: 1, padding: 12, background: joint.coDecision === "agree" ? C.good : "#fff", border: `1px solid ${joint.coDecision === "agree" ? C.good : C.line}`, color: joint.coDecision === "agree" ? "#fff" : C.ink }}>Agree</button>
      <button className="btn" onClick={() => setJoint((j) => ({ ...j, coDecision: "change", settled: false }))} style={{ flex: 1, padding: 12, background: joint.coDecision === "change" ? C.accent : "#fff", border: `1px solid ${joint.coDecision === "change" ? C.accent : C.line}`, color: joint.coDecision === "change" ? "#fff" : C.ink }}>Request a change</button>
    </div>
    {at && !joint.coDecision && <div className="err" style={{ marginBottom: 10 }}><AlertCircle size={12} /> Please agree or request a change.</div>}
    {joint.coDecision === "change" && (<>
      <Field label="Which would you prefer?">{MANDATES.filter((m) => m.v !== joint.mandate).map((m) => <Choice key={m.v} active={joint.changeReq === m.v} onClick={() => setJoint((j) => ({ ...j, changeReq: m.v }))} title={m.t} desc={m.d} />)}</Field>
      <Field label="Add a note for the primary applicant (optional)"><textarea className="fld" rows={2} value={joint.changeNote} onChange={(e) => setJoint((j) => ({ ...j, changeNote: e.target.value }))} placeholder="e.g. I'd prefer we both approve large transactions." /></Field>
      <p style={{ fontSize: 12, color: C.muted }}>Your request goes to the primary applicant, who makes the final call. You'll see the outcome on the Status screen.</p>
    </>)}
  </>);
}

function NominationStep({ A, joint, setJoint, age }) {
  const at = A.attempted;
  const setNom = (i, k, v) => setJoint((j) => { const n = [...j.nominees]; n[i] = { ...n[i], [k]: v }; return { ...j, nominees: n }; });
  const add = () => setJoint((j) => j.nominees.length < 4 ? { ...j, nominees: [...j.nominees, { name: "", rel: "", dob: "", share: "" }] } : j);
  const remove = (i) => setJoint((j) => ({ ...j, nominees: j.nominees.filter((_, x) => x !== i) }));
  const totalShare = joint.nominees.reduce((s, n) => s + (parseFloat(n.share) || 0), 0);
  return (<>
    <Field label="Do you want to name a nominee?" req hint="Under the Banking Laws (Amendment) Act 2025 you can name up to four. The nominee(s) receive the balance if something happens to the holders." error={at && !joint.nominateChoice ? "Please choose." : ""}>
      <Choice active={joint.nominateChoice === "yes"} onClick={() => setJoint((j) => ({ ...j, nominateChoice: "yes" }))} title="Yes, add nominees" />
      <Choice active={joint.nominateChoice === "no"} onClick={() => setJoint((j) => ({ ...j, nominateChoice: "no" }))} title="No, I'll decide later" desc="We're required to offer this, so we'll record your choice to decline." />
    </Field>
    {joint.nominateChoice === "yes" && (<>
      {joint.nominees.map((n, i) => (<div key={i} style={{ border: `1px solid ${C.line}`, borderRadius: 14, padding: 14, marginBottom: 14, background: C.soft }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}><b style={{ fontSize: 13 }}>Nominee {i + 1}</b>{joint.nominees.length > 1 && <button className="btn" onClick={() => remove(i)} style={{ background: "transparent", color: C.err, fontSize: 12, display: "flex", gap: 4, alignItems: "center", padding: 2 }}><Trash2 size={13} /> Remove</button>}</div>
        <Field label="Full name" req error={at && !n.name ? "Required." : ""}><input className="fld" value={n.name} onChange={(e) => setNom(i, "name", e.target.value)} style={errBorder(at && !n.name)} /></Field>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><Field label="Relationship"><SelectBox value={n.rel} onChange={(e) => setNom(i, "rel", e.target.value)}><option value="">Select…</option>{["Spouse", "Child", "Parent", "Sibling", "Other"].map((o) => <option key={o}>{o}</option>)}</SelectBox></Field></div>
          <div style={{ flex: 1 }}><Field label="Share %" hint="Optional"><input className="fld" inputMode="numeric" placeholder="e.g. 50" value={n.share} onChange={(e) => setNom(i, "share", e.target.value.replace(/\D/g, ""))} /></Field></div>
        </div>
        <Field label="Date of birth" req error={at && !n.dob ? "Required." : ""}><input className="fld" type="date" value={n.dob} onChange={(e) => setNom(i, "dob", e.target.value)} style={errBorder(at && !n.dob)} /></Field>
        {n.dob && age(n.dob) < 18 && <Field label="Guardian's name & address" req hint="Required because this nominee is under 18."><textarea className="fld" rows={2} value={n.guardian || ""} onChange={(e) => setNom(i, "guardian", e.target.value)} /></Field>}
      </div>))}
      {joint.nominees.length < 4 && <button className="btn" onClick={add} style={{ width: "100%", padding: 11, background: "#fff", border: `1px dashed ${C.accent}`, color: C.accent, display: "flex", justifyContent: "center", gap: 6, alignItems: "center" }}><Plus size={15} /> Add another nominee ({joint.nominees.length}/4)</button>}
      {joint.nominees.some((n) => n.share) && <div style={{ marginTop: 12, fontSize: 12.5, color: totalShare === 100 ? C.good : C.warn, display: "flex", gap: 6, alignItems: "center" }}>{totalShare === 100 ? <Check size={13} /> : <AlertCircle size={13} />} Shares total {totalShare}%{totalShare !== 100 ? " — must add up to 100% if you assign shares." : "."}</div>}
    </>)}
  </>);
}

function ReviewStep({ data, joint }) {
  const nomText = joint.nominateChoice === "yes" ? joint.nominees.filter((n) => n.name).map((n) => n.name + (n.share ? ` (${n.share}%)` : "")).join(", ") || "—" : "Declined";
  const rows = [["Name", data._name || "—"], ["Date of birth", data._dob || "—"], ["PAN", data.pan || "—"], ["Email", data.email || "—"], ["Marital status", data.marital || "—"], ["Occupation", [data.occ, data.occSub].filter(Boolean).join(" · ") || "—"], ["Income", data.income || "—"], ["Name on card", data.debitCard ? (data.cardName || "—") : "No card"], ["Operating mandate", (MANDATES.find((m) => m.v === joint.mandate) || {}).t || "—"], ["Nominee(s)", nomText]];
  return (<>
    <p style={{ fontSize: 13, color: C.muted, marginBottom: 14 }}>Tap any line to edit. Nothing is submitted yet.</p>
    {rows.map(([k, v]) => (<div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", borderBottom: `1px solid ${C.line}` }}><span style={{ fontSize: 13, color: C.muted }}>{k}</span><span style={{ fontSize: 13.5, fontWeight: 600, textAlign: "right", maxWidth: "60%" }}>{v}</span></div>))}
  </>);
}

function ConsentsStep({ data, update, A }) {
  const at = A.attempted;
  const [open, setOpen] = useState(false);
  const Check2 = ({ k, children }) => (<div onClick={() => update(k, !data[k])} style={{ display: "flex", gap: 11, padding: "12px 14px", border: `1px solid ${at && !data[k] ? C.err : (data[k] ? C.accent : C.line)}`, borderRadius: 12, marginBottom: 6, cursor: "pointer", background: at && !data[k] ? C.errBg : "#fff" }}><span style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${data[k] ? C.accent : C.line}`, background: data[k] ? C.accent : "#fff", display: "grid", placeItems: "center", flexShrink: 0, marginTop: 1 }}>{data[k] && <Check size={13} color="#fff" />}</span><span style={{ fontSize: 13, lineHeight: 1.45 }}>{children}<span style={{ color: C.err }}> *</span></span></div>);
  return (<>
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, marginBottom: 14, overflow: "hidden" }}>
      <button className="btn" onClick={() => setOpen(!open)} style={{ width: "100%", padding: "12px 14px", background: C.soft, color: C.ink, display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ display: "flex", gap: 8, alignItems: "center" }}><FileCheck size={15} color={C.accent} /> Preview Terms & Conditions</span><ChevronDown size={16} style={{ transform: open ? "rotate(180deg)" : "none", transition: ".15s" }} /></button>
      {open && <div style={{ padding: 14, fontSize: 12.5, color: C.muted, lineHeight: 1.6, maxHeight: 200, overflowY: "auto", borderTop: `1px solid ${C.line}` }}>
        <p style={{ marginTop: 0 }}><b>1. Account operation.</b> The account is governed by the operating mandate you selected and the bank's deposit policy.</p>
        <p><b>2. Fees & charges.</b> Applicable charges are listed in the Schedule of Charges, which may be revised with prior notice.</p>
        <p><b>3. KYC & compliance.</b> You agree to complete video KYC and to keep your records updated as required under RBI norms.</p>
        <p><b>4. Nomination.</b> Nominee details are recorded per the Banking Laws (Amendment) Act, 2025; you may update them anytime.</p>
        <p style={{ marginBottom: 0 }}><b>5. Liability.</b> Both holders are jointly and severally responsible for the account as per the selected mandate.</p>
      </div>}
    </div>
    <Check2 k="tnc">I have read and agree to the <b>Terms & Conditions</b> and Schedule of Charges.</Check2>
    <Check2 k="fatca">I confirm my <b>FATCA / CRS</b> tax declaration is accurate.</Check2>
    {at && (!data.tnc || !data.fatca) && <div className="err" style={{ marginBottom: 12 }}><AlertCircle size={12} /> Please accept both required declarations.</div>}
    <Toggle on={data.marketing} set={(v) => update("marketing", v)} label="Send me offers and product updates" desc="Optional. Off by default." />
  </>);
}

function EsignStep({ data, update, A, flash }) {
  const at = A.attempted;
  return (<>
    <p style={{ fontSize: 13, color: C.muted, marginBottom: 16 }}>We'll place your digital signature using Aadhaar e-Sign. Request an OTP and enter it to sign.</p>
    <button className="btn" onClick={() => { update("esignSent", true); flash("e-Sign OTP sent to your Aadhaar-registered mobile"); }} style={{ padding: "10px 16px", background: data.esignSent ? "#fff" : C.accent, border: data.esignSent ? `1px solid ${C.line}` : "none", color: data.esignSent ? C.ink : "#fff", marginBottom: 16 }}>{data.esignSent ? "Resend e-Sign OTP" : "Send e-Sign OTP"}</button>
    {data.esignSent && <Field label="e-Sign OTP" req hint="Demo: type any 4 digits." error={at && data.esignOtp.length !== 4 ? "Enter the 4-digit OTP." : ""}><input className="fld" inputMode="numeric" maxLength={4} value={data.esignOtp} onChange={(e) => update("esignOtp", e.target.value.replace(/\D/g, ""))} style={{ letterSpacing: 6, width: 130, ...errBorder(at && data.esignOtp.length !== 4) }} /></Field>}
    {at && !data.esignSent && <div className="err" style={{ marginBottom: 8 }}><AlertCircle size={12} /> Request the OTP to sign.</div>}
    <div style={{ fontSize: 12, color: C.muted, display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}><ShieldCheck size={13} /> Signed at {new Date().toLocaleDateString()} · location captured automatically.</div>
  </>);
}

function StatusView({ primary, co, joint, setJoint, coInvited, flash }) {
  const [submitted, setSubmitted] = useState(false);
  const trackState = (a) => a.status === "complete" ? ["Complete", C.good] : a.status === "in_progress" ? ["In progress", C.warn] : ["Not started", C.muted];
  const hasChange = joint.coDecision === "change" && joint.changeReq;
  const bothDone = primary.status === "complete" && co.status === "complete";
  const canSubmit = bothDone && joint.settled;
  const Track = ({ a, name }) => { const [label, color] = trackState(a);
    return (<div style={{ flex: 1, minWidth: 220, background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}><b style={{ fontSize: 14 }}>{name}</b><span style={{ fontSize: 11.5, fontWeight: 600, color, background: color + "1A", padding: "3px 9px", borderRadius: 999 }}>{label}</span></div>
      <div style={{ height: 6, borderRadius: 999, background: C.line, overflow: "hidden", marginBottom: 6 }}><div style={{ width: `${((a.step + (a.status === "complete" ? 1 : 0)) / STEPS.length) * 100}%`, height: "100%", background: color }} /></div>
      <div style={{ fontSize: 11.5, color: C.muted }}>Step {Math.min(a.step + 1, STEPS.length)} of {STEPS.length}</div></div>); };
  if (submitted) {
    return (<div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: "32px 24px", textAlign: "center" }}>
      <div style={{ width: 56, height: 56, borderRadius: 999, background: C.goodBg, display: "grid", placeItems: "center", margin: "0 auto 16px" }}><Check size={30} color={C.good} /></div>
      <h2 style={{ fontSize: 21, fontWeight: 700, margin: "0 0 8px" }}>Application submitted</h2>
      <p style={{ fontSize: 13.5, color: C.muted, maxWidth: 440, margin: "0 auto 20px", lineHeight: 1.55 }}>Both applications are in. Here's what happens next.</p>
      <div style={{ display: "flex", gap: 11, alignItems: "flex-start", textAlign: "left", maxWidth: 460, margin: "0 auto", padding: "14px 16px", background: C.soft, borderRadius: 14 }}><CalendarClock size={20} color={C.accent} style={{ flexShrink: 0, marginTop: 1 }} /><div style={{ fontSize: 13, lineHeight: 1.5 }}>The bank will <b>schedule a video KYC (V-CIP)</b> for both applicants — at <b>separate time slots</b> convenient to each of you. You'll each receive a scheduling link on your registered mobile and email.</div></div>
      <p style={{ fontSize: 11.5, color: C.muted, marginTop: 18 }}>Reference: JSA-2026-{Math.floor(Math.random() * 9000 + 1000)}</p>
    </div>);
  }
  return (<>
    <h2 style={{ fontSize: 20, fontWeight: 700, margin: "4px 0 4px" }}>Application status</h2>
    <p style={{ fontSize: 13, color: C.muted, margin: "0 0 14px" }}>Both parts must be complete and the joint decisions agreed before this can be submitted.</p>
    <div style={{ display: "flex", gap: 11, alignItems: "flex-start", padding: "12px 14px", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 14, marginBottom: 18 }}>
      <CalendarClock size={18} color={C.accent} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>Once <b>both applicants submit</b> their information, the bank will schedule a <b>video KYC (V-CIP)</b> for each applicant <b>separately</b>, at a slot convenient to them.</div>
    </div>
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 18 }}><Track a={primary} name="Primary applicant" /><Track a={coInvited ? co : { ...co, step: 0, status: "not_started" }} name={coInvited ? "Co-applicant" : "Co-applicant (not invited)"} /></div>
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: 18, marginBottom: 18 }}>
      <b style={{ fontSize: 14 }}>Joint decisions</b>
      <div style={{ marginTop: 12, fontSize: 13.5, display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${C.line}`, paddingBottom: 10 }}><span style={{ color: C.muted }}>Operating mandate</span><span style={{ fontWeight: 600 }}>{(MANDATES.find((m) => m.v === joint.mandate) || {}).t || "Not chosen"}</span></div>
      <div style={{ marginTop: 10, fontSize: 13.5, display: "flex", justifyContent: "space-between" }}><span style={{ color: C.muted }}>Status</span><span style={{ fontWeight: 600, color: joint.settled ? C.good : C.warn }}>{joint.settled ? "Agreed" : "Awaiting agreement"}</span></div>
      {hasChange && !joint.settled && (<div style={{ marginTop: 14, padding: 14, background: C.warnBg, borderRadius: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Your co-applicant requested a change</div>
        <div style={{ fontSize: 12.5, marginBottom: joint.changeNote ? 6 : 10 }}>They'd prefer <b>{(MANDATES.find((m) => m.v === joint.changeReq) || {}).t}</b> instead of {(MANDATES.find((m) => m.v === joint.mandate) || {}).t}.</div>
        {joint.changeNote && <div style={{ fontSize: 12, fontStyle: "italic", color: C.muted, marginBottom: 10 }}>“{joint.changeNote}”</div>}
        <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 10 }}>As the primary applicant, you decide.</div>
        <div style={{ display: "flex", gap: 10 }}><button className="btn" onClick={() => { setJoint((j) => ({ ...j, mandate: j.changeReq, settled: true })); flash("Updated to your co-applicant's preference"); }} style={{ flex: 1, padding: 10, background: C.accent, color: "#fff" }}>Accept their change</button><button className="btn" onClick={() => { setJoint((j) => ({ ...j, settled: true })); flash("Kept your original choice"); }} style={{ flex: 1, padding: 10, background: "#fff", border: `1px solid ${C.line}`, color: C.ink }}>Keep mine</button></div>
      </div>)}
    </div>
    <button className="btn" disabled={!canSubmit} onClick={() => { setSubmitted(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} style={{ width: "100%", padding: 14, background: canSubmit ? C.good : C.line, color: "#fff", fontSize: 15, display: "flex", justifyContent: "center", gap: 8, alignItems: "center", cursor: canSubmit ? "pointer" : "not-allowed" }}><Check size={17} /> {canSubmit ? "Submit application" : "Submit (waiting on both parts)"}</button>
    {!canSubmit && <ul style={{ fontSize: 12.5, color: C.muted, marginTop: 12, paddingLeft: 18, lineHeight: 1.7 }}>{primary.status !== "complete" && <li>Primary applicant hasn't finished their part.</li>}{(!coInvited || co.status !== "complete") && <li>Co-applicant hasn't finished their part.</li>}{!joint.settled && <li>The operating mandate isn't agreed yet.</li>}</ul>}
    <p style={{ textAlign: "center", fontSize: 11.5, color: C.muted, marginTop: 16 }}>Use the view switch above to move between the two applicants and back to this status screen.</p>
  </>);
}

/* ---------- landing page ---------- */
function Landing({ onOpenJoint }) {
  const [t, setT] = useState("");
  const flash = (m) => { setT(m); setTimeout(() => setT(""), 2400); };
  const navLink = { fontSize: 13.5, color: "#3a2a2c", fontWeight: 500, cursor: "pointer" };
  const Card = ({ title, line, onClick, featured }) => (
    <div style={{ flex: 1, minWidth: 300, background: C.accent, borderRadius: 18, padding: "24px 22px 20px", color: "#fff", position: "relative", overflow: "hidden", boxShadow: featured ? "0 14px 34px rgba(122,30,43,.30)" : "0 6px 18px rgba(122,30,43,.16)", border: featured ? "2px solid #E7B7BE" : "2px solid transparent" }}>
      {featured && <span style={{ position: "absolute", top: 16, right: 16, background: "#fff", color: C.accent, fontSize: 10.5, fontWeight: 800, letterSpacing: ".04em", padding: "3px 9px", borderRadius: 999 }}>FULLY ONLINE</span>}
      <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8, maxWidth: 210 }}>{title}</div>
      <div style={{ fontSize: 13, opacity: .92, marginBottom: 22, lineHeight: 1.5, maxWidth: 250 }}>{line}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <button onClick={onClick} style={{ background: "#fff", color: C.accent, border: "none", borderRadius: 999, padding: "9px 20px", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>Apply Now</button>
        <span style={{ fontSize: 12.5, textDecoration: "underline", cursor: "pointer", opacity: .95 }}>Know more</span>
      </div>
    </div>
  );
  return (
    <div style={{ background: "#fff", minHeight: "100vh", fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
      <nav style={{ display: "flex", alignItems: "center", gap: 18, padding: "13px 26px", borderBottom: "1px solid #eee", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ background: C.accent, color: "#fff", fontWeight: 800, fontSize: 10.5, lineHeight: 1.05, padding: "6px 7px", borderRadius: 4, textAlign: "center" }}>IDFC<br />FIRST</div>
          <span style={{ fontWeight: 700, fontSize: 14, color: C.ink }}>Bank</span>
        </div>
        <div style={{ display: "flex", gap: 18, marginLeft: 10, flexWrap: "wrap" }}>{["Personal", "Business", "Credit Card", "NRI", "The Bank"].map((l) => <span key={l} style={navLink}>{l}</span>)}</div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #ddd", borderRadius: 999, padding: "7px 14px", fontSize: 12.5, color: "#9a9a9a" }}><Search size={14} color="#aaa" /> What are you looking for…</div>
          <button style={{ background: "#6b6b76", color: "#fff", border: "none", borderRadius: 999, padding: "8px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>Locate a branch</button>
          <button style={{ background: "#fff", color: C.ink, border: "1px solid #ddd", borderRadius: 999, padding: "8px 18px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>Pay</button>
        </div>
      </nav>
      <section style={{ background: "linear-gradient(115deg,#240a0c 0%,#5e1620 55%,#7a1e2b 100%)", color: "#fff", padding: "54px 26px 72px" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto" }}>
          <h1 style={{ fontSize: 38, fontWeight: 700, margin: "0 0 14px", lineHeight: 1.12, maxWidth: 560 }}>Open your account,<br />fully online</h1>
          <p style={{ fontSize: 14.5, opacity: .9, margin: "0 0 26px", maxWidth: 520 }}>100% digital. No branch visit. Verified in minutes — on your own device, at your own time.</p>
          <div style={{ display: "flex", gap: 6 }}>{[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ width: i === 1 ? 22 : 8, height: 8, borderRadius: 999, background: i === 1 ? "#fff" : "rgba(255,255,255,.4)" }} />)}</div>
        </div>
      </section>
      <div style={{ maxWidth: 980, margin: "-36px auto 0", padding: "0 26px 64px", position: "relative" }}>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <Card title="Savings Account" line="Earn up to 6.50% p.a. interest with zero-fee everyday banking." onClick={() => flash("The Savings Account flow isn't part of this prototype — try Joint Savings Account.")} />
          <Card title="Joint Savings Account" line="Open together with a co-applicant — both verified online, no branch visit." onClick={onOpenJoint} featured />
        </div>
        <p style={{ fontSize: 12, color: "#999", marginTop: 22, textAlign: "center" }}>Prototype · Select <b style={{ color: C.accent }}>Joint Savings Account → Apply Now</b> to open the application flow.</p>
      </div>
      {t && <div style={{ position: "fixed", bottom: 22, left: "50%", transform: "translateX(-50%)", background: C.ink, color: "#fff", padding: "10px 18px", borderRadius: 999, fontSize: 13, zIndex: 50, boxShadow: "0 8px 24px rgba(0,0,0,.18)" }}>{t}</div>}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("landing");
  return screen === "wizard"
    ? <JointAccountWizard onHome={() => setScreen("landing")} />
    : <Landing onOpenJoint={() => setScreen("wizard")} />;
}
