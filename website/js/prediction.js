
const API_URL = "http://127.0.0.1:5000";

// ======================================================
// 1. DOM ELEMENTS AND CHART INSTANCES
// ======================================================

const form = document.getElementById("predictionForm");
const button = document.getElementById("predictButton");
const resultSection = document.getElementById("result");
const errorMessage = document.getElementById("error-message");

let gaugeChart = null;
let comparisonChart = null;


// ======================================================
// 2. RISK COLORS
// ======================================================

function getRiskColor(risk) {

    switch (String(risk).toLowerCase()) {

        case "low":
            return "#22c55e";

        case "medium":
            return "#f59e0b";

        case "high":
            return "#ef4444";

        default:
            return "#3b82f6";
    }
}


// ======================================================
// 3. UPDATE RESULT CARD COLORS
// ======================================================

function updateResultColors(prediction, risk) {

    const statusElement =
        document.getElementById("machineStatus");

    const riskElement =
        document.getElementById("riskLevel");

    statusElement.className = "result-value";
    riskElement.className = "result-value";

    if (Number(prediction) === 1) {

        statusElement.classList.add("status-failed");

    } else {

        statusElement.classList.add("status-working");

    }

    const riskClasses = {

        low: "risk-low",
        medium: "risk-medium",
        high: "risk-high"

    };

    const selectedClass =
        riskClasses[String(risk).toLowerCase()];

    if (selectedClass) {

        riskElement.classList.add(selectedClass);

    }
}


// ======================================================
// 4. GAUGE CENTER TEXT PLUGIN
// ======================================================

const centerTextPlugin = {

    id: "centerText",

    afterDraw(chart, args, options) {

        const { ctx, chartArea } = chart;

        if (!chartArea) return;

        const centerX =
            (chartArea.left + chartArea.right) / 2;

        const centerY =
            (chartArea.top + chartArea.bottom) / 2;

        ctx.save();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Main percentage

        ctx.font = "bold 32px Arial";
        ctx.fillStyle = "#f8fafc";

        ctx.fillText(
            options.percentage + "%",
            centerX,
            centerY - 15
        );

        // Description

        ctx.font = "12px Arial";
        ctx.fillStyle = "#94a3b8";

        ctx.fillText(
            "Failure Probability",
            centerX,
            centerY + 14
        );

        // Dynamic scale

        ctx.font = "11px Arial";
        ctx.fillStyle = "#60a5fa";

        ctx.fillText(
            "Scale: 0–" + options.scaleMax + "%",
            centerX,
            centerY + 35
        );

        ctx.restore();
    }
};


// ======================================================
// 5. UPDATE CHART HEADINGS
// ======================================================

function updateChartTitles() {

    const headings = document.querySelectorAll(
        ".chart-section h3"
    );

    if (headings.length >= 2) {

        headings[0].textContent =
            "Failure Probability Gauge";

        headings[1].textContent =
            "Failure vs Non-failure Probability";

    }
}


// ======================================================
// 6. DYNAMIC GAUGE SCALE
// ======================================================

function calculateGaugeScale(failure) {

    const scaleOptions = [
        1, 2, 5, 10, 20, 50, 100
    ];

    const requiredScale = failure * 1.25;

    return scaleOptions.find(
        scale => scale >= requiredScale
    ) || 100;
}


// ======================================================
// 7. CREATE AND UPDATE CHARTS
// ======================================================

