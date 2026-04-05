"use client";

import React from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import { CheckCircle, XCircle, Info, X } from "lucide-react";

export default function ToastContainer() {
  const { toasts, removeToast } = useDashboard();

  if (toasts.length === 0) return null;

  const icons = {
    success: <CheckCircle size={16} className="text-emerald-400" />,
    error: <XCircle size={16} className="text-red-400" />,
    info: <Info size={16} className="text-cyan-400" />,
  };

  const borderColors = {
    success: "rgba(16, 185, 129, 0.3)",
    error: "rgba(239, 68, 68, 0.3)",
    info: "rgba(6, 182, 212, 0.3)",
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className="toast-enter flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl min-w-64"
          style={{
            background: "var(--bg-card)",
            border: `1px solid ${borderColors[toast.type]}`,
          }}
        >
          {icons[toast.type]}
          <span className="text-sm flex-1" style={{ color: "var(--text-primary)" }}>{toast.message}</span>
          <button onClick={() => removeToast(toast.id)} style={{ color: "var(--text-muted)" }}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
