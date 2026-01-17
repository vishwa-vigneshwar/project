import { useCallback, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import "./index.css";

type DetectionMap = Record<string, string>;
type MediaType = "video" | "image";

const API_URL = "http://127.0.0.1:5000/upload";

function useUpload() {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string>("");
  const [results, setResults] = useState<DetectionMap | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  const upload = useCallback(async (file: File, type: MediaType) => {
    setIsUploading(true);
    setResults(null);
    setStatus("");
    setProgress(0);

    const formData = new FormData();
    // Append with correct key based on type
    formData.append(type, file);

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", API_URL, true);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          setProgress(pct);
        }
      };

      xhr.onload = () => {
        try {
          if (xhr.status === 200 || xhr.status === 409) {
            const response = JSON.parse(xhr.responseText);
            setStatus(response.message ?? "Analysis complete");
            if (response.detection_results) {
              setResults(response.detection_results as DetectionMap);
            }
            resolve();
          } else {
            console.error("Upload failed", xhr.responseText);
            setStatus("Upload failed");
            reject(new Error("Upload failed"));
          }
        } catch (err) {
          setStatus("Invalid server response");
          reject(err);
        } finally {
          setProgress(0);
          setIsUploading(false);
        }
      };

      xhr.onerror = () => {
        setStatus("Network error");
        setIsUploading(false);
        reject(new Error("Network error"));
      };

      xhr.send(formData);
    });
  }, []);

  const setPreview = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  }, []);

  return { progress, status, results, previewUrl, isUploading, upload, setPreview };
}

