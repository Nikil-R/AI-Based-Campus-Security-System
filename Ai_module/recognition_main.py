import cv2
import numpy as np
import os
import time
import requests
from datetime import datetime, timedelta
import dlib
import face_recognition
from imutils import face_utils
from scipy.spatial import distance as dist
import mysql.connector, json

# ----- Model Setup -----
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
MODELS_PATH = os.path.join(BASE_DIR, "models")
os.makedirs(MODELS_PATH, exist_ok=True)

PROTO_TXT = os.path.join(MODELS_PATH, "deploy.prototxt.txt")
MODEL_FILE = os.path.join(MODELS_PATH, "res10_300x300_ssd_iter_140000.caffemodel")
LANDMARK_PREDICTOR = os.path.join(MODELS_PATH, "shape_predictor_68_face_landmarks.dat")

net = cv2.dnn.readNetFromCaffe(PROTO_TXT, MODEL_FILE)
predictor = dlib.shape_predictor(LANDMARK_PREDICTOR)

MATCH_THRESHOLD = 0.4
EYE_AR_THRESH = 0.21
EYE_AR_CONSEC_FRAMES = 1  # consecutive frames below threshold = blink

# ----- EAR Calculation -----
def calculate_EAR(eye):
    A = dist.euclidean(eye[1], eye[5])
    B = dist.euclidean(eye[2], eye[4])
    C = dist.euclidean(eye[0], eye[3])
    return (A + B) / (2.0 * C) if C != 0 else 0.0

# ----- Face Detection -----
def detect_faces_dnn(frame, conf_threshold=0.5):
    (h, w) = frame.shape[:2]
    blob = cv2.dnn.blobFromImage(cv2.resize(frame, (300, 300)), 1.0,
                                 (300, 300), (104.0, 177.0, 123.0))
    net.setInput(blob)
    detections = net.forward()
    boxes = []
    for i in range(detections.shape[2]):
        confidence = float(detections[0, 0, i, 2])
        if confidence > conf_threshold:
            box = detections[0, 0, i, 3:7] * np.array([w, h, w, h])
            (startX, startY, endX, endY) = box.astype("int")
            x = max(0, startX)
            y = max(0, startY)
            w_box = max(0, min(w, endX) - x)
            h_box = max(0, min(h, endY) - y)
            boxes.append((x, y, w_box, h_box))
    return boxes

# ----- MySQL -----
from dotenv import load_dotenv
load_dotenv()

def connect_to_mysql():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "face_security_db")
    )

def compare_embedding_mysql(new_embedding):
    try:
        conn = connect_to_mysql()
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, face_embedding, user_id FROM users")
        rows = cursor.fetchall()
    except Exception as e:
        print("❌ DB fetch error:", e)
        return None
    try:
        for user_id_db, name, embedding_json, usn in rows:
            if not embedding_json:
                continue
            try:
                parsed = json.loads(embedding_json)
                if isinstance(parsed, dict):
                    parsed = list(parsed.values())
                stored_embedding = np.array(parsed, dtype=np.float64)
            except Exception:
                continue
            try:
                distance = np.linalg.norm(new_embedding - stored_embedding)
            except Exception:
                continue
            if distance < MATCH_THRESHOLD:
                return user_id_db, name, usn
    finally:
        try:
            if conn.is_connected():
                cursor.close()
                conn.close()
        except:
            pass
    return None

