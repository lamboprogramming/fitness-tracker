"use client";

// The live bar (owner, Dec 16): everything for the workout in ONE compact bar at the top, out of the way, so the
// screen is free to see your sets. The clock with sets and time left (tap = pause / resume; "Start clock" while
// warming up), ‹ › to go to the previous or next part, and one ⋯ that holds every option: Save, Timer, Add a part,
// Finish later, Can't finish, End workout. No bar at the bottom (it was "all over the place"). Giddit stays in the
// middle of the tab bar.
import { ActionMenu, MI } from "../ActionMenu";
import { PauseIcon, PlayIcon } from "../Icons";
import { TimerIcon } from "./ExtrasCard";

export function LiveDock({ paused, waiting, clock, line, allDone, saved, name, onPrev, onNext, onToggle, onStartClock, onSave, onTimer, onAddPart, onLater, onStop, onEnd }: {
  paused: boolean; waiting: boolean; clock: string; line: string; allDone: boolean; saved: boolean; name: string;
  onPrev: (() => void) | null; onNext: (() => void) | null;
  onToggle: () => void; onStartClock: () => void; onSave: () => unknown; onTimer: () => void; onAddPart: () => void;
  onLater: () => void; onStop: () => void; onEnd: () => void;
}) {
  return (
    <div className={`live-top ${paused ? "paused" : ""}`} role="group" aria-label="Workout controls">
      {waiting ? (
        <button className="lt-clock lt-start" onClick={onStartClock}>
          <b><PlayIcon size={16} /> Start clock</b>
          <small>Warm up first, then start</small>
        </button>
      ) : (
        <button className="lt-clock" onClick={onToggle} aria-label={paused ? "Resume workout" : "Pause workout"}>
          <b className="num">{clock}<span className="lt-pp" aria-hidden>{paused ? <PlayIcon size={12} /> : <PauseIcon size={12} />}</span></b>
          <small>{paused ? "Paused · tap to go on" : line}</small>
        </button>
      )}
      <span className="lt-nav">
        <button className="lt-sq" aria-label="Previous part" disabled={!onPrev} onClick={() => onPrev?.()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button className="lt-sq" aria-label="Next part" disabled={!onNext} onClick={() => onNext?.()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </span>
      <span className={`lt-more ${allDone ? "done" : ""}`}>
        <ActionMenu label={name}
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
    </div>
  );
}
