# 🎯 Deepfake Fingerprint Tracker

**Track, identify, and detect deepfake videos and images using perceptual hashing and AI-driven analysis.**

This tool extracts frames from videos, generates unique fingerprints, and uses advanced deep learning models to detect deepfakes. It also allows efficient searching for similar content, helping fight misinformation and digital manipulation.

---

## 📂 Project Structure

```
├── Backend/                 # Python backend (Flask)
│   ├── app.py               # Main Flask application & API routes
│   ├── fingerprint_module.py# Logic for frame extraction & hashing
│   ├── database.py          # SQLite database interactions
│   ├── tracking.py          # Core tracking logic
│   ├── hashes.db            # SQLite database file for storing fingerprints
│   └── templates/           # HTML templates (if applicable)
├── deepfake-ui/             # Modern React Frontend (Vite + Tailwind)
│   ├── src/                 # React components & pages
│   ├── public/              # Static assets
│   ├── vite.config.ts       # Vite configuration
│   └── package.json         # Frontend dependencies
├── uploads/                 # Temporary folder for uploads
├── frames/                  # Extracted video frames storage
├── requirements.txt         # Python dependencies
└── README.md                # Project documentation
```

---

## �️ Features

- **🧠 Deepfake Detection:** Uses **Hugging Face Transformers** (`prithivMLmods/Deepfake-Detection-Exp-02-22`) to classify content as Real or Fake with high accuracy.
- **🖼️ Smart Frame Extraction:** Automatically extracts key frames from videos at set intervals for analysis.
- **🔑 Digital Fingerprinting:** Generates perceptual hashes (pHash) for video frames to uniquely identify content.
- **🚫 Duplicate Prevention:** Checks against a database of known hashes to prevent re-analyzing the same video.
- **� Result Visualization:** Provides detailed API responses with detection confidence and statistics.
- **⚡ Modern UI:** Fast and responsive frontend built with **React, Vite, and TailwindCSS**.

---

## ⚡ Tech Stack

- **Frontend:** React 19, Vite, TailwindCSS
- **Backend:** Flask (Python)
- **AI / ML:** PyTorch, Transformers (Hugging Face), OpenCV, PIL
- **Database:** SQLite
- **Utilities:** ImageHash (Perceptual Hashing)

---

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/deepfake-tracker.git
cd deepfake-tracker
```

### 2. Backend Setup
Set up the Python environment and install dependencies.

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the backend
cd Backend
python app.py
```
*The backend will start at `http://localhost:5000`*

### 3. Frontend Setup
Set up the React frontend.

```bash
# Open a new terminal and navigate to the frontend folder
cd deepfake-ui

# Install dependencies
npm install

# Start the development server
npm run dev
```
*The frontend will typically run at `http://localhost:5173` (check terminal output)*

---

## 🧪 Usage

1. **Open the App:** Navigate to the frontend URL (e.g., `http://localhost:5173`).
2. **Upload Content:** Select a video or image file to analyze.
3. **Processing:**
   - The system extracts frames.
   - It runs the Deepfake Detection model on the frames.
   - It computes perceptual hashes and checks for duplicates.
4. **View Results:** The application displays whether the content is likely **Real** or **Fake**, along with match details.

---

## 📈 Future Enhancements

- 🕷️ **Web Scraping Module:** Auto-scan social media for potential deepfakes.
- ☁️ **Cloud Integration:** Scalable storage for proofs and frames.
- 🕵️ **Advanced Forensics:** Heatmaps and pixel-level analysis visualization.
- � **Blockchain Notarization:** Store authentic fingerprints on-chain for immutability.

---

## 📜 License

This project is licensed under the MIT License — feel free to use and modify it!

---

## 📧 Contact

Made with ❤️ by [Your Name](https://github.com/yourusername)