# ----- Send Log -----
def send_log_to_backend(name, person_id, status, reason=None):
    backend_url = os.getenv("BACKEND_URL", "http://localhost:5000")
    url = f"{backend_url}/api/logs"
    payload = {
        "name": name,
        "personId": None if person_id == -1 else person_id,
        "status": status.lower(),
        "reason": reason,
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    try:
        response = requests.post(url, json=payload, timeout=5)
        if response.status_code == 200:
            print(f"✅ Log sent for {name}")
        else:
            print(f"❌ Log failed: {response.status_code} -> {response.text}")
    except Exception as e:
        print("🚨 Error sending log:", str(e))

# ----- Continuous Recognition -----
def main():
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("🚨 Webcam not found.")
        return

    print("🟢 Continuous 24×7 Face Recognition Started... (press 'q' to quit)")

    (lStart, lEnd) = face_utils.FACIAL_LANDMARKS_68_IDXS["left_eye"]
    (rStart, rEnd) = face_utils.FACIAL_LANDMARKS_68_IDXS["right_eye"]

    last_logged_time = {}  # {person_name: datetime}
    recognition_start = None
    recognized_user = None
    display_name = "Unknown"
    blink_counter = 0
    total_blinks = 0
    recognition_delay = 5  # seconds
    cooldown = timedelta(minutes=10)

    overlay_ear = 0.0
    overlay_blinks = 0
    overlay_liveness = False

    while True:
        ret, frame = cap.read()
        if not ret:
            time.sleep(0.1)
            continue

        frame = cv2.flip(frame, 1)
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        boxes = detect_faces_dnn(frame)

        if boxes:
            box = max(boxes, key=lambda b: b[2]*b[3])
            (x, y, w, h) = box
            if w <= 0 or h <= 0:
                recognition_start = None
                display_name = "Unknown"
                recognized_user = None
            else:
                face_img = frame[y:y+h, x:x+w]
                rgb_face = cv2.cvtColor(face_img, cv2.COLOR_BGR2RGB)

                # Liveness detection
                try:
                    rect = dlib.rectangle(0, 0, face_img.shape[1]-1, face_img.shape[0]-1)
                    shape = predictor(cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY), rect)
                    shape_np = face_utils.shape_to_np(shape)
                except Exception:
                    shape_np = None

                ear = 0.0
                liveness_detected = False

                if shape_np is not None and shape_np.size != 0:
                    leftEye = shape_np[lStart:lEnd]
                    rightEye = shape_np[rStart:rEnd]
                    leftEAR = calculate_EAR(leftEye)
                    rightEAR = calculate_EAR(rightEye)
                    ear = (leftEAR + rightEAR)/2.0

                    try:
                        cv2.drawContours(face_img, [cv2.convexHull(leftEye)], -1, (0,255,0),1)
                        cv2.drawContours(face_img, [cv2.convexHull(rightEye)], -1, (0,255,0),1)
                    except Exception:
                        pass

                    if ear < EYE_AR_THRESH:
                        blink_counter += 1
                    else:
                        if blink_counter >= EYE_AR_CONSEC_FRAMES:
                            total_blinks += 1
                        blink_counter = 0

                    if total_blinks >= 1:
                        liveness_detected = True

                overlay_ear = ear
                overlay_blinks = total_blinks
                overlay_liveness = liveness_detected

                # Recognition
                if recognition_start is None:
                    recognition_start = time.time()
                    display_name = "Recognizing..."
                    recognized_user = None

                elapsed = time.time() - recognition_start

                if recognized_user is None:
                    try:
                        face_encodings = face_recognition.face_encodings(rgb_face)
                    except Exception:
                        face_encodings = []

                    if face_encodings:
                        embedding = face_encodings[0]
                        result = compare_embedding_mysql(embedding)
                        if result:
                            recognized_user = result
                            display_name = result[1]
                        else:
                            recognized_user = None
                            display_name = "Unknown"

                # ----- Logging -----
                now = datetime.now()
                if elapsed >= recognition_delay:
                    if overlay_liveness:
                        if recognized_user:
                            # Authorized user → 10 min cooldown
                            name, person_id = recognized_user[1], recognized_user[0]
                            last_time = last_logged_time.get(name)
                            if not last_time or (now - last_time) >= cooldown:
                                send_log_to_backend(name, person_id, "authorized")
                                last_logged_time[name] = now
                        else:
                            # Unknown user → every recognition_delay
                            name, person_id = "Unknown", -1
                            last_time = last_logged_time.get("Unknown")
                            if not last_time or (now - last_time).total_seconds() >= recognition_delay:
                                send_log_to_backend(name, person_id, "unrecognized")
                                last_logged_time["Unknown"] = now
                    else:
                        # Liveness failed → every recognition_delay
                        name, person_id = "Unknown", -1
                        last_time = last_logged_time.get("LivenessFailed")
                        if not last_time or (now - last_time).total_seconds() >= recognition_delay:
                            send_log_to_backend(name, person_id, "liveness_failed", reason="No blink detected")
                            last_logged_time["LivenessFailed"] = now

                    recognition_start = None

                # Draw bounding box + name
                cv2.rectangle(frame, (x, y), (x+w, y+h), (0,255,0),2)
                cv2.putText(frame, display_name, (x, y-12),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255,255,0), 2)
        else:
            recognition_start = None
            display_name = "Unknown"
            recognized_user = None
            blink_counter = 0
            total_blinks = 0
            overlay_ear = 0.0
            overlay_blinks = 0
            overlay_liveness = False

        # HUD Overlay
        panel_h = 110
        panel_w = 380
        cv2.rectangle(frame, (5,5), (5+panel_w,5+panel_h), (10,10,10), -1)
        cv2.rectangle(frame, (5,5), (5+panel_w,5+panel_h), (70,70,70),1)
        cv2.putText(frame, f"Name: {display_name}", (15,28), cv2.FONT_HERSHEY_SIMPLEX,0.7,(255,255,255),2)
        cv2.putText(frame, f"EAR: {overlay_ear:.2f}", (15,55), cv2.FONT_HERSHEY_SIMPLEX,0.6,(200,200,200),2)
        cv2.putText(frame, f"Blinks: {overlay_blinks}", (150,55), cv2.FONT_HERSHEY_SIMPLEX,0.6,(0,255,255),2)
        liv_text = "Verified" if overlay_liveness else "Not Verified"
        liv_color = (0,200,0) if overlay_liveness else (0,0,255)
        cv2.putText(frame, f"Liveness: {liv_text}", (15,82), cv2.FONT_HERSHEY_SIMPLEX,0.6,liv_color,2)
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        cv2.putText(frame, now_str, (15,105), cv2.FONT_HERSHEY_SIMPLEX,0.5,(180,180,180),1)

        cv2.imshow("Smart Security (24x7 Recognition)", frame)
        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):
            print("🛑 Exiting Recognition System.")
            break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    main()


