# SmartExpense – Intelligent Expense Tracker

SmartExpense is a full-stack, cloud-based expense management application designed to help users track daily expenses, manage budgets, monitor upcoming events, and gain intelligent insights into their spending habits.

The application integrates anomaly detection using the Z-score method to identify unusual transactions and spending forecasting using a 3-month moving average to estimate future expenses.

## 🚀 Live Demo

**[Explore SmartExpense](https://expensetracker-seven-drab.vercel.app/)**

## ✨ Key Features

- **Interactive Dashboard:** Overview of monthly expenses, remaining budget, upcoming events, and predicted spending.
- **Expense Management:** Add, edit, delete, and categorize transactions.
- **Budget Tracking:** Monitor spending against monthly budget limits.
- **Anomaly Detection:** Identify potentially unusual financial transactions.
- **Spending Prediction:** Forecast upcoming monthly expenses using historical spending data.
- **Event Management:** Organize and track upcoming financial events.
- **Notes Management:** Store important financial reminders.
- **Cloud Storage:** Persistent data storage using MongoDB Atlas.

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Analytics & ML | Python, Pandas, NumPy, Scikit-learn |
| ML API | FastAPI, Uvicorn |
| Frontend Hosting | Vercel |
| Backend & ML Hosting | Render |
| Version Control | Git & GitHub |

## 🏗️ System Architecture

The frontend communicates with the Node.js backend through REST APIs. The backend manages database operations using MongoDB Atlas and communicates with the Python FastAPI service for anomaly detection and spending prediction.

## 🌐 Deployment

- **Frontend:** [SmartExpense Live Website](https://expensetracker-seven-drab.vercel.app/)
- **Backend:** [Node.js REST API](https://expensetracker-backend-42of.onrender.com/)
- **ML Service:** [FastAPI Documentation](https://expensetracker-ml.onrender.com/docs)

## 🔮 Future Enhancements

- Secure user authentication and registration.
- Personalized financial recommendations.
- User-specific financial data management.
- Advanced machine learning forecasting models.
- Improved financial visualizations and reporting.

## 📌 Project Status

Successfully deployed as a functional cloud-based prototype with integrated expense management, anomaly detection, and spending forecasting.

*Note: The application is currently intended for demonstration purposes. Use sample data only. Free-tier hosting may cause delays during initial requests.*
⭐ *ExpenseTracker — turning expense tracking into smarter financial planning.*
