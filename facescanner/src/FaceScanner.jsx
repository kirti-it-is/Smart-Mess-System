import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, AlertCircle, CheckCircle, RefreshCcw, User, FileText, Ban } from 'lucide-react';
import './FaceScanner.css';

const WASTE_THRESHOLD = 0.5; // Permissible limit in kg

export default function FaceScanner() {
  const webcamRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [studentMatched, setStudentMatched] = useState(false);
  const [studentInfo, setStudentInfo] = useState(null);
  
  // Realtime waste data simulation
  const [wasteWeight, setWasteWeight] = useState(0.0);
  
  // Feedback and flow state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackOption, setFeedbackOption] = useState(null);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  
  const [slipGenerated, setSlipGenerated] = useState(false);

  // Stealth Demo Mode: Capture a frame and match a student
  const captureAndMatch = useCallback(() => {
    setIsScanning(true);
    // Simulate API call for face scanning
    setTimeout(() => {
      setIsScanning(false);
      setStudentMatched(true);
      setStudentInfo({ name: "Shrikant Doe", regNo: "21BCE0000" });
    }, 1500);
  }, []);

  const handleWasteUpdate = (weight) => {
    setWasteWeight(weight);
    // Auto-trigger feedback if threshold crossed and student matched
    if (studentMatched && weight > WASTE_THRESHOLD && !feedbackSubmitted) {
      setShowFeedbackModal(true);
    }
  };

  const submitFeedback = (e) => {
    e.preventDefault();
    if (!feedbackOption) return;
    
    // Simulate feedback submission
    console.log("Feedback submitted:", feedbackOption);
    setFeedbackSubmitted(true);
    setShowFeedbackModal(false);
  };

  const generateSlip = () => {
    if (wasteWeight > WASTE_THRESHOLD && !feedbackSubmitted) {
      alert("You must submit the feedback form first!");
      return;
    }
    setSlipGenerated(true);
  };

  const resetScanner = () => {
    setStudentMatched(false);
    setStudentInfo(null);
    setWasteWeight(0.0);
    setShowFeedbackModal(false);
    setFeedbackOption(null);
    setFeedbackSubmitted(false);
    setSlipGenerated(false);
  };

  return (
    <div className="scanner-container">
      <div className="scanner-header">
        <h1>SmartMess Biometric Scanner</h1>
        <p>Face + Arduino Weight Integration Module</p>
      </div>

      <div className="scanner-grid">
        {/* Left Column: Webcam & Bio */}
        <div className="card camera-card">
          <div className="webcam-wrapper">
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              className={`webcam-feed ${isScanning ? 'scanning-anim' : ''}`}
            />
            {isScanning && <div className="scan-overlay"><div className="scan-line"></div></div>}
            
            {studentMatched && (
              <div className="student-badge success">
                <CheckCircle size={20} /> Face Matched: {studentInfo.name} ({studentInfo.regNo})
              </div>
            )}
          </div>
          
          <div className="actions">
            {!studentMatched ? (
              <button 
                className="btn primary-btn" 
                onClick={captureAndMatch}
                disabled={isScanning}
              >
                <Camera size={18} /> {isScanning ? "Scanning Matrix..." : "Start Scan"}
              </button>
            ) : (
              <button className="btn secondary-btn" onClick={resetScanner}>
                <RefreshCcw size={18} /> Next Student
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Arduino Data & Controls */}
        <div className="card data-card">
          <h2><User size={20} /> Interaction Panel</h2>
          
          <div className={`weight-display ${wasteWeight > WASTE_THRESHOLD ? 'danger' : 'safe'}`}>
            <span className="weight-label">Arduino Load Cell Data</span>
            <span className="weight-value">{wasteWeight.toFixed(2)} kg</span>
            {wasteWeight > WASTE_THRESHOLD && (
              <span className="weight-warning"><AlertCircle size={14} /> Permissible Limit Exceeded (0.5kg)</span>
            )}
          </div>

          {/* Dev Simulators */}
          <div className="dev-controls">
            <label>Simulate Live Weight (Arduino Bridge):</label>
            <input 
              type="range" 
              min="0" max="1" step="0.05" 
              value={wasteWeight} 
              onChange={(e) => handleWasteUpdate(parseFloat(e.target.value))}
            />
          </div>

          <div className="slip-section">
            <button 
              className={`btn big-btn ${slipGenerated ? 'success-btn' : ''}`}
              onClick={generateSlip}
              disabled={!studentMatched || slipGenerated || (wasteWeight > WASTE_THRESHOLD && !feedbackSubmitted)}
            >
              <FileText size={20} /> 
              {slipGenerated ? "Slip Generated!" : "Generate Meal Slip"}
            </button>
            
            {studentMatched && wasteWeight > WASTE_THRESHOLD && !feedbackSubmitted && (
              <div className="blocked-notice">
                <Ban size={16} /> Meal slip blocked. Mandalaory feedback required!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="modal-overlay">
          <div className="modal glass-panel">
            <div className="modal-header">
              <AlertCircle size={24} className="icon-danger" />
              <h2>Action Required</h2>
            </div>
            
            <div className="modal-body">
              <p>You have wasted <strong>{wasteWeight.toFixed(2)}kg</strong> of food, which is above the 0.5kg limit.</p>
              <p>You cannot generate your next meal slip until you submit the following feedback form.</p>
              
              <form onSubmit={submitFeedback} className="feedback-form">
                <label className="form-label">Why did you leave food on your plate?</label>
                <div className="options-grid">
                  <div 
                    className={`option-card ${feedbackOption === 'unhygienic' ? 'selected' : ''}`}
                    onClick={() => setFeedbackOption('unhygienic')}
                  >
                    <h3>🍽️ Unhygienic</h3>
                    <p>Issues with cleanliness</p>
                  </div>
                  <div 
                    className={`option-card ${feedbackOption === 'extra_portion' ? 'selected' : ''}`}
                    onClick={() => setFeedbackOption('extra_portion')}
                  >
                    <h3>🍚 Extra Portion</h3>
                    <p>Too much food served</p>
                  </div>
                  <div 
                    className={`option-card ${feedbackOption === 'disliked_food' ? 'selected' : ''}`}
                    onClick={() => setFeedbackOption('disliked_food')}
                  >
                    <h3>🤢 Disliked Food</h3>
                    <p>Didn't like the taste</p>
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="btn primary-btn submit-btn"
                  disabled={!feedbackOption}
                >
                  Submit & Unlock Meal Slip
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
