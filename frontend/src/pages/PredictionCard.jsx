import "./PredictionCard.css";
import { useState } from "react";

function PredictionCard({ prediction, onPredict, onClose }) {
  const [emailNotice] = useState("");

  return (
    <div className="prediction-modal-overlay" onClick={onClose}>
      <div className="prediction-modal-content" onClick={(e) => e.stopPropagation()}>

        <h3 className="modal-title">Prediction Results</h3>

        <div className="modal-scroll">
        <div className="modal-results">

          {/* Academic Success Card */}
          <div className="modal-result-card academic">
            <div className="modal-icon">
              {prediction?.academic_success === "Excellent" ? "🏆" :
               prediction?.academic_success === "Good" ? "📚" :
               prediction?.academic_success === "Average" ? "📖" : "📝"}
            </div>
            <h4 className="modal-label">Academic Success</h4>
            <div className={`modal-badge ${prediction?.academic_success?.toLowerCase()}`}>
              {prediction?.academic_success || "N/A"}
            </div>
            {typeof prediction?.academic_probability === "number" && (
              <>
                <div className="modal-percentage">{prediction.academic_probability}%</div>
                <div className="progress" aria-label="Academic confidence">
                  <div className="progress-bar" style={{ width: `${Math.min(100, Math.max(0, prediction.academic_probability))}%` }} />
                </div>
              </>
            )}
            {(prediction?.academic_model || prediction?.academic_confidence_source) && (
              <div className="modal-meta">
                {prediction?.academic_model && (
                  <div className="modal-meta-item">Model: {prediction.academic_model}</div>
                )}
                {prediction?.academic_confidence_source && (
                  <div className="modal-meta-item">Confidence: {prediction.academic_confidence_source}</div>
                )}
                {(typeof prediction?.academic_probability_model === "number" || typeof prediction?.academic_probability_heuristic === "number") && (
                  <div className="modal-meta-item">Breakdown: {typeof prediction?.academic_probability_model === "number" ? `Model ${prediction.academic_probability_model}%` : ""}{typeof prediction?.academic_probability_model === "number" && typeof prediction?.academic_probability_heuristic === "number" ? " + " : ""}{typeof prediction?.academic_probability_heuristic === "number" ? `Heuristic ${prediction.academic_probability_heuristic}%` : ""}</div>
                )}
                {(typeof prediction?.academic_weight_model === "number" || typeof prediction?.academic_weight_heuristic === "number") && (
                  <div className="modal-meta-item">Weights: {typeof prediction?.academic_weight_model === "number" ? `Model ${prediction.academic_weight_model}%` : ""}{typeof prediction?.academic_weight_model === "number" && typeof prediction?.academic_weight_heuristic === "number" ? " / " : ""}{typeof prediction?.academic_weight_heuristic === "number" ? `Heuristic ${prediction.academic_weight_heuristic}%` : ""}</div>
                )}
              </div>
            )}
          </div>

          {/* Placement Success Card */}
          <div className="modal-result-card placement">
            <div className="modal-icon">
              {prediction?.placement_success === "High" ? "💼" :
               prediction?.placement_success === "Medium" ? "💻" : "📋"}
            </div>
            <h4 className="modal-label">Placement Success</h4>
            <div className={`modal-badge ${prediction?.placement_success?.toLowerCase()}`}>
              {prediction?.placement_success || "N/A"}
            </div>
            {typeof prediction?.placement_probability === "number" && (
              <>
                <div className="modal-percentage">{prediction.placement_probability}%</div>
                <div className="progress" aria-label="Placement confidence">
                  <div className="progress-bar" style={{ width: `${Math.min(100, Math.max(0, prediction.placement_probability))}%` }} />
                </div>
              </>
            )}
            {(prediction?.placement_model || prediction?.placement_confidence_source) && (
              <div className="modal-meta">
                {prediction?.placement_model && (
                  <div className="modal-meta-item">Model: {prediction.placement_model}</div>
                )}
                {prediction?.placement_confidence_source && (
                  <div className="modal-meta-item">Confidence: {prediction.placement_confidence_source}</div>
                )}
                {(typeof prediction?.placement_probability_model === "number" || typeof prediction?.placement_probability_heuristic === "number") && (
                  <div className="modal-meta-item">Breakdown: {typeof prediction?.placement_probability_model === "number" ? `Model ${prediction.placement_probability_model}%` : ""}{typeof prediction?.placement_probability_model === "number" && typeof prediction?.placement_probability_heuristic === "number" ? " + " : ""}{typeof prediction?.placement_probability_heuristic === "number" ? `Heuristic ${prediction.placement_probability_heuristic}%` : ""}</div>
                )}
                {(typeof prediction?.placement_weight_model === "number" || typeof prediction?.placement_weight_heuristic === "number") && (
                  <div className="modal-meta-item">Weights: {typeof prediction?.placement_weight_model === "number" ? `Model ${prediction.placement_weight_model}%` : ""}{typeof prediction?.placement_weight_model === "number" && typeof prediction?.placement_weight_heuristic === "number" ? " / " : ""}{typeof prediction?.placement_weight_heuristic === "number" ? `Heuristic ${prediction.placement_weight_heuristic}%` : ""}</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Success Message */}
        {prediction?.message && (
          <div className="modal-message">
            <span>{prediction.message}</span>
          </div>
        )}
        </div>

        {/* Action Buttons */}
        <div className="modal-actions">
          <button className="btn-modal-predict" onClick={onPredict}>
            Predict Again
          </button>

          <button className="btn-modal-close" onClick={onClose}>
            Close
          </button>
        </div>

        {/* Email Notice removed, send email feature removed */}
      </div>
    </div>
  );
}

export default PredictionCard;