function updateCharts(failurePercentage, risk) {

    const failure = Math.max(
        0,
        Math.min(100, failurePercentage)
    );

    const nonFailure = 100 - failure;

    const riskColor = getRiskColor(risk);

    updateChartTitles();


    // ==================================================
    // DYNAMIC GAUGE CALCULATION
    // ==================================================

    const scaleMax = calculateGaugeScale(failure);

    const gaugeRemaining = Math.max(
        0,
        scaleMax - failure
    );


    // ==================================================
    // CHART 1: CIRCULAR FAILURE PROBABILITY GAUGE
    // ==================================================

    if (gaugeChart) {

        gaugeChart.destroy();

    }

    gaugeChart = new Chart(

        document.getElementById("probabilityBarChart"),

        {

            type: "doughnut",

            data: {

                labels: [
                    "Failure Probability",
                    "Remaining Gauge Scale"
                ],

                datasets: [{

                    data: [
                        failure,
                        gaugeRemaining
                    ],

                    backgroundColor: [
                        riskColor,
                        "#25344b"
                    ],

                    borderWidth: 0,

                    hoverOffset: 6,

                    spacing: 3

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                cutout: "76%",

                rotation: -90,

                plugins: {

                    legend: {
                        display: false
                    },

                    centerText: {

                        percentage: failure.toFixed(2),

                        scaleMax: scaleMax

                    },

                    tooltip: {

                        callbacks: {

                            label: function(context) {

                                if (context.dataIndex === 0) {

                                    return "Failure probability: " +
                                        failure.toFixed(2) + "%";

                                }

                                return "Remaining gauge scale: " +
                                    gaugeRemaining.toFixed(2) + "%";

                            }

                        }

                    }

                }

            },

            plugins: [centerTextPlugin]

        }

    );


    // ==================================================
    // CHART 2: FAILURE VS NON-FAILURE BAR CHART
    // ==================================================

    if (comparisonChart) {

        comparisonChart.destroy();

    }

    comparisonChart = new Chart(

        document.getElementById("probabilityDoughnutChart"),

        {

            type: "bar",

            data: {

                labels: [
                    "Failure",
                    "Non-failure"
                ],

                datasets: [{

                    label: "Probability",

                    data: [
                        failure,
                        nonFailure
                    ],

                    backgroundColor: [
                        "#ef4444",
                        "#22c55e"
                    ],

                    borderRadius: 9,

                    borderSkipped: false,

                    barThickness: 65

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                layout: {

                    padding: {
                        top: 30,
                        bottom: 5
                    }

                },

                scales: {

                    y: {

                        beginAtZero: true,

                        min: 0,

                        max: 100,

                        ticks: {

                            color: "#94a3b8",

                            stepSize: 20,

                            callback: function(value) {

                                return value + "%";

                            }

                        },

                        grid: {

                            color: "#26364d"

                        }

                    },

                    x: {

                        ticks: {

                            color: "#e2e8f0",

                            font: {
                                size: 13
                            }

                        },

                        grid: {
                            display: false
                        }

                    }

                },

                plugins: {

                    legend: {
                        display: false
                    },

                    tooltip: {

                        callbacks: {

                            label: function(context) {

                                return context.raw.toFixed(2) + "%";

                            }

                        }

                    }

                }

            },

            plugins: [{

                id: "barValueLabels",

                afterDatasetsDraw(chart) {

                    const { ctx } = chart;

                    ctx.save();

                    ctx.font = "bold 13px Arial";

                    ctx.textAlign = "center";

                    ctx.textBaseline = "bottom";

                    chart.data.datasets[0].data.forEach(
                        (value, index) => {

                            const bar =
                                chart.getDatasetMeta(0).data[index];

                            ctx.fillStyle = "#f8fafc";

                            ctx.fillText(

                                value.toFixed(2) + "%",

                                bar.x,

                                Math.max(
                                    chart.chartArea.top + 16,
                                    bar.y - 8
                                )

                            );

                        }
                    );

                    ctx.restore();

                }

            }]

        }

    );

}


// ======================================================
// 8. COLLECT MACHINE INPUTS
// ======================================================

function collectMachineInputs() {

    return {

        "Type":
            document.getElementById("Type").value,

        "Air temperature [K]":
            Number(document.getElementById("air").value),

        "Process temperature [K]":
            Number(document.getElementById("process").value),

        "Rotational speed [rpm]":
            Number(document.getElementById("rpm").value),

        "Torque [Nm]":
            Number(document.getElementById("torque").value),

        "Tool wear [min]":
            Number(document.getElementById("wear").value),

        "Vibration RMS [mm/s]":
            Number(document.getElementById("vibration").value),

        "Bearing Temperature [°C]":
            Number(document.getElementById("bearing").value),

        "Humidity [%]":
            Number(document.getElementById("humidity").value),

        "Lubrication Quality [0-100]":
            Number(document.getElementById("lubrication").value),

        "Temperature Difference [K]":
            Number(document.getElementById("tempDiff").value),

        "Mechanical Power [kW]":
            Number(document.getElementById("power").value),

        "Tool Wear Percentage [%]":
            Number(document.getElementById("wearPercentage").value)

    };

}


// ======================================================
// 9. INPUT VALIDATION
// ======================================================

function validateInputs(input) {

    for (const [key, value] of Object.entries(input)) {

        if (key === "Type") {

            if (!["L", "M", "H"].includes(value)) {

                return "Invalid machine type.";

            }

            continue;

        }

        if (!Number.isFinite(value)) {

            return `Please enter a valid number for ${key}.`;

        }

    }

    return null;

}


// ======================================================
// 10. PREDICTION FORM SUBMISSION
// ======================================================

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    errorMessage.textContent = "";

    resultSection.style.display = "none";


    // Collect inputs

    const input = collectMachineInputs();


    // Validate inputs

    const validationError = validateInputs(input);

    if (validationError) {

        errorMessage.textContent = validationError;

        return;

    }


    button.disabled = true;

    button.textContent = "Analyzing Machine...";


    try {

        // Send data to Flask backend

        const response = await fetch(

            `${API_URL}/api/predict`,

            {

                method: "POST",

                headers: {

                    "Content-Type": "application/json"

                },

                body: JSON.stringify(input)

            }

        );


        const data = await response.json();


        if (!response.ok) {

            throw new Error(

                data.error ||
                data.message ||
                "Prediction request failed."

            );

        }


        // Read prediction results

        const prediction = Number(data.prediction);

        const failurePercentage =
            Number(data.failure_percentage);

        const machineStatus = data.machine_status;

        const riskLevel = data.risk_level;


        // Validate API response

        if (

            !Number.isFinite(failurePercentage) ||

            failurePercentage < 0 ||

            failurePercentage > 100 ||

            ![0, 1].includes(prediction) ||

            !["Working", "Failed"].includes(machineStatus) ||

            !["Low", "Medium", "High"].includes(riskLevel)

        ) {

            throw new Error(
                "The API returned an unexpected prediction response."
            );

        }


        // Update machine status

        document.getElementById("machineStatus").textContent =
            machineStatus;


        // Update failure probability

        document.getElementById("failureProbability").textContent =
            failurePercentage.toFixed(2) + "%";


        // Update risk level

        document.getElementById("riskLevel").textContent =
            riskLevel;


        // Update result colors

        updateResultColors(
            prediction,
            riskLevel
        );


        // Update prediction message

        document.getElementById("predictionMessage").textContent =

            prediction === 1

                ? "The model predicts machine failure. Inspect the machine and review its operating conditions."

                : "The model predicts normal operation. Continue routine monitoring.";


        // Update charts

        updateCharts(
            failurePercentage,
            riskLevel
        );


        // Display results

        resultSection.style.display = "block";

        resultSection.scrollIntoView({

            behavior: "smooth",

            block: "start"

        });


    } catch(error) {

        errorMessage.textContent =

            "Unable to generate prediction: " +
            error.message +
            ". Check that the Flask backend is running.";


    } finally {

        button.disabled = false;

        button.textContent = "Predict Machine Condition";

    }

});
