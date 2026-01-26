import cv2
import face_recognition
import numpy as np
import mysql.connector
import json
import bcrypt
from flask import Flask, request, jsonify
from flask_cors import CORS
import time
import requests
from config import config

app = Flask(__name__)
CORS(app)

def connect_db():
    return mysql.connector.connect(
        host=config.DB_HOST,
        user=config.DB_USER,
        password=config.DB_PASSWORD,
        database=config.DB_NAME
    )

@app.route("/api/add-person", methods=["POST"])
def add_person():
    try:
        data = request.json
        name = data.get("name")
        user_id = data.get("userId")
        department = data.get("department")
        role = data.get("role", "student").lower()
        password = data.get("password")

        if not all([name, user_id, department, role, password]):
            return jsonify({"error": "Missing required fields"}), 400

        if role not in ['student', 'staff', 'visitor', 'admin', 'guard']:
            role = 'student'
        if len(password) < 6:
            return jsonify({"error": "Password must be at least 6 characters"}), 400

        hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

        cap = cv2.VideoCapture(0)
        poses = ["Look straight", "Turn left", "Turn right", "Tilt up", "Tilt down"]
        embeddings = []

        print("📸 Multi-angle face registration starting...")

        for pose in poses:
            pose_captured = False
            countdown = 5  # seconds for user to adjust pose
            start_wait = time.time()
            while not pose_captured:
                ret, frame = cap.read()
                if not ret:
                    continue
                rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                face_locations = face_recognition.face_locations(rgb_frame)

                # Countdown timer overlay
                elapsed = int(time.time() - start_wait)
                remaining = max(countdown - elapsed, 0)
                cv2.putText(frame, f"{pose}: Get ready... {remaining}s", (10, 30),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
                cv2.imshow("Face Registration", frame)

                if remaining <= 0 and face_locations:
                    face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)
                    if face_encodings:
                        embeddings.append(face_encodings[0])
                        top, right, bottom, left = face_locations[0]
                        cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)
                        pose_captured = True
                        cv2.imshow("Face Registration", frame)
                        cv2.waitKey(1000)  # show captured frame for 1 second
                if cv2.waitKey(1) & 0xFF == ord('q'):
                    cap.release()
                    cv2.destroyAllWindows()
                    return jsonify({"error": "Registration canceled"}), 400

        cap.release()
        cv2.destroyAllWindows()

        if not embeddings:
            return jsonify({"error": "No face detected"}), 400

        avg_embedding = np.mean(embeddings, axis=0)
        encoding_str = json.dumps(avg_embedding.tolist())

        conn = connect_db()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO users (name, user_id, department, role, face_embedding, password_hash)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (name, user_id, department, role, encoding_str, hashed_password))
        conn.commit()
        
        # Get the newly created user's ID
        new_user_id = cursor.lastrowid
        
        cursor.close()
        conn.close()

        # ✅ Emit Socket.IO event to notify all clients of new user
        try:
            # Send HTTP request to Node.js backend to emit socket event
            socket_payload = {
                "id": new_user_id,
                "name": name,
                "user_id": user_id,
                "department": department,
                "role": role
            }
            backend_url = os.getenv("BACKEND_URL", "http://localhost:5000")
            requests.post(
                f"{backend_url}/api/socket/user-added",
                json=socket_payload,
                timeout=2
            )
            print(f"✅ Socket event emitted for new user: {name}")
        except Exception as socket_err:
            print(f"⚠️ Failed to emit socket event: {socket_err}")
            # Don't fail the registration if socket emission fails

        return jsonify({"message": f"✅ User '{name}' registered successfully with {len(embeddings)} angles!"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(port=5001, debug=True)
