"use client";

// Git, the GIDDIT Trainer (Dec 12): one "Ask GIDDIT Trainer" pill bottom-right on every tab screen and on the workout screen
// (also mid-workout), opening a clean chat drawer. New people get a one-time hint that he's there to help. He builds
// workouts and plans of up to 6 months, changes the workout in progress, makes meal plans and logs things.
import { todayKey } from "@/lib/dates";
import { QuickLog } from "./food/QuickLog";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  PLACES, applyEdits, ask, buildChatPlan, changeMove, editLine, liveOf, planRoutine, planWorkout, removeMove, saveLog, swapSame,
  type AiMeals, type ChatMsg, type ChatPlan,
} from "@/lib/assistant";
import { exerciseById } from "@/lib/coach";
import { encodeLink } from "@/lib/share";
import { uid, update } from "@/lib/store";
import type { Data, SentPlan } from "@/lib/types";
import { getRecognition, type Recognition } from "./MicButton";
import { XIcon } from "./Icons";
import { ProgramCard } from "./ProgramCard";

export const Sparkle = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M10 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7z" fill="#B8F227" />
    <path d="M18.5 13.5c.25 2.2 1.1 3.05 3.3 3.3-2.2.25-3.05 1.1-3.3 3.3-.25-2.2-1.1-3.05-3.3-3.3 2.2-.25 3.05-1.1 3.3-3.3z" fill="#B8F227" />
  </svg>
);

/** Opens the assistant from anywhere (e.g. Journal's "+ Log via AI Chat"). */
export const openAssistant = (text?: string, listen = false, send = false) => window.dispatchEvent(new CustomEvent("giddit:assistant", { detail: { text, listen, send } }));

const INTRO = "giddit:git-intro";

