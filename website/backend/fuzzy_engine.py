
import json
from itertools import product
from pathlib import Path

import numpy as np
import skfuzzy as fuzz
from skfuzzy import control as ctrl


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

FUZZY_CONFIG_DIR = (
    BASE_DIR.parent.parent
    / "model_results"
    / "fuzzy_logic_v2"
)

MEMBERSHIP_FILE = (
    FUZZY_CONFIG_DIR
    / "fuzzy_v2_membership_parameters.json"
)

THRESHOLD_FILE = (
    FUZZY_CONFIG_DIR
    / "fuzzy_v2_best_threshold.json"
)

UNIVERSE_SIZE = 1000

with open(MEMBERSHIP_FILE, "r", encoding="utf-8") as file:
    membership_parameters = json.load(file)

with open(THRESHOLD_FILE, "r", encoding="utf-8") as file:
    threshold_config = json.load(file)

FUZZY_THRESHOLD = int(threshold_config["best_threshold"])


# ============================================================
# 1. INPUT VARIABLES
# ============================================================

torque = ctrl.Antecedent(
    np.linspace(
        membership_parameters["torque"]["min"],
        membership_parameters["torque"]["max"],
        UNIVERSE_SIZE
    ),
    "torque"
)

rpm = ctrl.Antecedent(
    np.linspace(
        membership_parameters["rpm"]["min"],
        membership_parameters["rpm"]["max"],
        UNIVERSE_SIZE
    ),
    "rpm"
)

wear = ctrl.Antecedent(
    np.linspace(
        membership_parameters["wear"]["min"],
        membership_parameters["wear"]["max"],
        UNIVERSE_SIZE
    ),
    "wear"
)

bearing_temp = ctrl.Antecedent(
    np.linspace(
        membership_parameters["bearing_temp"]["min"],
        membership_parameters["bearing_temp"]["max"],
        UNIVERSE_SIZE
    ),
    "bearing_temp"
)


# ============================================================
# 2. TORQUE MEMBERSHIP FUNCTIONS
# ============================================================

p = membership_parameters["torque"]

torque["low"] = fuzz.trapmf(
    torque.universe,
    [p["min"], p["min"], p["q10"], p["q35"]]
)

torque["medium"] = fuzz.trapmf(
    torque.universe,
    [p["q20"], p["q40"], p["q60"], p["q80"]]
)

torque["high"] = fuzz.trapmf(
    torque.universe,
    [p["q65"], p["q90"], p["max"], p["max"]]
)


# ============================================================
# 3. ROTATIONAL SPEED MEMBERSHIP FUNCTIONS
# ============================================================

p = membership_parameters["rpm"]

rpm["low"] = fuzz.trapmf(
    rpm.universe,
    [p["min"], p["min"], p["q10"], p["q30"]]
)

rpm["normal"] = fuzz.trapmf(
    rpm.universe,
    [p["q20"], p["q35"], p["q65"], p["q80"]]
)

rpm["high"] = fuzz.trapmf(
    rpm.universe,
    [p["q70"], p["q90"], p["max"], p["max"]]
)


# ============================================================
# 4. TOOL WEAR MEMBERSHIP FUNCTIONS
# ============================================================

p = membership_parameters["wear"]

wear["low"] = fuzz.trapmf(
    wear.universe,
    [p["min"], p["min"], p["q10"], p["q35"]]
)

wear["medium"] = fuzz.trapmf(
    wear.universe,
    [p["q20"], p["q40"], p["q60"], p["q80"]]
)

wear["high"] = fuzz.trapmf(
    wear.universe,
    [p["q65"], p["q90"], p["max"], p["max"]]
)


# ============================================================
# 5. BEARING TEMPERATURE MEMBERSHIP FUNCTIONS
# ============================================================

p = membership_parameters["bearing_temp"]

bearing_temp["normal"] = fuzz.trapmf(
    bearing_temp.universe,
    [p["min"], p["min"], p["q10"], p["q35"]]
)

bearing_temp["elevated"] = fuzz.trapmf(
    bearing_temp.universe,
    [p["q20"], p["q40"], p["q60"], p["q80"]]
)

bearing_temp["critical"] = fuzz.trapmf(
    bearing_temp.universe,
    [p["q65"], p["q90"], p["max"], p["max"]]
)


# ============================================================
# 6. OUTPUT: MAINTENANCE RISK
# ============================================================

maintenance_risk = ctrl.Consequent(
    np.arange(0, 101, 1),
    "maintenance_risk"
)

maintenance_risk["low"] = fuzz.trapmf(
    maintenance_risk.universe,
    [0, 0, 12, 28]
)

maintenance_risk["moderate"] = fuzz.trimf(
    maintenance_risk.universe,
    [15, 38, 60]
)

maintenance_risk["high"] = fuzz.trimf(
    maintenance_risk.universe,
    [48, 70, 88]
)