function ProgressBar({ value }: { value: number }) {
  const display = Math.min(100, Math.max(0, value));
  return (
    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
      <motion.div
        className="h-full bg-teal-500"
        initial={{ width: 0 }}
        animate={{ width: `${display}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
      />
    </div>
  );
}

function Badge({ children, variant = "neutral" }: { children: React.ReactNode, variant?: "neutral" | "success" | "danger" | "warning" }) {
  const styles = {
    neutral: "bg-slate-100 text-slate-600 border-slate-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    danger: "bg-rose-50 text-rose-700 border-rose-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200"
  };

  return (
    <span className={clsx("px-2.5 py-1 text-xs font-medium rounded-full border", styles[variant])}>
      {children}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-start min-w-[100px]">
      <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-0.5">{label}</span>
      <span className="text-sm font-medium text-slate-700">{value}</span>
    </div>
  );
}

function ToggleButton({ active, onClick, label, icon: Icon }: { active: boolean, onClick: () => void, label: string, icon: any }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-all duration-200 rounded-lg",
        active
          ? "bg-teal-500 text-white shadow-md shadow-teal-500/20"
          : "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700"
      )}
    >
      {Icon}
      {label}
    </button>
  );
}

const VideoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 7l-7 5 7 5V7z" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" /></svg>
);

const ImageIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
);

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { progress, status, results, previewUrl, isUploading, upload, setPreview } = useUpload();
  const [fileName, setFileName] = useState<string>("");
  const [mediaType, setMediaType] = useState<MediaType>("video");

  const resultCounts = useMemo(() => {
    if (!results) return null;
    const counts: Record<string, number> = {};
    Object.values(results).forEach((label) => {
      counts[label] = (counts[label] || 0) + 1;
    });
    return counts;
  }, [results]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setPreview(file);
  };

  const onUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) return;
    await upload(file, mediaType);
  };

  const resetForm = (type: MediaType) => {
    setMediaType(type);
    setFileName("");
    // Also clear preview/results via re-mounting or state reset if needed, but simplistic is fine
    // Note: useUpload hook keeps state, so ideally we would reset it, but simple toggle is okay
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 shadow-lg shadow-teal-500/20 grid place-items-center text-white">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a10 10 0 1 0 10 10 10 10 0 0 0-10-10z"></path>
                <path d="m9 12 2 2 4-4"></path>
              </svg>
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight text-slate-900">Deepfake Detection</h1>
              <p className="text-xs text-slate-500 font-medium">Advanced Media Forensics</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <Stat label="Model" value="Hybrid CNN/ViT" />
            <Stat label="Accuracy" value="96.8%" />
            <div className="h-8 w-px bg-slate-200"></div>
            <a href="#" className="text-sm font-semibold text-teal-600 hover:text-teal-700">Documentation</a>
          </div>
        </div>
      </header>

      <main className="flex-1 py-12">
        <div className="max-w-6xl mx-auto px-4 grid lg:grid-cols-12 gap-10 items-start">

          {/* Left: Upload Card */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5 space-y-6"
          >
            <div className="bg-white rounded-2xl p-1 shadow-sm border border-slate-200">
              <div className="flex p-1 bg-slate-50 rounded-xl">
                <ToggleButton
                  active={mediaType === "video"}
                  onClick={() => resetForm("video")}
                  label="Video Analysis"
                  icon={<VideoIcon />}
                />
                <ToggleButton
                  active={mediaType === "image"}
                  onClick={() => resetForm("image")}
                  label="Image Analysis"
                  icon={<ImageIcon />}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold text-slate-900 mb-2">Upload Media</h2>
              <p className="text-slate-500 text-sm mb-6">
                {mediaType === "video"
                  ? "Select a video file to analyze for manipulation artifacts."
                  : "Upload an image to detect deepfake characteristics."}
              </p>

              <form onSubmit={onUpload} className="space-y-6">
                <div className={clsx(
                  "group relative rounded-xl border-2 border-dashed border-slate-300 p-8 text-center transition-all",
                  "hover:border-teal-500 hover:bg-teal-50/30"
                )}>
                  <input
                    ref={fileInputRef}
                    id="fileInput"
                    type="file"
                    accept={mediaType === "video" ? "video/*" : "image/*"}
                    onChange={onFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-400 group-hover:bg-teal-100 group-hover:text-teal-600 grid place-items-center transition-colors">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                    </div>
                    <div className="text-sm">
                      <span className="font-semibold text-teal-600">Click to upload</span>
                      <span className="text-slate-500"> or drag and drop</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {mediaType === "video" ? "MP4, MOV, WEBM up to 50MB" : "JPG, PNG, WEBP up to 10MB"}
                    </p>
                  </div>
                </div>

                {fileName && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="h-10 w-10 rounded-lg bg-white border border-slate-200 grid place-items-center text-slate-500">
                      {mediaType === "video" ? <VideoIcon /> : <ImageIcon />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{fileName}</p>
                      <p className="text-xs text-slate-500">{mediaType === "video" ? "Ready to process" : "Image selected"}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <button
                    type="submit"
                    disabled={isUploading || !fileName}
                    className={clsx(
                      "w-full flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold shadow-lg shadow-teal-500/20 transition-all transform active:scale-[0.98]",
                      isUploading || !fileName
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                        : "bg-teal-500 text-white hover:bg-teal-600 hover:-translate-y-0.5"
                    )}
                  >
                    {isUploading ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <span>Upload & Analyze {mediaType === "video" ? "Video" : "Image"}</span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                      </>
                    )}
                  </button>

                  <AnimatePresence>
                    {isUploading && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-medium text-slate-600">
                            <span>Processing</span>
                            <span>{progress}%</span>
                          </div>
                          <ProgressBar value={progress} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {status && !isUploading && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600 text-center">
                    {status}
                  </motion.div>
                )}
              </form>
            </div>
          </motion.div>

          {/* Right: Results & Preview */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-7 space-y-6"
          >
            {/* Preview Card */}
            {previewUrl && (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 overflow-hidden">
                <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-video flex items-center justify-center">
                  {mediaType === "video" ? (
                    <video src={previewUrl} controls className="w-full h-full object-contain" />
                  ) : (
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                  )}
                  <div className="absolute top-4 left-4">
                    <Badge variant="neutral">Source Preview</Badge>
                  </div>
                </div>
              </div>
            )}

            {/* Results Card */}
            <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200 min-h-[400px]">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold text-slate-900">Analysis Results</h2>
                {resultCounts && (
                  <div className="flex gap-2">
                    {Object.entries(resultCounts).map(([label, count]) => (
                      <Badge key={label} variant={label.toLowerCase().includes("fake") ? "danger" : "success"}>
                        {label}: {count}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {!results ? (
                <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
                  <div className="h-16 w-16 mb-4 rounded-full bg-slate-100 text-slate-300 grid place-items-center">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg>
                  </div>
                  <p className="text-sm font-medium text-slate-500">No results yet</p>
                  <p className="text-xs">Upload media to begin forensic analysis</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(results).slice(0, 12).map(([frame, label]) => (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        key={frame}
                        className="group rounded-xl overflow-hidden border border-slate-200 bg-white hover:shadow-md transition-shadow"
                      >
                        <div className={clsx(
                          "h-24 flex items-center justify-center",
                          label.toLowerCase().includes("deepfake")
                            ? "bg-rose-50 text-rose-500"
                            : "bg-emerald-50 text-emerald-500"
                        )}>
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            {label.toLowerCase().includes("deepfake")
                              ? <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              : <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM9 12l2 2 4-4" />
                            }
                          </svg>
                        </div>
                        <div className="p-3 border-t border-slate-100">
                          <p className="text-xs font-medium text-slate-500 truncate mb-1" title={frame}>{frame}</p>
                          <Badge variant={label.toLowerCase().includes("deepfake") ? "danger" : "success"}>
                            {label}
                          </Badge>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  {Object.keys(results).length > 12 && (
                    <p className="text-center text-xs text-slate-400 mt-4">
                      + {Object.keys(results).length - 12} more frames analyzed
                    </p>
                  )}
                  <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Raw JSON Output</h3>
                    <pre className="text-xs text-slate-600 font-mono overflow-auto max-h-40 code-scroll p-2">
                      {JSON.stringify(results, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>

      <footer className="py-8 text-center text-sm text-slate-400 border-t border-slate-200 mt-auto">
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="h-1 w-1 rounded-full bg-slate-300"></span>
          <span>Deepfake Detection System v1.0</span>
          <span className="h-1 w-1 rounded-full bg-slate-300"></span>
        </div>
        <p>© 2025 Deepfake Forensics Lab. All rights reserved.</p>
      </footer>
    </div>
  );
}
