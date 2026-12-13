
// ============================================================
// MAINTAI - PREDICTIVE MAINTENANCE ANALYTICS
// CORRECTED DATA ANALYTICS DASHBOARD
// ============================================================

// Resolve the data folder relative to index.html
const DATA_PATH = new URL("data/", document.baseURI);

// Chart instances
let failureChart = null;
let failureModeChart = null;
let datasetChart = null;
let classBalancingChart = null;
let sensorChart = null;

// Loaded datasets
let originalData = [];
let expandedData = [];
let validationData = [];
let balancedTrainingData = [];
let modelMetricsData = [];

// Chart colors
const chartColors = {
    blue: "#3b82f6",
    cyan: "#22d3ee",
    green: "#22c55e",
    red: "#ef4444",
    orange: "#f59e0b",
    purple: "#a78bfa",
    muted: "#64748b"
};


// ============================================================
// 1. INITIALIZE CHART DEFAULTS
// ============================================================

function initializeChartDefaults() {

    if (typeof Chart === "undefined") {
        throw new Error("Chart.js is not loaded. Check the Chart.js script in index.html.");
    }

    Chart.defaults.color = "#94a3b8";
    Chart.defaults.font.family = "Inter, sans-serif";
    Chart.defaults.font.size = 11;

    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.padding = 18;
}


// ============================================================
// 2. HELPER FUNCTIONS
// ============================================================

function getValue(row, column) {

    if (!row || !column) return null;

    const key = Object.keys(row).find(
        k => k.trim().toLowerCase() === column.trim().toLowerCase()
    );

    return key === undefined ? null : row[key];
}


function getNumber(row, column) {

    const value = getValue(row, column);

    if (value === null || value === undefined || value === "") {
        return 0;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : 0;
}


function formatNumber(value) {

    return Number(value).toLocaleString("en-IN");
}


function calculateMean(rows, column) {

    const values = rows
        .map(row => {
            const value = getValue(row, column);

            if (value === null || value === "") {
                return NaN;
            }

            return Number(value);
        })
        .filter(Number.isFinite);

    if (values.length === 0) return null;

    return values.reduce((sum, value) => sum + value, 0) / values.length;
}


function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}


function getCanvas(id) {

    const canvas = document.getElementById(id);

    if (!canvas) {
        console.warn("Dashboard canvas not found:", id);
        return null;
    }

    return canvas;
}


function showError(message) {

    console.error("MaintAI Dashboard:", message);

    const container = document.querySelector(".main-content") ||
                      document.body;

    let error = document.getElementById("dashboardError");

    if (!error) {
        error = document.createElement("div");
        error.id = "dashboardError";
        container.prepend(error);
    }

    error.style.cssText = `
        background:#4c2029;
        color:#fecaca;
        padding:14px;
        margin:15px 0;
        border-radius:8px;
        font-size:13px;
        line-height:1.6;
    `;

    error.textContent = "Dashboard loading error: " + message;
}


function hideError() {

    const error = document.getElementById("dashboardError");

    if (error) {
        error.remove();
    }
}


// ============================================================
// 3. CSV LOADING - CORRECTED
// ============================================================

async function loadCSV(filename) {

    const fileURL = new URL(filename, DATA_PATH);

    console.log("Loading CSV:", fileURL.href);

    const response = await fetch(fileURL.href, {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error(
            filename + " could not be loaded. HTTP status: " +
            response.status + ". Check website/data/"
        );
    }

    const csvText = await response.text();

    if (!csvText || csvText.trim().length === 0) {
        throw new Error(filename + " is empty.");
    }

    if (typeof Papa === "undefined") {
        throw new Error("PapaParse is not loaded. Check the PapaParse script in index.html.");
    }

    const results = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        transformHeader: header => header.trim()
    });

    if (results.errors && results.errors.length > 0) {
        console.warn("CSV parsing warnings:", filename, results.errors);
    }

    if (!results.data || results.data.length === 0) {
        throw new Error(filename + " contains no valid records.");
    }

    console.log(
        "CSV loaded successfully:",
        filename,
        "| Records:",
        results.data.length
    );

    return results.data;
}


// ============================================================
// 4. INITIALIZE DASHBOARD
// ============================================================