maintenance_risk["critical"] = fuzz.trapmf(
    maintenance_risk.universe,
    [78, 90, 100, 100]
)


# ============================================================
# 7. ORIGINAL 81-RULE GENERATION SYSTEM
# ============================================================

term_risk = {
    "torque": {
        "low": 0,
        "medium": 1,
        "high": 2
    },
    "rpm": {
        "low": 1,
        "normal": 0,
        "high": 1
    },
    "wear": {
        "low": 0,
        "medium": 1,
        "high": 2
    },
    "bearing_temp": {
        "normal": 0,
        "elevated": 1,
        "critical": 2
    }
}

weights = {
    "torque": 0.30,
    "rpm": 0.15,
    "wear": 0.30,
    "bearing_temp": 0.25
}

term_options = {
    "torque": ["low", "medium", "high"],
    "rpm": ["low", "normal", "high"],
    "wear": ["low", "medium", "high"],
    "bearing_temp": ["normal", "elevated", "critical"]
}

input_variables = {
    "torque": torque,
    "rpm": rpm,
    "wear": wear,
    "bearing_temp": bearing_temp
}

rules = []

for combination in product(
    term_options["torque"],
    term_options["rpm"],
    term_options["wear"],
    term_options["bearing_temp"]
):

    torque_term, rpm_term, wear_term, temp_term = combination

    selected_terms = {
        "torque": torque_term,
        "rpm": rpm_term,
        "wear": wear_term,
        "bearing_temp": temp_term
    }

    severities = {
        key: term_risk[key][term]
        for key, term in selected_terms.items()
    }

    weighted_average = sum(
        weights[key] * severities[key]
        for key in severities
    )

    maximum_severity = max(severities.values())

    combined_severity = (
        0.60 * maximum_severity
        + 0.40 * weighted_average
    )

    if combined_severity < 0.45:
        output_term = "low"

    elif combined_severity < 0.95:
        output_term = "moderate"

    elif combined_severity < 1.45:
        output_term = "high"

    else:
        output_term = "critical"

    antecedent = (
        input_variables["torque"][torque_term]
        & input_variables["rpm"][rpm_term]
        & input_variables["wear"][wear_term]
        & input_variables["bearing_temp"][temp_term]
    )

    rules.append(
        ctrl.Rule(
            antecedent,
            maintenance_risk[output_term]
        )
    )

if len(rules) != 81:
    raise RuntimeError(
        f"Expected 81 fuzzy rules, generated {len(rules)}"
    )


# ============================================================
# 8. BUILD CONTROL SYSTEM
# ============================================================

fuzzy_control_system_v2 = ctrl.ControlSystem(rules)


# ============================================================
# 9. PREDICTION FUNCTION
# ============================================================

def predict_fuzzy_risk_v2(
    torque_value,
    rpm_value,
    wear_value,
    bearing_temp_value
):

    simulation = ctrl.ControlSystemSimulation(
        fuzzy_control_system_v2
    )

    values = {
        "torque": torque_value,
        "rpm": rpm_value,
        "wear": wear_value,
        "bearing_temp": bearing_temp_value
    }

    for key, value in values.items():

        params = membership_parameters[key]
        value = float(value)

        if not np.isfinite(value):
            raise ValueError(
                f"Invalid input for {key}: {value}"
            )

        if value < params["min"] or value > params["max"]:
            raise ValueError(
                f"{key} value {value} is outside the "
                f"training range "
                f"[{params['min']:.3f}, {params['max']:.3f}]"
            )

        simulation.input[key] = value

    simulation.compute()

    risk = float(
        simulation.output["maintenance_risk"]
    )

    if risk < 25:
        status = "Normal"

    elif risk < 50:
        status = "Monitor"

    elif risk < 75:
        status = "Maintenance Required"

    else:
        status = "Critical"

    return round(risk, 2), status


# ============================================================
# 10. PUBLIC PREDICTION INTERFACE
# ============================================================

def predict_fuzzy(data):

    risk, status = predict_fuzzy_risk_v2(
        torque_value=data["Torque [Nm]"],
        rpm_value=data["Rotational speed [rpm]"],
        wear_value=data["Tool wear [min]"],
        bearing_temp_value=data["Bearing Temperature [°C]"]
    )

    return {
        "fuzzy_risk": risk,
        "maintenance_status": status,
        "fuzzy_threshold": FUZZY_THRESHOLD,
        "maintenance_alert": risk >= FUZZY_THRESHOLD
    }


def get_fuzzy_info():

    return {
        "model": "Fuzzy Logic V2",
        "rule_count": len(rules),
        "input_count": 4,
        "output": "Maintenance Risk (0-100)",
        "threshold": FUZZY_THRESHOLD,
        "status": "online"
    }


print(
    f"Fuzzy Logic V2 loaded successfully. "
    f"Rules: {len(rules)}, "
    f"Threshold: {FUZZY_THRESHOLD}"
)
