import { useEffect, useState } from "react";

interface Props {
  targetDate: string | null;
  pendingText: string;
  labels: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeLeft(target: number): TimeLeft {
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function ContadorCuentaAtras({ targetDate, pendingText, labels }: Props) {
  const targetMs = targetDate ? new Date(targetDate).getTime() : null;
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(targetMs ? getTimeLeft(targetMs) : null);

  useEffect(() => {
    if (!targetMs) return;
    const id = setInterval(() => setTimeLeft(getTimeLeft(targetMs)), 1000);
    return () => clearInterval(id);
  }, [targetMs]);

  if (!targetMs || !timeLeft) {
    return (
      <p className="text-sm tracking-wider uppercase text-ink-soft" role="status">
        {pendingText}
      </p>
    );
  }

  const units: Array<[number, string]> = [
    [timeLeft.days, labels.days],
    [timeLeft.hours, labels.hours],
    [timeLeft.minutes, labels.minutes],
    [timeLeft.seconds, labels.seconds],
  ];

  return (
    <div className="flex justify-center gap-3" role="timer" aria-label={pendingText}>
      {units.map(([value, label]) => (
        <div key={label} className="bg-surface border border-line px-4 py-3 min-w-[4.5rem] text-center">
          <span className="block font-display text-2xl text-accent tabular-nums">
            {String(value).padStart(2, "0")}
          </span>
          <span className="block text-[10px] tracking-wider uppercase text-ink-soft mt-1">{label}</span>
        </div>
      ))}
    </div>
  );
}