async function initializeDashboard() {

    try {

        console.log("====================================");
        console.log("MaintAI Dashboard Started");
        console.log("====================================");

        initializeChartDefaults();

        const [
            original,
            expanded,
            validation,
            balanced,
            metrics
        ] = await Promise.all([

            loadCSV("original_dataset.csv"),
            loadCSV("expanded_dataset.csv"),
            loadCSV("validation.csv"),
            loadCSV("balanced_training.csv"),
            loadCSV("model_metrics.csv")

        ]);

        originalData = original;
        expandedData = expanded;
        validationData = validation;
        balancedTrainingData = balanced;
        modelMetricsData = metrics;

        console.log("====================================");
        console.log("ALL DATASETS LOADED SUCCESSFULLY");
        console.log("====================================");

        console.table({
            "Original Dataset": originalData.length,
            "Expanded Dataset": expandedData.length,
            "Validation Dataset": validationData.length,
            "Balanced Training Dataset": balancedTrainingData.length,
            "Model Metrics": modelMetricsData.length
        });

        hideError();

        updateDashboard();

        console.log("MaintAI Dashboard Initialized Successfully.");

    } catch (error) {

        showError(error.message || "Unknown error while loading datasets.");

        console.error(error);
    }
}


// ============================================================
// 5. UPDATE ALL DASHBOARD COMPONENTS
// ============================================================

function updateDashboard() {

    updateKPIs();

    createFailureChart();

    createFailureModeChart();

    createDatasetChart();

    createClassBalancingChart();

    updateBalancingSummary();

    createSensorChart();

    createCorrelationTable();

    updateDatasetInformation();
}


// ============================================================
// 6. KPI CARDS
// ============================================================

function updateKPIs() {

    const total = originalData.length;

    const failed = originalData.filter(
        row => getNumber(row, "Machine failure") === 1
    ).length;

    const working = total - failed;

    const failureRate = total > 0
        ? (failed / total) * 100
        : 0;

    setText("totalRecords", formatNumber(expandedData.length));

    setText("failureRate", failureRate.toFixed(2) + "%");

    setText("workingMachines", formatNumber(working));

    setText("failedMachines", formatNumber(failed));
}


// ============================================================
// 7. ORIGINAL MACHINE FAILURE DISTRIBUTION
// ============================================================

function createFailureChart() {

    const ctx = getCanvas("failureChart");

    if (!ctx) return;

    const working = originalData.filter(
        row => getNumber(row, "Machine failure") === 0
    ).length;

    const failed = originalData.filter(
        row => getNumber(row, "Machine failure") === 1
    ).length;

    if (failureChart) failureChart.destroy();

    failureChart = new Chart(ctx, {

        type: "doughnut",

        data: {
            labels: ["Working", "Failed"],

            datasets: [{
                data: [working, failed],

                backgroundColor: [
                    chartColors.green,
                    chartColors.red
                ],

                borderWidth: 0,
                hoverOffset: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "72%",

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {

                            const total = context.dataset.data.reduce(
                                (a, b) => a + b, 0
                            );

                            const percentage = total > 0
                                ? context.raw / total * 100
                                : 0;

                            return `${context.label}: ${formatNumber(context.raw)} (${percentage.toFixed(2)}%)`;
                        }
                    }
                }
            }
        }
    });
}


// ============================================================
// 8. FAILURE MODE DISTRIBUTION
// ============================================================

