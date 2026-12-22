"use client";

import type { ReactNode } from "react";

type Props = {
  title: string;
  hint?: string;
  icon: ReactNode;
  onClick: () => void;
  action?: boolean;
};

export default function SenfDashCard({ title, hint, icon, onClick, action }: Props) {
  return (
    <button type="button" className={action ? "senf-action-card" : "senf-dash-card"} onClick={onClick}>
      <span className="senf-dash-icon">{icon}</span>
      <span className="senf-dash-copy">
        <strong>{title}</strong>
        {hint ? <small>{hint}</small> : null}
      </span>
      <span className="senf-dash-go">‹</span>
    </button>
  );
}
