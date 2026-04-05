"use client";

import React, { useState, useCallback, useRef } from "react";
import { useDashboard } from "@/contexts/DashboardContext";
import { Upload, AlertTriangle, Sparkles, ArrowRight, FileText, Check } from "lucide-react";
import { generateSampleCSV1, generateSampleCSV2, generateSampleCSV3, generateSampleCSV4 } from "@/lib/sample-data";

interface CsvSlot {
  label: string;
  description: string;
  key: "csv1" | "csv2" | "csv3" | "csv4";
}

const CSV_SLOTS: CsvSlot[] = [
  { label: "CSV 1 — Detection Data (Month 1)", description: "EDR detections for the oldest month", key: "csv1" },
  { label: "CSV 2 — Detection Data (Month 2 & 3)", description: "EDR detections for middle + scope months", key: "csv2" },
  { label: "CSV 3 — Infrastructure Assets", description: "Asset inventory from infrastructure team", key: "csv3" },
  { label: "CSV 4 — EDR Endpoint/Agent Data", description: "Current endpoint snapshot from EDR console", key: "csv4" },
];

interface FileState {
  file: File | null;
  content: string;
  rows: number;
  uploaded: boolean;
  error: string;
}

export default function UploadPage() {
  const { loadCSVData, setCurrentPage, addToast } = useDashboard();
  const [files, setFiles] = useState<Record<string, FileState>>({
    csv1: { file: null, content: "", rows: 0, uploaded: false, error: "" },
    csv2: { file: null, content: "", rows: 0, uploaded: false, error: "" },
    csv3: { file: null, content: "", rows: 0, uploaded: false, error: "" },
    csv4: { file: null, content: "", rows: 0, uploaded: false, error: "" },
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFile = useCallback(async (key: string, file: File) => {
    try {
      const content = await file.text();
      const rows = content.split("\n").filter(l => l.trim()).length - 1;
      setFiles(prev => ({
        ...prev,
        [key]: { file, content, rows, uploaded: true, error: "" },
      }));
      addToast(`${file.name} uploaded — ${rows} rows detected`, "success");
    } catch {
      setFiles(prev => ({ ...prev, [key]: { ...prev[key], error: "Failed to read file" } }));
      addToast(`Failed to read file`, "error");
    }
  }, [addToast]);

  const handleDrop = useCallback((key: string) => (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".csv")) handleFile(key, file);
  }, [handleFile]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };

  const handleGenerateSample = async () => {
    setIsGenerating(true);
    setTimeout(() => {
      try {
        const csv1Content = generateSampleCSV1();
        const csv2Content = generateSampleCSV2();
        const csv3Content = generateSampleCSV3();
        const csv4Content = generateSampleCSV4();

        setFiles({
          csv1: { file: null, content: csv1Content, rows: csv1Content.split("\n").length - 1, uploaded: true, error: "" },
          csv2: { file: null, content: csv2Content, rows: csv2Content.split("\n").length - 1, uploaded: true, error: "" },
          csv3: { file: null, content: csv3Content, rows: csv3Content.split("\n").length - 1, uploaded: true, error: "" },
          csv4: { file: null, content: csv4Content, rows: csv4Content.split("\n").length - 1, uploaded: true, error: "" },
        });
        addToast("Sample data generated successfully!", "success");
      } catch (err) {
        addToast("Failed to generate sample data", "error");
      }
      setIsGenerating(false);
    }, 100);
  };

  const handleProcess = () => {
    const allUploaded = Object.values(files).every(f => f.uploaded);
    if (!allUploaded) {
      addToast("Please upload all 4 CSV files first", "error");
      return;
    }
    setIsProcessing(true);
    setTimeout(() => {
      loadCSVData(files.csv1.content, files.csv2.content, files.csv3.content, files.csv4.content);
      addToast("Data processed! Opening dashboard...", "success");
      setTimeout(() => setCurrentPage("overview"), 500);
      setIsProcessing(false);
    }, 300);
  };

  const allUploaded = Object.values(files).every(f => f.uploaded);
  const uploadedCount = Object.values(files).filter(f => f.uploaded).length;
  const progressPercent = (uploadedCount / 4) * 100;

  // Derive booleans explicitly so disabled is always a strict boolean (fixes SSR hydration mismatch)
  const isProcessBtnDisabled = Boolean(!allUploaded || isProcessing);
  const isGenerateBtnDisabled = Boolean(isGenerating);

  return (
    <div style={{ marginLeft: "var(--sidebar-width)", padding: "24px 28px", width: "calc(100% - var(--sidebar-width))", boxSizing: "border-box", minHeight: "100vh" }}>
      <div style={{ maxWidth: "900px" }}>
      {/* Page Intro */}
      <h1 style={{ fontSize: "22px", fontWeight: 700, color: "#FFFFFF", marginBottom: "8px" }}>Upload Data Sources</h1>
      <p style={{ fontSize: "13px", color: "#8A9BB0", maxWidth: "560px", marginBottom: "20px" }}>
        Upload your 4 CSV files to populate the dashboard. All processing happens locally in your browser.
      </p>

      {/* Upload Progress */}
      <div style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
          <span style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.08em", color: "#8A9BB0" }}>
            Upload Progress
          </span>
          <span style={{ fontSize: "12px", color: "#8A9BB0" }}>
            <strong style={{ color: "#FFFFFF" }}>{uploadedCount}</strong> / 4 Files Ready
          </span>
        </div>
        <div style={{ height: "4px", borderRadius: "2px", background: "var(--border-subtle)", width: "100%", overflow: "hidden" }}>
          <div 
            style={{ 
              height: "100%", 
              width: `${progressPercent}%`, 
              background: "var(--color-accent)",
              transition: "width 0.3s ease-out"
            }}
          />
        </div>
      </div>

      {/* 2x2 Card Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        {CSV_SLOTS.map(slot => {
          const state = files[slot.key];
          return (
            <div 
              key={slot.key}
              onDrop={handleDrop(slot.key)}
              onDragOver={handleDragOver}
              onClick={() => fileInputRefs.current[slot.key]?.click()}
              className="group"
              style={{
                background: "var(--bg-surface)",
                border: `1px dashed ${state.uploaded ? "var(--color-accent)" : "var(--border-subtle)"}`,
                borderRadius: "12px",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--color-accent)";
                e.currentTarget.style.boxShadow = "0 0 0 1px var(--color-accent), 0 4px 20px rgba(155, 104, 250, 0.07)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = state.uploaded ? "var(--color-accent)" : "var(--border-subtle)";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <input
                ref={el => { fileInputRefs.current[slot.key] = el; }}
                type="file"
                accept=".csv"
                style={{ display: "none" }}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(slot.key, file);
                }}
              />

              {/* Card Header Section */}
              <div style={{ paddingLeft: "16px", paddingTop: "14px", display: "flex", flexDirection: "column", gap: "4px" }}>
                <h3 style={{ fontSize: "14px", fontWeight: 600, color: "#FFFFFF", margin: 0 }}>{slot.label}</h3>
                <p style={{ fontSize: "12px", color: "#8A9BB0", margin: 0 }}>{slot.description}</p>
              </div>

              {/* Dropzone Area */}
              <div style={{
                minHeight: "120px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                flex: 1,
                padding: "16px"
              }}>
                {state.uploaded ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", textAlign: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "4px 12px", borderRadius: "999px", background: "rgba(155, 104, 250, 0.1)", color: "var(--color-accent)", fontSize: "12px", fontWeight: 600 }}>
                      <Check size={14} strokeWidth={3} /> Validated
                    </div>
                    <span style={{ fontSize: "13px", color: "#FFFFFF", wordBreak: "break-all" }}>
                      {state.file?.name || "Sample_Data_Generated.csv"}
                    </span>
                  </div>
                ) : (
                  <>
                    <Upload size={28} color="var(--color-accent)" style={{ marginBottom: "8px" }} />
                    <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                      Drag & drop file or <span style={{ color: "var(--color-accent)", textDecoration: "underline", cursor: "pointer" }}>browse</span>
                    </span>
                  </>
                )}
                
                {state.error && (
                  <div style={{ marginTop: "12px", display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "#FF4C4C" }}>
                    <AlertTriangle size={14} /> {state.error}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Action Buttons */}
      <div style={{ display: "flex", flexDirection: "row", justifyContent: "flex-end", gap: "12px", marginTop: "24px", paddingBottom: "32px" }}>
        <button
          onClick={handleGenerateSample}
          disabled={isGenerateBtnDisabled}
          style={{
            background: "transparent",
            border: "1px solid var(--color-accent)",
            color: "var(--color-accent)",
            padding: "10px 20px",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 600,
            cursor: isGenerateBtnDisabled ? "not-allowed" : "pointer",
            opacity: isGenerateBtnDisabled ? 0.5 : 1,
            transition: "all 0.2s"
          }}
          onMouseEnter={(e) => !isGenerateBtnDisabled && (e.currentTarget.style.background = "rgba(155, 104, 250, 0.08)")}
          onMouseLeave={(e) => !isGenerateBtnDisabled && (e.currentTarget.style.background = "transparent")}
        >
          {isGenerating ? "Generating..." : "Generate Sample Data"}
        </button>

        <button
          onClick={handleProcess}
          disabled={isProcessBtnDisabled}
          style={{
            background: "var(--color-accent)",
            color: "#FFFFFF",
            border: "none",
            padding: "10px 24px",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: isProcessBtnDisabled ? "not-allowed" : "pointer",
            opacity: isProcessBtnDisabled ? 0.4 : 1,
            transition: "all 0.2s",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}
          onMouseEnter={(e) => {
            if (!isProcessBtnDisabled) {
              e.currentTarget.style.filter = "brightness(1.08)";
              e.currentTarget.style.boxShadow = "0 0 16px rgba(155, 104, 250, 0.25)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isProcessBtnDisabled) {
              e.currentTarget.style.filter = "none";
              e.currentTarget.style.boxShadow = "none";
            }
          }}
        >
          {isProcessing ? "Processing..." : "Process Dashboards →"}
        </button>
      </div>

      </div>
    </div>
  );
}