function createFailureModeChart() {

    const ctx = getCanvas("failureModeChart");

    if (!ctx) return;

    const modes = [
        { key: "TWF", label: "Tool Wear" },
        { key: "HDF", label: "Heat Dissipation" },
        { key: "PWF", label: "Power Failure" },
        { key: "OSF", label: "Overstrain" },
        { key: "RNF", label: "Random Failure" }
    ];

    const counts = modes.map(mode => {

        return originalData.filter(
            row => getNumber(row, mode.key) === 1
        ).length;

    });

    if (failureModeChart) failureModeChart.destroy();

    failureModeChart = new Chart(ctx, {

        type: "bar",

        data: {
            labels: modes.map(mode => mode.label),

            datasets: [{
                label: "Failure Mode Occurrences",

                data: counts,

                backgroundColor: [
                    chartColors.blue,
                    chartColors.cyan,
                    chartColors.purple,
                    chartColors.orange,
                    chartColors.red
                ],

                borderRadius: 6,
                maxBarThickness: 38
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            `Occurrences: ${context.raw}`
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,

                    grid: {
                        color: "#263449"
                    },

                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}


// ============================================================
// 9. ORIGINAL VERSUS SIMULATED DATASET
// ============================================================

function createDatasetChart() {

    const ctx = getCanvas("datasetChart");

    if (!ctx) return;

    let originalCount = 0;
    let simulatedCount = 0;
    let unknownCount = 0;

    expandedData.forEach(row => {

        const origin = String(
            getValue(row, "Record Origin") || ""
        ).trim().toLowerCase();

        if (origin.includes("original")) {

            originalCount++;

        } else if (
            origin.includes("simulat") ||
            origin.includes("synthet")
        ) {

            simulatedCount++;

        } else {

            unknownCount++;
        }
    });

    const labels = ["Original", "Simulated"];
    const values = [originalCount, simulatedCount];
    const colors = [chartColors.blue, chartColors.purple];

    if (unknownCount > 0) {

        labels.push("Unclassified");
        values.push(unknownCount);
        colors.push(chartColors.orange);
    }

    if (datasetChart) datasetChart.destroy();

    datasetChart = new Chart(ctx, {

        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Number of Records",

                data: values,

                backgroundColor: colors,

                borderRadius: 7,
                maxBarThickness: 65
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,

                    grid: {
                        color: "#263449"
                    },

                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });

    console.log("Dataset provenance:", {
        originalCount,
        simulatedCount,
        unknownCount
    });
}


// ============================================================
// 10. CLASS BALANCING ANALYSIS
// ============================================================

function createClassBalancingChart() {

    const ctx = getCanvas("classBalancingChart");

    if (!ctx) return;

    const originalWorking = originalData.filter(
        row => getNumber(row, "Machine failure") === 0
    ).length;

    const originalFailed = originalData.filter(
        row => getNumber(row, "Machine failure") === 1
    ).length;

    const balancedWorking = balancedTrainingData.filter(
        row => getNumber(row, "Machine failure") === 0
    ).length;

    const balancedFailed = balancedTrainingData.filter(
        row => getNumber(row, "Machine failure") === 1
    ).length;

    const originalTotal = originalWorking + originalFailed;
    const balancedTotal = balancedWorking + balancedFailed;

    if (originalTotal === 0 || balancedTotal === 0) {
        console.warn("Unable to calculate class balancing percentages.");
        return;
    }

    const originalWorkingPct =
        originalWorking / originalTotal * 100;

    const originalFailedPct =
        originalFailed / originalTotal * 100;

    const balancedWorkingPct =
        balancedWorking / balancedTotal * 100;

    const balancedFailedPct =
        balancedFailed / balancedTotal * 100;

    if (classBalancingChart) {
        classBalancingChart.destroy();
    }

    classBalancingChart = new Chart(ctx, {

        type: "bar",

        data: {
            labels: [
                "Original Dataset",
                "Balanced Training"
            ],

            datasets: [
                {
                    label: "Working",

                    data: [
                        originalWorkingPct,
                        balancedWorkingPct
                    ],

                    backgroundColor: chartColors.green,
                    borderRadius: 6
                },

                {
                    label: "Failed",

                    data: [
                        originalFailedPct,
                        balancedFailedPct
                    ],

                    backgroundColor: chartColors.red,
                    borderRadius: 6
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            `${context.dataset.label}: ${context.raw.toFixed(2)}%`
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,
                    max: 100,

                    title: {
                        display: true,
                        text: "Percentage (%)"
                    },

                    grid: {
                        color: "#263449"
                    },

                    ticks: {
                        callback: value => value + "%"
                    }
                }
            }
        }
    });

    console.log("Class balancing analysis:", {
        original: {
            working: originalWorking,
            failed: originalFailed,
            total: originalTotal
        },

        balancedTraining: {
            working: balancedWorking,
            failed: balancedFailed,
            total: balancedTotal
        }
    });
}


// ============================================================
// 11. BALANCING SUMMARY
// ============================================================

function updateBalancingSummary() {

    const originalWorking = originalData.filter(
        row => getNumber(row, "Machine failure") === 0
    ).length;

    const originalFailed = originalData.filter(
        row => getNumber(row, "Machine failure") === 1
    ).length;

    const balancedWorking = balancedTrainingData.filter(
        row => getNumber(row, "Machine failure") === 0
    ).length;

    const balancedFailed = balancedTrainingData.filter(
        row => getNumber(row, "Machine failure") === 1
    ).length;

    const balancedTotal = balancedWorking + balancedFailed;

    const workingPct = balancedTotal > 0
        ? balancedWorking / balancedTotal * 100
        : 0;

    const failedPct = balancedTotal > 0
        ? balancedFailed / balancedTotal * 100
        : 0;

    setText("originalWorkingCount", formatNumber(originalWorking));

    setText("originalFailedCount", formatNumber(originalFailed));

    setText(
        "balancedWorkingCount",
        `${formatNumber(balancedWorking)} (${workingPct.toFixed(2)}%)`
    );

    setText(
        "balancedFailedCount",
        `${formatNumber(balancedFailed)} (${failedPct.toFixed(2)}%)`
    );

    setText("balancedTotalCount", formatNumber(balancedTotal));
}


// ============================================================
// 12. SENSOR COMPARISON
// ============================================================

function createSensorChart() {

    const ctx = getCanvas("sensorChart");

    if (!ctx) return;

    const sensors = [
        "Torque [Nm]",
        "Rotational speed [rpm]",
        "Tool wear [min]",
        "Bearing Temperature [°C]"
    ];

    const working = validationData.filter(
        row => getNumber(row, "Machine failure") === 0
    );

    const failed = validationData.filter(
        row => getNumber(row, "Machine failure") === 1
    );

    const workingMeans = sensors.map(
        sensor => calculateMean(working, sensor)
    );

    const failedMeans = sensors.map(
        sensor => calculateMean(failed, sensor)
    );

    if (sensorChart) sensorChart.destroy();

    sensorChart = new Chart(ctx, {

        type: "bar",

        data: {
            labels: [
                "Torque",
                "Rotational Speed",
                "Tool Wear",
                "Bearing Temp."
            ],

            datasets: [
                {
                    label: "Working Machines",

                    data: workingMeans,

                    backgroundColor: chartColors.green,
                    borderRadius: 5
                },

                {
                    label: "Failed Machines",

                    data: failedMeans,

                    backgroundColor: chartColors.red,
                    borderRadius: 5
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {

                            const value = context.raw;

                            return `${context.dataset.label}: ${
                                value === null ? "Unavailable" : value.toFixed(2)
                            }`;
                        }
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,

                    grid: {
                        color: "#263449"
                    }
                }
            }
        }
    });
}


// ============================================================
// 13. SENSOR CORRELATION
// ============================================================

function calculateCorrelation(rows, columnA, columnB) {

    const pairs = rows.map(row => {

        const a = getValue(row, columnA);
        const b = getValue(row, columnB);

        return [Number(a), Number(b)];

    }).filter(pair =>
        Number.isFinite(pair[0]) &&
        Number.isFinite(pair[1])
    );

    const n = pairs.length;

    if (n < 2) return 0;

    const meanA = pairs.reduce(
        (sum, pair) => sum + pair[0], 0
    ) / n;

    const meanB = pairs.reduce(
        (sum, pair) => sum + pair[1], 0
    ) / n;

    let numerator = 0;
    let denominatorA = 0;
    let denominatorB = 0;

    pairs.forEach(pair => {

        const da = pair[0] - meanA;
        const db = pair[1] - meanB;

        numerator += da * db;
        denominatorA += da * da;
        denominatorB += db * db;
    });

    const denominator = Math.sqrt(
        denominatorA * denominatorB
    );

    return denominator === 0 ? 0 : numerator / denominator;
}


function getCorrelationColor(value) {

    const intensity = Math.min(
        255,
        Math.round(Math.abs(value) * 180)
    );

    if (value >= 0) {
        return `rgb(25, ${55 + intensity / 2}, ${110 + intensity / 2})`;
    }

    return `rgb(${110 + intensity / 2}, 35, 45)`;
}


function createCorrelationTable() {

    const container = document.getElementById("correlationContainer");

    if (!container) {
        console.warn("correlationContainer not found.");
        return;
    }

    const sensors = [
        "Torque [Nm]",
        "Rotational speed [rpm]",
        "Tool wear [min]",
        "Bearing Temperature [°C]"
    ];

    const labels = [
        "Torque",
        "RPM",
        "Tool Wear",
        "Bearing Temp."
    ];

    let html = `
        <table class="correlation-table">
            <thead>
                <tr>
                    <th></th>
    `;

    labels.forEach(label => {
        html += `<th>${label}</th>`;
    });

    html += `
                </tr>
            </thead>
            <tbody>
    `;

    sensors.forEach((sensorA, i) => {

        html += `<tr><th>${labels[i]}</th>`;

        sensors.forEach(sensorB => {

            const value = calculateCorrelation(
                validationData,
                sensorA,
                sensorB
            );

            const color = getCorrelationColor(value);

            html += `
                <td style="background:${color}">
                    ${value.toFixed(2)}
                </td>
            `;
        });

        html += "</tr>";
    });

    html += `
            </tbody>
        </table>
    `;

    container.innerHTML = html;
}


// ============================================================
// 14. DATASET INFORMATION
// ============================================================

function updateDatasetInformation() {

    setText(
        "expandedDatasetCount",
        formatNumber(expandedData.length)
    );

    setText(
        "validationDatasetCount",
        formatNumber(validationData.length)
    );
}


// ============================================================
// 15. START DASHBOARD
// ============================================================

function startDashboard() {

    console.log("MaintAI Dashboard Started.");

    initializeDashboard();
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        startDashboard,
        { once: true }
    );

} else {

    startDashboard();
}
