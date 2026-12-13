
from pathlib import Path

import joblib
import pandas as pd

from flask import Flask, request, jsonify

from fuzzy_engine import predict_fuzzy, get_fuzzy_info


# ============================================================
# PORTABLE PROJECT PATHS
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

MODEL_PATH = (
    PROJECT_ROOT
    / "deployment"
    / "random_forest"
    / "random_forest_pipeline.joblib"
)

THRESHOLD = 0.50

FUZZY_FEATURES = [
    "Torque [Nm]",
    "Rotational speed [rpm]",
    "Tool wear [min]",
    "Bearing Temperature [°C]"
]

app = Flask(__name__)


# ============================================================
# LOAD RANDOM FOREST PIPELINE
# ============================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Random Forest model not found: {MODEL_PATH}"
    )

model = joblib.load(MODEL_PATH)

preprocessor = model.named_steps["preprocessor"]

FEATURE_COLUMNS = list(preprocessor.feature_names_in_)

print("\n==========================================")
print("MAINTAI PREDICTIVE MAINTENANCE BACKEND")
print("==========================================")

print("Project root:", PROJECT_ROOT)
print("Random Forest model loaded successfully.")
print("Number of expected features:", len(FEATURE_COLUMNS))

for feature in FEATURE_COLUMNS:
    print(" -", feature)

print("\nFuzzy Logic V2 information:")
print(get_fuzzy_info())

print("==========================================\n")


# ============================================================
# CORS CONFIGURATION
# ============================================================

@app.after_request
def add_cors_headers(response):

    response.headers["Access-Control-Allow-Origin"] = "*"

    response.headers["Access-Control-Allow-Headers"] = (
        "Content-Type"
    )

    response.headers["Access-Control-Allow-Methods"] = (
        "GET, POST, OPTIONS"
    )

    return response


# ============================================================
# HEALTH CHECK
# ============================================================

@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "status": "online",
        "service": "MaintAI Prediction API",
        "model": "Random Forest",
        "threshold": THRESHOLD,
        "features_loaded": len(FEATURE_COLUMNS),
        "fuzzy_model": "Fuzzy Logic V2",
        "fuzzy_status": "online"
    })


# ============================================================
# MODEL FEATURE INFORMATION
# ============================================================

@app.route("/api/features", methods=["GET"])
def features():

    return jsonify({
        "features": FEATURE_COLUMNS,
        "feature_count": len(FEATURE_COLUMNS)
    })


# ============================================================
# FUZZY MODEL INFORMATION
# ============================================================

@app.route("/api/fuzzy-info", methods=["GET"])
def fuzzy_info():

    return jsonify(get_fuzzy_info())


# ============================================================
# RANDOM FOREST PREDICTION
# ============================================================

@app.route("/api/predict", methods=["POST"])
def predict():

    try:

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Request must contain a JSON object."
            }), 400

        missing_features = [
            feature
            for feature in FEATURE_COLUMNS
            if feature not in data
        ]

        if missing_features:
            return jsonify({
                "error": "Missing required model inputs.",
                "missing_features": missing_features
            }), 400

        input_data = pd.DataFrame(
            [[data[feature] for feature in FEATURE_COLUMNS]],
            columns=FEATURE_COLUMNS
        )

        prediction = int(model.predict(input_data)[0])

        probabilities = model.predict_proba(input_data)[0]

        class_index = list(model.classes_).index(1)

        failure_probability = float(
            probabilities[class_index]
        )

        failure_percentage = round(
            failure_probability * 100, 2
        )

        predicted_status = (
            "Failed"
            if failure_probability >= THRESHOLD
            else "Working"
        )

        if failure_probability < 0.30:
            risk_level = "Low"
        elif failure_probability < 0.60:
            risk_level = "Medium"
        else:
            risk_level = "High"

        return jsonify({
            "success": True,
            "model": "Random Forest",
            "prediction": prediction,
            "machine_status": predicted_status,
            "failure_probability": round(
                failure_probability, 6
            ),
            "failure_percentage": failure_percentage,
            "risk_level": risk_level,
            "threshold": THRESHOLD
        })

    except (ValueError, TypeError) as error:

        return jsonify({
            "error": "Invalid input values.",
            "details": str(error)
        }), 400

    except Exception as error:

        app.logger.exception("Random Forest prediction failed")

        return jsonify({
            "error": "Prediction could not be completed.",
            "details": str(error)
        }), 500


# ============================================================
# FUZZY LOGIC V2 PREDICTION
# ============================================================

@app.route("/api/fuzzy-predict", methods=["POST"])
def fuzzy_predict():

    try:

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Request must contain a JSON object."
            }), 400

        missing_features = [
            feature
            for feature in FUZZY_FEATURES
            if feature not in data
        ]

        if missing_features:
            return jsonify({
                "error": "Missing required fuzzy inputs.",
                "missing_features": missing_features
            }), 400

        result = predict_fuzzy(data)

        return jsonify({
            "success": True,
            "model": "Fuzzy Logic V2",
            **result
        })

    except (ValueError, TypeError) as error:

        return jsonify({
            "error": "Invalid fuzzy input values.",
            "details": str(error)
        }), 400

    except Exception as error:

        app.logger.exception("Fuzzy prediction failed")

        return jsonify({
            "error": "Fuzzy prediction could not be completed.",
            "details": str(error)
        }), 500


# ============================================================
# RUN SERVER LOCALLY
# ============================================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
