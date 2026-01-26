import API_BASE_URL from '../../config';
import React, { useState, useEffect, useRef } from 'react';
import '../css/QRScanner.css';

// jsQR is loaded via CDN in index.html
const jsQR = window.jsQR;

const QRScanner = () => {
    const [scanResult, setScanResult] = useState(null);
    const [error, setError] = useState(null);
    const [verificationResult, setVerificationResult] = useState(null);
    const [isVerifying, setIsVerifying] = useState(false);
    const [isScanning, setIsScanning] = useState(true);

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const animationFrameRef = useRef(null);

    useEffect(() => {
        if (isScanning && !verificationResult) {
            startCamera();
        }

        return () => {
            stopCamera();
        };
    }, [isScanning, verificationResult]);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play();
                streamRef.current = stream;
                requestAnimationFrame(tick);
            }
        } catch (err) {
            console.error('Camera Error:', err);
            setError('Unable to access camera. Please grant camera permissions.');
        }
    };

    const stopCamera = () => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    };

    const tick = () => {
        if (videoRef.current && canvasRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
            const canvas = canvasRef.current;
            const video = videoRef.current;

            canvas.height = video.videoHeight;
            canvas.width = video.videoWidth;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
            });

            if (code) {
                console.log('QR Code detected:', code.data);
                setScanResult(code.data);
                setIsScanning(false);
                stopCamera();
                verifyQRCode(code.data);
                return;
            }
        }

        animationFrameRef.current = requestAnimationFrame(tick);
    };

    const verifyQRCode = async (qrData) => {
        setIsVerifying(true);
        setError(null);

        try {
            const response = await fetch('${API_BASE_URL}/api/visitor/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ qrData }),
            });

            const data = await response.json();
            setVerificationResult(data);

            // Auto-reset after 5 seconds
            setTimeout(() => {
                resetScanner();
            }, 5000);
        } catch (err) {
            setError('Failed to verify QR code. Please try again.');
            console.error('Verification Error:', err);
        } finally {
            setIsVerifying(false);
        }
    };

    const resetScanner = () => {
        setScanResult(null);
        setVerificationResult(null);
        setError(null);
        setIsScanning(true);
    };

    return (
        <div className="qr-scanner-container">
            <div className="qr-scanner-header">
                <h1>🔍 Visitor QR Verification</h1>
                <p>Scan visitor's QR code to verify entry</p>
            </div>

            <div className="qr-scanner-content">
                {isScanning && !verificationResult && !isVerifying && (
                    <div className="scanner-wrapper">
                        <video ref={videoRef} className="qr-video"></video>
                        <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
                        <div className="scanner-overlay">
                            <div className="scanner-frame"></div>
                        </div>
                        <p className="scanner-instruction">Position QR code within the frame</p>
                    </div>
                )}

                {isVerifying && (
                    <div className="verification-loading">
                        <div className="spinner"></div>
                        <p>Verifying QR Code...</p>
                    </div>
                )}

                {verificationResult && !isVerifying && (
                    <div className={`verification-result ${verificationResult.valid ? 'success' : 'error'}`}>
                        <div className="result-icon">
                            {verificationResult.valid ? '✅' : '❌'}
                        </div>
                        <h2>{verificationResult.message}</h2>

                        {verificationResult.valid && verificationResult.visitor && (
                            <div className="visitor-details">
                                <h3>Visitor Information</h3>
                                <div className="detail-row">
                                    <span className="label">Name:</span>
                                    <span className="value">{verificationResult.visitor.name}</span>
                                </div>
                                <div className="detail-row">
                                    <span className="label">Role:</span>
                                    <span className="value">{verificationResult.visitor.role}</span>
                                </div>
                                {verificationResult.visitor.department && (
                                    <div className="detail-row">
                                        <span className="label">Department:</span>
                                        <span className="value">{verificationResult.visitor.department}</span>
                                    </div>
                                )}
                            </div>
                        )}

                        <button className="reset-btn" onClick={resetScanner}>
                            Scan Another QR Code
                        </button>
                    </div>
                )}

                {error && (
                    <div className="error-message">
                        <p>{error}</p>
                        <button className="reset-btn" onClick={resetScanner}>
                            Try Again
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default QRScanner;



