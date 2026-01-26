import sys
import cv2
import face_recognition
import json
import os

def generate_embedding(image_path):
    if not os.path.exists(image_path):
        print(json.dumps({"error": "File not found"}))
        sys.exit(1)

    # Load image
    image = cv2.imread(image_path)
    rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

    # Detect faces
    boxes = face_recognition.face_locations(rgb_image, model="hog")
    
    if not boxes:
        print(json.dumps({"error": "No face detected"}))
        sys.exit(1)

    # Compute encoding (take the first face)
    encodings = face_recognition.face_encodings(rgb_image, boxes)
    
    if not encodings:
        print(json.dumps({"error": "Could not encode face"}))
        sys.exit(1)

    # Return as JSON list
    print(json.dumps(encodings[0].tolist()))

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python generate_embedding.py <image_path>"}))
        sys.exit(1)
    
    generate_embedding(sys.argv[1])
