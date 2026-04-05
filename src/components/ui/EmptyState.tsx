"use client";

import React from "react";
import { Database } from "lucide-react";

export default function EmptyState({ message = "No data available. Upload CSV files to begin." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4">
      <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6"
        style={{ background: "rgba(139, 92, 246, 0.1)" }}>
        <Database size={36} style={{ color: "#8B5CF6" }} />
      </div>
      <p className="text-sm text-center max-w-md" style={{ color: "var(--text-secondary)" }}>
        {message}
      </p>
    </div>
  );
}
