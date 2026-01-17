const el = (id) => document.getElementById(id);

const state = {
  isUploading: false,
  results: null,
  videoUrl: "",
};

function setProgress(pct) {
  el("progressBar").style.width = `${pct}%`;
}

function setStatus(text) {
  el("statusMessage").textContent = text || "";
}

function toggleInlineSpinner(show) {
  const s = el("inlineSpinner");
  if (s) s.style.display = show ? "inline-block" : "none";
}

function renderResults(results) {
  const container = el("detectionResults");
  const json = el("resultsContent");
  if (!results) {
    container && (container.style.display = "none");
    if (json) json.textContent = "";
    const summary = el("summaryChips");
    if (summary) summary.innerHTML = "";
    const grid = el("framesGrid");
    if (grid) grid.innerHTML = "";
    return;
  }
  if (container) container.style.display = "block";
  if (json) json.textContent = JSON.stringify(results, null, 2);

  // Summary chips
  const counts = Object.values(results).reduce((acc, k) => {
    acc[k] = (acc[k] || 0) + 1; return acc;
  }, {});
  const summary = el("summaryChips");
  if (summary) {
    summary.innerHTML = Object.entries(counts)
      .map(([k, v]) => `<span class="badge">${k}: ${v}</span>`)
      .join(" ");
  }

  // Mini frame cards
  const grid = el("framesGrid");
  if (grid) {
    grid.innerHTML = Object.entries(results).slice(0, 6).map(([frame, label]) => `
      <div class="frame">
        <div class="thumb"><span class="badge">${frame}</span></div>
        <div class="meta">
          <span>${label}</span>
          <span class="dot" style="background:${label.toLowerCase().includes('deepfake') ? '#fb7185' : '#34d399'}"></span>
        </div>
      </div>
    `).join("");
  }
}

function showAlert(text, type = 'success') {
  const box = document.getElementById('alertBox');
  if (!box) return;
  box.className = 'alert ' + (type === 'danger' ? 'alert-danger' : 'alert-success');
  box.textContent = text || '';
  box.style.display = text ? 'block' : 'none';
}

// Saved Results removed per updated requirements

async function handleUpload(evt) {
  evt.preventDefault();
  if (state.isUploading) return;

  const fileInput = el("fileInput");
  const file = fileInput?.files?.[0];
  if (!file) { alert("Please select a video file!"); return; }

  state.isUploading = true;
  setProgress(0);
  setStatus("");
  renderResults(null);
  toggleInlineSpinner(true);

  // Preview immediately
  const url = URL.createObjectURL(file);
  state.videoUrl = url;
  const video = el("videoPreview");
  if (video) {
    video.src = url;
    video.style.display = "block";
  }

  const formData = new FormData();
  formData.append("video", file);

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/upload", true);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
    };

    xhr.onload = () => {
      try {
        if (xhr.status === 200) {
          const response = JSON.parse(xhr.responseText);
          setStatus(response.message || "Upload complete");
          showAlert('Analysis complete and saved to database', 'success');
          renderResults(response.detection_results || null);
          resolve();
        } else if (xhr.status === 409) {
          const response = JSON.parse(xhr.responseText);
          setStatus(response.message || "Duplicate video detected");
          showAlert(response.message || 'Duplicate Video Detected!', 'danger');
          renderResults(response.detection_results || null);
          resolve();
        } else {
          setStatus(`Upload failed (HTTP ${xhr.status})`);
          reject(new Error("Upload failed"));
        }
      } catch (err) {
        setStatus("Invalid server response");
        reject(err);
      } finally {
        setProgress(0);
        state.isUploading = false;
        toggleInlineSpinner(false);
      }
    };

    xhr.onerror = () => {
      setStatus("Network error");
      state.isUploading = false;
      toggleInlineSpinner(false);
      reject(new Error("Network error"));
    };

    xhr.send(formData);
  });
}

function init() {
  const form = document.getElementById("uploadForm");
  if (form) form.addEventListener("submit", handleUpload);
  // Removed saved results init
}

// Ensure init runs whether the script loads before or after DOMContentLoaded
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