export function Assistant({ d, fab = true }: { d: Data; fab?: boolean }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [listen, setListen] = useState(false);
  const [auto, setAuto] = useState<string | null>(null); // a message to send as soon as the drawer opens (Home goals card)
  useEffect(() => {
    const on = (e: Event) => { const det = (e as CustomEvent<{ text?: string; listen?: boolean; send?: boolean }>).detail; setListen(!!det?.listen); setOpen(true); if (det?.send && det.text) setAuto(det.text); else if (det?.text) setDraft(det.text); };
    window.addEventListener("giddit:assistant", on);
    // ?ask=<text> opens it too (old Pick for me / Build my week links land here).
    const q = new URLSearchParams(window.location.search).get("ask");
    if (q !== null) {
      setOpen(true);
      if (q) setDraft(q);
      const u = new URL(window.location.href); u.searchParams.delete("ask"); window.history.replaceState(null, "", u.toString());
    }
    return () => window.removeEventListener("giddit:assistant", on);
  }, []);
  // First visits (owner, Dec 12): a quiet one-time note that the trainer is here, until they tap it or Got it.
  const [intro, setIntro] = useState(false);
  useEffect(() => { try { setIntro(!!d.profile && !localStorage.getItem(INTRO)); } catch { /* private mode */ } }, [d.profile]);
  const seen = () => { setIntro(false); try { localStorage.setItem(INTRO, "1"); } catch { /* private mode */ } };
  useEffect(() => { if (open && intro) seen(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open]);
  if (!fab) return open ? <Drawer d={d} draft={draft} setDraft={setDraft} autoListen={listen} auto={auto} onAuto={() => setAuto(null)} onClose={() => setOpen(false)} /> : null;
  return (
    <>
      {intro && !open && (
        <div className="git-intro" role="note">
          <b>Hi, I&apos;m your GIDDIT Trainer.</b>
          <span>Stuck, or not sure where to start? Tap Ask GIDDIT Trainer and just say it. I can:</span>
          <ul className="git-caps">
            <li>Build a workout, or a plan for months or years</li>
            <li>Swap a move in the middle of a workout</li>
            <li>Make a meal plan with real food numbers</li>
            <li>Log food, water and weight by talking</li>
            <li>Take you anywhere in the app</li>
          </ul>
          <button className="link small" onClick={seen}>Got it</button>
        </div>
      )}
      {/* Ask GIDDIT Trainer (owner, Dec 12): the trainer is always one tap away; the mic half starts talking straight away. */}
      <div className="ai-fab" onClick={seen}>
        <button className="ai-fab-main" aria-label="Ask the GIDDIT Trainer" aria-haspopup="dialog" onClick={() => { setListen(false); setOpen(true); }}><Sparkle size={18} /><b>Ask GIDDIT Trainer</b></button>
        <button className="ai-fab-mic" aria-label="Talk to the GIDDIT Trainer" onClick={() => { setListen(true); setOpen(true); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
        </button>
      </div>
      {open && <Drawer d={d} draft={draft} setDraft={setDraft} autoListen={listen} auto={auto} onAuto={() => setAuto(null)} onClose={() => setOpen(false)} />}
    </>
  );
}

// Kept for the session, so closing and reopening the drawer doesn't lose the conversation.
let session: ChatMsg[] = [];

function Drawer({ d, draft, setDraft, onClose, autoListen, auto, onAuto }: { d: Data; draft: string; setDraft: (s: string) => void; onClose: () => void; autoListen?: boolean; auto?: string | null; onAuto?: () => void }) {
  const [plus, setPlus] = useState(false);
  const router = useRouter();
  const [msgs, setMsgs] = useState<ChatMsg[]>(session);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { session = msgs; end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; rec.current?.stop(); };
  }, [onClose]);

  const patch = (id: string, fn: (m: ChatMsg) => ChatMsg) => setMsgs((ms) => ms.map((m) => (m.id === id ? fn(m) : m)));

  const send = async (text = draft) => {
    const t = text.trim();
    if (!t || busy) return;
    setDraft("");
    const mine: ChatMsg = { id: uid(), role: "user", text: t };
    const next = [...msgs, mine];
    setMsgs(next);
    setBusy(true);
    const a = await ask(d, next);
    setBusy(false);
    const reply: ChatMsg = { id: uid(), role: "assistant", text: a.reply };
    if (a.workout) reply.plan = buildChatPlan(d, a.workout);
    if (a.meals && a.meals.meals.length) reply.meals = a.meals;
    if (a.log && (a.log.meals.length || a.log.waterOz || a.log.weightLb || a.log.note)) reply.log = a.log;
    if (a.person) reply.person = a.person;
    if (a.go && PLACES[a.go]) reply.go = a.go;
    if (a.program && a.program.phases.length) reply.program = a.program;
    const live = liveOf(d);
    if (a.edits && a.edits.length && live) reply.edits = { list: a.edits, workoutId: live.id };
    setMsgs((ms) => [...ms, reply]);
  };  useEffect(() => { if (auto) { onAuto?.(); void send(auto); } }, [auto]); // eslint-disable-line react-hooks/exhaustive-deps


  const mic = () => {
    if (listening) { rec.current?.stop(); return; }
    const R = getRecognition();
    if (!R) { setDraft(draft || ""); return; }
    const r = new R();
    r.lang = navigator.language || "en-US";
    r.continuous = false;
    r.interimResults = false;
    let heard = "";
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) heard += ` ${e.results[i][0].transcript}`; };
    r.onend = () => { setListening(false); if (heard.trim()) void send(heard.trim()); };
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  // Opened from the mic: start listening right away (once).
  const started = useRef(false);
  useEffect(() => { if (autoListen && !started.current) { started.current = true; mic(); } });

  return (
    <div className="ai-back" onClick={onClose}>
      <section className="ai-drawer" role="dialog" aria-modal="true" aria-label="the GIDDIT Trainer" onClick={(e) => e.stopPropagation()}>
        <header className="ai-head">
          <span className="ai-mark" aria-hidden><Sparkle size={18} /></span>
          <span className="grow ai-name"><b>GIDDIT Trainer</b></span>
          {msgs.length > 0 && <button className="link small" onClick={() => setMsgs([])}>New chat</button>}
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </header>
        {/* Chat like a messaging app (owner, Dec 12): just the conversation, one rounded box at the bottom
            with + (quick asks), mic and send. */}
        <div className="ai-scroll">
          {msgs.length === 0 && (
            <div className="ai-hello">
              <span className="ai-mark lg" aria-hidden><Sparkle size={26} /></span>
              <b>{d.profile?.firstName ? `Hey ${d.profile.firstName}, what are we working on?` : "What are we working on today?"}</b>
              <span className="small muted">Workouts, plans, food, or anything in the app. Type it or tap the mic.</span>
            </div>
          )}
          {msgs.map((m) => (
            <div key={m.id} className={`ai-msg ${m.role}`}>
              {m.text && <div className={`ai-bubble ${m.role === "user" ? "me" : "bot"}`}>{m.text}</div>}
              {m.plan && <PlanCard d={d} p={m.plan} onChange={(p) => patch(m.id, (x) => ({ ...x, plan: p }))} onClose={onClose} />}
              {m.meals && <MealsCard m={m.meals} />}
              {m.log && <LogCard msg={m} onSave={() => { saveLog({ ...m.log!, meals: [] }); patch(m.id, (x) => ({ ...x, log: { ...x.log!, saved: true } })); }} />}
              {m.program && <ProgramCard d={d} p={m.program} startedId={m.program.startedId} onStarted={(id) => patch(m.id, (x) => ({ ...x, program: { ...x.program!, startedId: id } }))} onDone={onClose} />}
              {m.edits && <EditsCard d={d} e={m.edits} onDone={(done) => patch(m.id, (x) => ({ ...x, edits: { ...x.edits!, done } }))} />}
              {m.go && PLACES[m.go] && <button className="btn small primary ai-go" onClick={() => { onClose(); router.push(PLACES[m.go!].href); }}>Open {PLACES[m.go].name} ›</button>}
              {m.person && <PersonCard msg={m} d={d} onSaved={(id) => patch(m.id, (x) => ({ ...x, sharedId: id }))} />}
            </div>
          ))}
          {busy && <div className="ai-bubble bot ai-typing" aria-label="Thinking"><i /><i /><i /></div>}
          <div ref={end} />
        </div>
        {plus && (
          <div className="ai-plus" role="menu">
            {liveOf(d) ? <LiveChips onSend={(t) => { setPlus(false); void send(t); }} /> : <QuickPick onSend={(t) => { setPlus(false); void send(t); }} />}
          </div>
        )}
        <form className="ai-compose" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <textarea className="ai-field" rows={1} placeholder="Ask GIDDIT Trainer" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Ask GIDDIT Trainer"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} autoFocus />
          <div className="ai-row">
            <button type="button" className={`ai-round ${plus ? "on" : ""}`} aria-label={plus ? "Close quick asks" : "Quick asks"} aria-expanded={plus} onClick={() => setPlus(!plus)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d={plus ? "M6 6l12 12M18 6L6 18" : "M12 5v14M5 12h14"} /></svg>
            </button>
            <span className="grow" />
            <button type="button" className={`ai-round ${listening ? "on" : ""}`} aria-label={listening ? "Stop listening" : "Speak"} aria-pressed={listening} onClick={mic}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
            </button>
            <button type="submit" className="ai-round send" aria-label="Send" disabled={!draft.trim() || busy}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M6 11l6-6 6 6" /></svg>
            </button>
          </div>
        </form>
        <span className="ai-note">Fitness and food guidance, not medical advice. Food numbers come from USDA and Open Food Facts.</span>
      </section>
    </div>
  );
}

/** Pick for me, folded in (owner, Dec 12): two taps (what and how long) and the GIDDIT Trainer builds it; no typing needed.
 *  Plus the other common asks as one-tap chips. */
const QP_PARTS = ["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core", "Full body"];
function QuickPick({ onSend }: { onSend: (t: string) => void }) {
  const [parts, setParts] = useState<string[]>([]);
  const [min, setMin] = useState(30);
  const flip = (p: string) => setParts((ps) => (ps.includes(p) ? ps.filter((x) => x !== p) : [...ps, p]));
  return (
    <div className="ai-quick">
      <span className="label">Quick workout</span>
      <div className="ai-chips">{QP_PARTS.map((p) => <button key={p} className={`chip ${parts.includes(p) ? "on" : ""}`} aria-pressed={parts.includes(p)} onClick={() => flip(p)}>{p}</button>)}</div>
      <div className="ai-chips">{[20, 30, 45, 60].map((m) => <button key={m} className={`chip ${min === m ? "on" : ""}`} aria-pressed={min === m} onClick={() => setMin(m)}>{m} min</button>)}</div>
      <button className="btn primary block" disabled={!parts.length} onClick={() => onSend(`Build me a ${min} min ${parts.join(" & ").toLowerCase()} workout`)}>
        {parts.length ? `Build my ${min}-min ${parts.join(" & ").toLowerCase()} workout` : "Pick what to work on"}
      </button>
      <span className="label" style={{ marginTop: 6 }}>Or ask</span>
      <div className="ai-chips">
        {["Plan my week of workouts", "I don't know where to start", "Make me a 5-day meal plan", "What should I eat after training?"].map((t) => <button key={t} className="chip" onClick={() => onSend(t)}>{t}</button>)}
      </div>
    </div>
  );
}

/** Mid-workout (owner, Dec 12): the common changes, one tap each. */
function LiveChips({ onSend }: { onSend: (t: string) => void }) {
  return (
    <div className="ai-quick">
      <span className="label">Change this workout</span>
      <div className="ai-chips">
        {["Swap the move I'm on", "This hurts, give me something easier", "Make the rest of it shorter", "Add a core finisher", "Go heavier with fewer reps"].map((t) => <button key={t} className="chip" onClick={() => onSend(t)}>{t}</button>)}
      </div>
    </div>
  );
}

/** Changes to the workout in progress: listed in words, made with one tap. Finished sets are never touched. */
function EditsCard({ d, e, onDone }: { d: Data; e: NonNullable<ChatMsg["edits"]>; onDone: (done: string[]) => void }) {
  if (e.done) return <div className="ai-card"><b>Done ✓</b><ul className="ai-caps">{(e.done.length ? e.done : ["Nothing matched in this workout"]).map((t) => <li key={t}>{t}</li>)}</ul></div>;
  return (
    <div className="ai-card">
      <b>Change this workout</b>
      <ul className="ai-caps">{e.list.map((x, i) => <li key={i}>{editLine(x)}</li>)}</ul>
      <button className="btn small primary" onClick={() => onDone(applyEdits(d, e.workoutId, e.list))}>Make the changes</button>
    </div>
  );
}

/** A long plan (up to 6 months): its phases, then Put it on my calendar. Every day becomes a normal planned workout,
 *  so each one can be changed, swapped or skipped like any other. */
/** A built workout: every move has Swap <part>, Change exercise and Remove; then Start now or Save to routines. */
function PlanCard({ d, p, onChange, onClose }: { d: Data; p: ChatPlan; onChange: (p: ChatPlan) => void; onClose: () => void }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const mins = Math.round(p.items.reduce((t, it) => t + it.sets * ((it.timed ? it.reps : it.reps * 4) + 75) + 30, 0) / 60);
  const start = () => {
    const w = planWorkout(d, p, "in_progress");
    update((x) => { x.workouts[w.id] = w; });
    onClose();
    router.push(`/workout/${w.id}`);
  };
  const save = () => { const r = planRoutine(d, p); update((x) => { x.routines[r.id] = r; }); setSaved(true); };
  // Edit first (Dec 12): put it on today as a planned workout you can change move by move before starting.
  const edit = () => {
    const w = planWorkout(d, p, "planned");
    update((x) => { x.workouts[w.id] = w; });
    onClose();
    router.push(`/workout/${w.id}`);
  };
  return (
    <div className="ai-card">
      <div className="between"><b>{p.name}</b><span className="small muted num">{p.items.length} moves · ~{mins} min</span></div>
      {p.items.map((it, i) => {
        const e = exerciseById(it.exId);
        return (
          <div key={`${it.exId}-${i}`} className="ai-ex">
            <div className="between" style={{ alignItems: "flex-start" }}>
              <span><b style={{ display: "block" }}>{e.name}</b><span className="small muted num">{e.body_part} · {it.sets} × {it.timed ? `${it.reps}s` : it.reps}{it.weight ? ` · ${it.weight} lb` : ""}</span></span>
            </div>
            <div className="ai-ex-btns">
              <button onClick={() => onChange(swapSame(d, p, i))}>Swap {e.body_part === "Full body" ? "move" : e.body_part}</button>
              <button onClick={() => onChange(changeMove(d, p, i))}>Change exercise</button>
              <button className="danger" onClick={() => onChange(removeMove(p, i))}>Remove</button>
            </div>
          </div>
        );
      })}
      <div className="row" style={{ gap: 8 }}>
        <button className="btn small grow" onClick={edit} disabled={!p.items.length}>Edit first</button>
        <button className="btn small grow" onClick={save} disabled={saved || !p.items.length}>{saved ? "Saved ✓" : "Save"}</button>
        <button className="btn small primary grow" onClick={start} disabled={!p.items.length}>Start now</button>
      </div>
    </div>
  );
}

function MealsCard({ m }: { m: AiMeals }) {
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const [logging, setLogging] = useState(false);
  return (
    <div className="ai-card">
      <b>{m.days}-day meal prep</b>
      {m.meals.map((x, i) => (
        <div key={i} className="ai-meal"><span className="label">{x.label}</span><span>{x.items}</span><span className="small muted num">~{x.kcal} kcal · {x.protein}g P (estimate)</span></div>
      ))}
      {m.shopping.length > 0 && (
        <details className="ai-shop">
          <summary><b>Shopping list</b></summary>
          {m.shopping.map((s) => <div key={s.aisle}><span className="label">{s.aisle}</span><ul>{s.items.map((it) => <li key={it}>{it}</li>)}</ul></div>)}
        </details>
      )}
      <button className="btn small primary" disabled={added} onClick={() => { update((x) => { x.mealPlan = { createdAt: Date.now(), days: m.days, name: `${m.days}-day meal prep`, meals: m.meals, shopping: m.shopping, by: "ai" }; }); setAdded(true); }}>{added ? "Saved ✓" : "Use as My Meal Plan"}</button>
      {added && <button className="btn small" onClick={() => router.push("/food/plan?check=1")}>Check the real numbers &amp; edit it</button>}
      <button className="btn small" onClick={() => setLogging(true)}>Log a day of it to today</button>
      {logging && <QuickLog date={todayKey()} initialText={m.meals.map((x) => x.items.replace(/\s\+\s/g, ", ")).join(", ")} onClose={() => setLogging(false)} />}
    </div>
  );
}

function LogCard({ msg, onSave }: { msg: ChatMsg; onSave: () => void }) {
  // Food numbers always come from the food databases, never from Git's own guess (owner, Dec 12): the foods open in
  // the log sheet, which fills them in from USDA / Open Food Facts for you to check.
  const l = msg.log!;
  const [check, setCheck] = useState(false);
  const other = [l.waterOz ? `Water +${l.waterOz} oz` : "", l.weightLb ? `Scale ${l.weightLb} lb` : "", l.note ? `Note: ${l.note}` : ""].filter(Boolean);
  return (
    <div className="ai-card">
      <b>Log to today</b>
      {l.meals.length > 0 && (
        <>
          <ul className="ai-caps">{l.meals.map((m) => <li key={m.text}>{m.text}</li>)}</ul>
          <button className="btn small primary" onClick={() => setCheck(true)}>Fill in real numbers &amp; log</button>
        </>
      )}
      {other.length > 0 && (
        <>
          <ul className="ai-caps">{other.map((t) => <li key={t}>{t}</li>)}</ul>
          <button className="btn small" onClick={onSave} disabled={l.saved}>{l.saved ? "Logged ✓" : "Save"}</button>
        </>
      )}
      {check && <QuickLog date={todayKey()} initialText={l.meals.map((m) => m.text).join(", ")} onClose={() => setCheck(false)} />}
    </div>
  );
}

/** A plan for someone else: save it under Workouts → Sent & Shared and get a Guided Answers link. */
function PersonCard({ msg, d, onSaved }: { msg: ChatMsg; d: Data; onSaved: (id: string) => void }) {
  const p = msg.person!;
  const [link, setLink] = useState("");
  const save = async () => {
    const w = msg.plan ? planWorkout(d, msg.plan, "planned") : null;
    const plan: SentPlan = {
      id: uid(), name: p.name, summary: p.summary, createdAt: Date.now(), weightLb: p.weightLb || undefined, goalLb: p.goalLb || undefined,
      diet: p.diet || undefined, limits: p.limits || undefined,
      workout: w ? { name: w.name, blocks: w.blocks } : undefined, meals: msg.meals?.meals,
    };
    update((x) => { x.sentPlans = [plan, ...(x.sentPlans ?? [])]; });
    onSaved(plan.id);
    const url = guidedUrl(plan, d.profile?.firstName);
    setLink(url);
    try { if (navigator.share) await navigator.share({ title: `${p.name}'s plan`, url }); else await navigator.clipboard.writeText(url); } catch { /* closed */ }
  };
  return (
    <div className="ai-card">
      <b>For {p.name}</b>
      <span className="small muted">{p.summary}{p.limits ? ` · Careful: ${p.limits}` : ""}</span>
      {msg.sharedId
        ? <span className="small accent" style={{ wordBreak: "break-all" }}>Saved to Workouts → Sent &amp; Shared ✓{link ? ` Link: ${link}` : ""}</span>
        : <button className="btn small primary" onClick={save}>Save &amp; share Guided Answers link</button>}
    </div>
  );
}

export function guidedUrl(p: SentPlan, from?: string) {
  const ex = (p.workout?.blocks ?? []).flatMap((b) => b.exercises.map((e) => [e.name, e.sets.length, e.sets[0]?.target ?? 10, e.sets[0]?.weight ?? "", e.kind === "timed" ? 1 : 0] as const));
  const payload = { v: 1, t: "g", n: p.name, s: p.summary, f: from, w: p.workout?.name, x: ex, m: (p.meals ?? []).map((m) => [m.label, m.items, m.kcal, m.protein]) };
  return `${window.location.origin}/guided#${encodeLink(payload)}`;
}
