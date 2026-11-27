from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import math
import pandas as pd
from fastapi import HTTPException

# Create the FastAPI application
app = FastAPI(title="Spendsight ML API")

# Load the trained forecasting model
forecast_model = joblib.load("spendsight_gradient_boosting.pkl")

# Load the category statistics used for anomaly detection
category_stats = joblib.load("spendsight_category_stats.pkl")


# Load complete monthly spending data
monthly_spending = pd.read_csv("spendsight_monthly_spending.csv")

# Convert Month column into dates
monthly_spending["Month"] = pd.to_datetime(
    monthly_spending["Month"].astype(str),
    format="%Y-%m"
)

# Sort monthly spending data
monthly_spending = monthly_spending.sort_values(
    "Month"
).reset_index(drop=True)


# Define the input format for anomaly detection
class AnomalyRequest(BaseModel):
    amount: float
    category: str

# Define the input format for spending prediction
class ForecastRequest(BaseModel):
    month_number: int

# Anomaly detection function
def detect_anomaly(amount, category):

    # Find statistics for the given category
    stats = category_stats[category_stats["Category"] == category]

    # Handle categories not present in our dataset
    if stats.empty:
        return {
            "Category": category,
            "Amount": amount,
            "Z_Score": None,
            "Result": "Unknown category"
        }

    # Get the category's average and standard deviation
    average = stats["Average_Amount"].values[0]
    std = stats["Std_Amount"].values[0]

    # Handle missing or zero standard deviation
    if std == 0 or math.isnan(std):
        return {
            "Category": category,
            "Amount": amount,
            "Z_Score": None,
            "Result": "Cannot calculate anomaly"
        }

    # Calculate the Z-score
    z_score = (amount - average) / std

    # Decide whether the transaction is unusual
    if abs(z_score) > 2:
        result = "Potential Anomaly"
    else:
        result = "Normal Transaction"

    # Return the result
    return {
        "Category": category,
        "Amount": amount,
        "Z_Score": round(z_score, 2),
        "Result": result
    }


# Home endpoint
@app.get("/")
def home():
    return {"message": "Welcome to Spendsight ML API"}


# Anomaly detection endpoint
@app.post("/detect-anomaly")
def detect_anomaly_api(request: AnomalyRequest):
    return detect_anomaly(request.amount, request.category)

# Spending prediction endpoint
@app.post("/predict-spend")
def predict_spend(data: dict):

    # Get monthly spending totals sent by the backend
    monthly_totals = data.get("monthly_totals", [])

    # Check that we received exactly 3 months
    if len(monthly_totals) != 3:
        raise HTTPException(
            status_code=400,
            detail="Please provide spending data for 3 months"
        )

    # Calculate average monthly spending
    prediction = sum(monthly_totals) / 3

    # Get forecast month
    forecast_month = data.get("forecast_month")

    return {
        "Forecast_Month": forecast_month,
        "Predicted_Spending": round(float(prediction), 2),
        "Forecast_Method": "3-Month Moving Average",
        "Currency": "INR"
    }