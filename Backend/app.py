from flask import Flask, request, jsonify, render_template
import os
import cv2
import torch
from transformers import AutoImageProcessor, AutoModelForImageClassification
from flask_cors import CORS
from PIL import Image
from tracking import extract_frames_and_hash
from database import init_db, store_hashes, check_duplicate, get_all_hashes, get_video_stats

app = Flask(__name__)
CORS(app)

# Compute absolute paths relative to this Backend package
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))

# Set Upload Folder
UPLOAD_FOLDER = os.path.join(ROOT_DIR, 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Define the frames directory
FRAMES_FOLDER = os.path.join(ROOT_DIR, 'frames')
os.makedirs(FRAMES_FOLDER, exist_ok=True)

# Load the Hugging Face Deepfake Detection Model
MODEL_NAME = "prithivMLmods/Deepfake-Detection-Exp-02-22"
processor = AutoImageProcessor.from_pretrained(MODEL_NAME)
model = AutoModelForImageClassification.from_pretrained(MODEL_NAME)

def extract_frames(video_path, filename, interval=10):
    """Extracts frames from the uploaded video at a given interval (every 'interval' frames)."""
    video_name = os.path.splitext(filename)[0]
    output_folder = os.path.join(FRAMES_FOLDER, video_name)
    os.makedirs(output_folder, exist_ok=True)

    cap = cv2.VideoCapture(video_path)
    frame_count = 0
    success, frame = cap.read()
    extracted_frames = []  # Store paths of extracted frames

    while success:
        if frame_count % interval == 0:
            frame_filename = os.path.join(output_folder, f'frame_{frame_count}.jpg')
            cv2.imwrite(frame_filename, frame)
            extracted_frames.append(frame_filename)
        success, frame = cap.read()
        frame_count += 1

    cap.release()
    return extracted_frames  # Return list of extracted frame paths

def detect_deepfake(frames):
    """Detects deepfakes in extracted frames."""
    results = {}

    for frame_path in frames:
        image = Image.open(frame_path).convert("RGB")
        inputs = processor(images=image, return_tensors="pt")  # Process image

        with torch.no_grad():
            outputs = model(**inputs)

        predicted_class = torch.argmax(outputs.logits, dim=-1).item()
        label = "Deepfake" if predicted_class == 0 else "Real"

        results[os.path.basename(frame_path)] = label  # Use filename instead of full path

    return results

# Ensure templates folder exists (if not already present)
TEMPLATE_FOLDER = os.path.join(ROOT_DIR, "templates")
if not os.path.exists(TEMPLATE_FOLDER):
    os.makedirs(TEMPLATE_FOLDER)

# Home Route - Serve `index.html`
@app.route('/')
def home():
    return render_template('index.html')

# API: Fetch saved results from DB
@app.route('/api/results', methods=['GET'])
def api_results():
    try:
        stats = get_video_stats()
        items = get_all_hashes()
        return jsonify({
            'stats': stats,
            'items': items
        })
    except Exception as exc:
        app.logger.exception('Fetching results failed')
        return jsonify({'error': 'Failed to fetch saved results', 'detail': str(exc)}), 500

# Upload Route
@app.route('/upload', methods=['POST'])
def upload_video():
    try:
        # Check for video or image
        if 'video' in request.files:
            file = request.files['video']
            is_video = True
        elif 'image' in request.files:
            file = request.files['image']
            is_video = False
        else:
            return jsonify({'error': 'No file part (expected "video" or "image")'}), 400

        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400

        file_path = os.path.join(app.config['UPLOAD_FOLDER'], file.filename)
        app.logger.debug(f"Saving upload to: {file_path}")
        file.save(file_path)
        if not os.path.exists(file_path):
            raise RuntimeError('File save failed')

        extracted_frames = []
        if is_video:
            # Extract frames
            app.logger.debug("Extracting frames…")
            extracted_frames = extract_frames(file_path, file.filename)
            app.logger.debug(f"Extracted {len(extracted_frames)} frames")
            if not extracted_frames:
                raise RuntimeError('No frames extracted; video may be unreadable')
        else:
            # For image, just use the single file path
            extracted_frames = [file_path]

        # Perform deepfake detection
        app.logger.debug("Running deepfake detection…")
        detection_results = detect_deepfake(extracted_frames)

        # Extract frames and compute pHash 
        # (For now, we only hash/check duplicates for videos as per original logic, 
        # or we could extend to images. For simplicity, we skip duplicate check for images 
        # or treat the image itself as the frame to hash. 
        # Let's keep duplicate check for VIDEO only to minimize regression risk, 
        # unless user asked for image history. The request didn't specify.)
        if is_video:
            app.logger.debug("Computing perceptual hashes…")
            extracted_hashes = extract_frames_and_hash(file_path, file.filename)

            # Check if the video is already in DB
            for phash in extracted_hashes.values():
                if check_duplicate(phash):
                    # Return detection results as well so UI can render them on the right
                    return jsonify({
                        'message': 'Duplicate Video Detected! Re-upload Blocked.',
                        'detection_results': detection_results
                    }), 409  # 409 Conflict

            # Store new pHashes
            store_hashes(file.filename, extracted_hashes)

        return jsonify({
            'message': 'File uploaded and analysis completed',
            'file_path': file_path,
            'detection_results': detection_results
        })
    except Exception as exc:
        app.logger.exception('Upload failed')
        return jsonify({'error': 'Internal Server Error', 'detail': str(exc)}), 500

if __name__ == '__main__':
    # Ensure database exists
    init_db()
    app.run(debug=True)
