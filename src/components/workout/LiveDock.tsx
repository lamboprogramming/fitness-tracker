"use client";

// The live dock (owner, Dec 15, from the Google Maps driving bar): while you're in a workout, one dark bar sits at the
// bottom in place of the tabs. Giddit on the left (only when he's on), the workout clock in the middle with sets and
// time left under it, and one ⋯ on the right that holds every option: Save, Timer, Add a part, Finish later,
// Can't finish, End workout. Tap the clock to pause or resume. Rest counts down in a chip just above the bar.
import { useEffect } from "react";
import { ActionMenu, MI } from "../ActionMenu";
import { Sparkle, openAssistant } from "../Assistant";
import { PauseIcon, PlayIcon } from "../Icons";
import { TimerIcon } from "./ExtrasCard";

export function LiveDock({ giddit, paused, waiting, clock, line, allDone, saved, name, onToggle, onStartClock, onSave, onTimer, onAddPart, onLater, onStop, onEnd }: {
  giddit: boolean; paused: boolean; waiting: boolean; clock: string; line: string; allDone: boolean; saved: boolean; name: string;
  onToggle: () => void; onStartClock: () => void; onSave: () => unknown; onTimer: () => void; onAddPart: () => void;
  onLater: () => void; onStop: () => void; onEnd: () => void;
}) {
  // The dock takes the tabs' place on this page only; leaving the page brings the tabs (and the Live pill) back.
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.livedock = "1";
    // The rest chip / confirm card above the dock: its height lifts toasts and Undo so nothing sits on top of it.
    const bar = document.querySelector<HTMLElement>(".bottombar.over-dock");
    const ro = bar ? new ResizeObserver(() => html.style.setProperty("--bar-h", `${bar.offsetHeight}px`)) : null;
    if (bar) ro!.observe(bar);
    return () => { delete html.dataset.livedock; html.style.removeProperty("--bar-h"); ro?.disconnect(); };
  }, []);
  return (
    <nav className={`live-dock ${paused ? "paused" : ""} ${giddit ? "" : "solo"}`} aria-label="Workout controls">
      {giddit && (
        <button className="ld-gid" aria-label="Talk to Giddit" aria-haspopup="dialog" onClick={() => openAssistant(undefined, true)}>
          <Sparkle size={24} />
        </button>
      )}
      {waiting ? (
        <button className="ld-mid ld-start" onClick={onStartClock}>
          <span className="ld-clock"><PlayIcon size={18} />Start clock</span>
          <span className="ld-line">Warm up first, then start</span>
        </button>
      ) : (
        <button className="ld-mid" onClick={onToggle} aria-label={paused ? "Resume workout" : "Pause workout"}>
          <span className="ld-clock num">
            {clock}
            <span className="ld-pp" aria-hidden>{paused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}</span>
          </span>
          <span className="ld-line">{paused ? "Paused · tap to go on" : line}</span>
        </button>
      )}
      <span className={`ld-more ${allDone ? "done" : ""}`}>
        <ActionMenu label={name} lift={20}
          top={[
            { icon: MI.bookmark(saved), label: saved ? "Saved" : "Save", on: saved, onClick: onSave },
            { icon: <TimerIcon size={22} />, label: "Timer", close: true, onClick: onTimer },
            { icon: MI.add, label: "Add a part", close: true, onClick: onAddPart },
          ]}
          groups={[[
            { icon: <PauseIcon size={20} />, label: "Finish later", sub: "Pause and pick up where you left off", onClick: onLater },
            { icon: <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="9" /><rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" stroke="none" /></svg>, label: "Can't finish", sub: "Save what you did and stop here", onClick: onStop },
            { icon: <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>, label: "End workout", sub: allDone ? "Every set done. Save it." : "Save it as done", onClick: onEnd },
          ]]} />
      </span>
    </nav>
  );
}
