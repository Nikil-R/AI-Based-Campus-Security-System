import API_BASE_URL from '../../config';
// src/components/LiveFeed.js
import React, { useState, useEffect, useRef } from "react";
import "../css/LiveFeed.css";

/*
  -> DroidCam live MJPEG endpoint (your phone must be on same Wi-Fi as laptop)
  -> You gave: http://192.168.31.32:4747
  -> DroidCam stream endpoint usually: http://<IP>:4747/video
*/
const DROIDCAM_URL = "http://10.87.76.244:4747/video";

const cameras = [
  { id: 1, name: "Main Gate", url: DROIDCAM_URL }, // actual live feed
  { id: 2, name: "Admin Block", url: null },       // placeholders for now
  { id: 3, name: "Parking Area", url: null },
  { id: 4, name: "Back Gate", url: null },
];

const LiveFeed = () => {
  const [fullscreenId, setFullscreenId] = useState(null);
  const [errorCams, setErrorCams] = useState({});
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);

  // Clear transient errors every 5s (so you can retry quickly)
  useEffect(() => {
    const interval = setInterval(() => setErrorCams({}), 5000);
    return () => clearInterval(interval);
  }, []);

  const handleExpand = (id) => {
    // toggle fullscreen per tile
    if (fullscreenId === id) {
      setFullscreenId(null);
      setZoom(1);
      setPosition({ x: 0, y: 0 });
    } else {
      setFullscreenId(id);
      setZoom(1);
      setPosition({ x: 0, y: 0 });
    }
  };

  const handleExitFullscreen = (e) => {
    e.stopPropagation();
    setFullscreenId(null);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleError = (id) => {
    // mark this camera as errored
    setErrorCams((prev) => ({ ...prev, [id]: true }));
  };

  // Drag handlers for panning the enlarged feed
  const onMouseDown = (e) => {
    if (!fullscreenId) return;
    isDragging.current = true;
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const onMouseMove = (e) => {
    if (!fullscreenId || !isDragging.current) return;
    setPosition({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
  };

  const onMouseUp = () => {
    isDragging.current = false;
  };

  // Zoom with wheel when in fullscreen
  const onWheel = (e) => {
    if (!fullscreenId) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((prev) => {
      const newZ = Math.min(Math.max(prev + delta, 1), 3);
      return Math.round(newZ * 100) / 100; // neat rounding
    });
  };

  // Helper: render feed. DroidCam often serves MJPEG at /video so <img> works.
  const renderFeed = (camera) => {
    // If we don't have a URL, show offline placeholder
    if (!camera.url) {
      return (
        <div className="camera-offline">
          <div className="offline-icon">📡</div>
          <p>Camera Offline</p>
          <small>Not configured</small>
        </div>
      );
    }

    // Try <img> for MJPEG stream — this is the simplest and works with DroidCam's /video
    return (
      <img
        src={camera.url}
        alt={`${camera.name} feed`}
        className="camera-feed"
        onError={() => handleError(camera.id)}
        draggable={false}
      />
    );
  };

  return (
    <div
      className={`live-feed-container ${fullscreenId ? "expanded" : ""}`}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onWheel={onWheel}
    >
      {cameras.map((camera) => {
        const isFullscreen = fullscreenId === camera.id;
        const errored = !!errorCams[camera.id];

        return (
          <div
            key={camera.id}
            className={`camera-tile ${isFullscreen ? "fullscreen" : ""} ${errored ? "errored" : ""}`}
            onClick={() => handleExpand(camera.id)}
            onMouseDown={onMouseDown}
            // apply transform only when in fullscreen (so small tiles stay in grid)
            style={
              isFullscreen
                ? { transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`, cursor: isDragging.current ? "grabbing" : "grab" }
                : {}
            }
          >
            <div className="camera-header">
              <div className="camera-title">{camera.name}</div>

              {isFullscreen && (
                <div className="camera-controls">
                  <button className="exit-fullscreen-btn" onClick={handleExitFullscreen} title="Exit">
                    ✕
                  </button>
                </div>
              )}
            </div>

            <div className="camera-body">
              {errored ? (
                <div className="camera-offline">
                  <div className="offline-icon">⚠️</div>
                  <p>Cannot load feed</p>
                  <small>Open DroidCam / check network</small>
                </div>
              ) : (
                renderFeed(camera)
              )}
            </div>

            {!isFullscreen && <div className="tile-footer">Click to expand • Zoom & drag when expanded</div>}
          </div>
        );
      })}
    </div>
  );
};

export default LiveFeed;


