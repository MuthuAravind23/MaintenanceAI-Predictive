
// ======================================================
// MAINTAI - FUZZY LOGIC V2
// LOCAL + CLOUD API CONFIGURATION
// ======================================================

const API_URL = (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
)
    ? "http://127.0.0.1:5000"
    : "https://maintenanceai-predictive.onrender.com";


// ======================================================
// DOM ELEMENTS
// ======================================================

const fuzzyForm = document.getElementById("fuzzyForm");

const predictButton = document.getElementById("predictButton");

const errorMessage = document.getElementById("error-message");

const apiStatus = document.getElementById("apiStatus");

const resultSection = document.getElementById("result");


// ======================================================
// STATUS CLASS
// ======================================================

function getStatusClass(status) {

    const classes = {
        "Normal": "status-normal",
        "Monitor": "status-monitor",
        "Maintenance Required": "status-maintenance",
        "Critical": "status-critical"
    };

    return classes[status] || "";
}


// ======================================================
// RISK COLOR
// ======================================================

function getRiskColor(status) {

    const colors = {
        "Normal": "#22c55e",
        "Monitor": "#f59e0b",
        "Maintenance Required": "#fb923c",
        "Critical": "#ef4444"
    };

    return colors[status] || "#3b82f6";
}


// ======================================================
// UPDATE PREDICTION RESULTS
// ======================================================

function updatePrediction(data, inputs) {

    const risk = Number(data.fuzzy_risk);

    const status = data.maintenance_status;

    const threshold = Number(data.fuzzy_threshold);

    const alert = data.maintenance_alert;

    if (
        !Number.isFinite(risk) ||
        risk < 0 ||
        risk > 100 ||
        !Number.isFinite(threshold) ||
        !status ||
        typeof alert !== "boolean"
    ) {
        throw new Error(
            "The API returned an invalid prediction result."
        );
    }

    const color = getRiskColor(status);


    // RESULT CARDS

    const riskValue = document.getElementById("riskValue");

    riskValue.textContent = risk.toFixed(2) + " / 100";

    riskValue.style.color = color;


    const statusElement =
        document.getElementById("maintenanceStatus");

    statusElement.textContent = status;

    statusElement.className =
        "result-value " + getStatusClass(status);


    const alertElement =
        document.getElementById("maintenanceAlert");

    alertElement.textContent =
        alert ? "ACTIVE" : "NOT ACTIVE";

    alertElement.style.color =
        alert ? "#ef4444" : "#22c55e";


    // RISK GAUGE

    const gauge = document.getElementById("riskGauge");

    gauge.style.setProperty(
        "--risk-angle",
        (risk * 3.6) + "deg"
    );

    gauge.style.background =
        `conic-gradient(${color} ${risk * 3.6}deg, #26364d 0deg)`;


    document.getElementById("gaugeValue").textContent =
        risk.toFixed(2);


    // ALERT THRESHOLD

    document.getElementById("thresholdValue").textContent =
        threshold + " / 100";

    const fill = document.getElementById("thresholdFill");

    fill.style.width = risk + "%";

    fill.style.background = color;


    const thresholdMessage =
        document.getElementById("thresholdMessage");


    if (alert) {

        thresholdMessage.textContent =
            "The fuzzy risk score has reached or exceeded the " +
            threshold + " alert threshold. A maintenance alert is active.";

    } else {

        thresholdMessage.textContent =
            "The fuzzy risk score is below the " +
            threshold + " alert threshold. No maintenance alert is active.";

    }


    // SENSOR INPUT SUMMARY

    document.getElementById("summaryTorque").textContent =
        inputs.torque + " Nm";

    document.getElementById("summaryRpm").textContent =
        inputs.rpm + " rpm";

    document.getElementById("summaryWear").textContent =
        inputs.wear + " min";

    document.getElementById("summaryBearing").textContent =
        inputs.bearing + " °C";


    // DISPLAY RESULTS

    resultSection.style.display = "block";

    resultSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ======================================================
// FORM SUBMISSION
// ======================================================

fuzzyForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    errorMessage.textContent = "";

    errorMessage.style.display = "none";


    // GET INPUT VALUES

    const inputs = {

        torque: Number(document.getElementById("torque").value),

        rpm: Number(document.getElementById("rpm").value),

        wear: Number(document.getElementById("wear").value),

        bearing: Number(document.getElementById("bearing").value)

    };


    // VALIDATE INPUTS

    for (const [key, value] of Object.entries(inputs)) {

        if (!Number.isFinite(value)) {

            errorMessage.textContent =
                "Please enter valid numeric values for all sensor inputs.";

            errorMessage.style.display = "block";

            return;
        }
    }


    // API REQUEST BODY

    const body = {

        "Torque [Nm]": inputs.torque,

        "Rotational speed [rpm]": inputs.rpm,

        "Tool wear [min]": inputs.wear,

        "Bearing Temperature [°C]": inputs.bearing

    };


    // BUTTON STATE

    predictButton.disabled = true;

    predictButton.textContent = "Evaluating...";

    apiStatus.textContent =
        "Connecting to Fuzzy Logic V2 API...";


    try {

        // SEND REQUEST TO FLASK

        const response = await fetch(
            `${API_URL}/api/fuzzy-predict`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(body)
            }
        );


        const data = await response.json();


        // CHECK API RESPONSE

        if (!response.ok || !data.success) {

            throw new Error(
                data.details ||
                data.error ||
                "Fuzzy prediction failed."
            );
        }


        // UPDATE RESULTS

        updatePrediction(data, inputs);


        apiStatus.textContent =
            "Fuzzy Logic V2 API: Connected successfully";

    }

    catch(error) {

        console.error("Fuzzy prediction error:", error);

        errorMessage.textContent =
            "Prediction error: " + error.message;

        errorMessage.style.display = "block";

        apiStatus.textContent =
            "Fuzzy Logic V2 API: Request failed";

    }

    finally {

        predictButton.disabled = false;

        predictButton.textContent =
            "Evaluate Maintenance Risk";

    }

});
