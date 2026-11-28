const express = require("express");
const { connectDB, getDB } = require("./db");
const { ObjectId } = require("mongodb");
const cors = require("cors");
// Create the Express application
const app = express();
app.use(cors());
// Allow the backend to read JSON request data
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to Spendsight Backend"
    });
});

// Forward anomaly detection requests to the ML API
app.post("/detect-anomaly", async (req, res) => {
    try {
        const response = await fetch("https://expensetracker-ml.onrender.com/detect-anomaly", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(req.body)
        });

        const result = await response.json();
        res.status(response.status).json(result);

    } catch (error) {
        res.status(500).json({
            error: "Could not connect to Spendsight ML API"
        });
    }
});



// Forward actual monthly spending data to the ML API
app.post("/predict-spend", async (req, res) => {
    try {
        // Get all transactions from MongoDB
        const transactions = await getDB()
            .collection("transactions")
            .find({})
            .toArray();

        // Get current date
        const today = new Date();
        const currentMonth = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );
        // Prepare totals for the latest 3 months, including current month
const monthlyTotals = [];

for (let i = 2; i >= 0; i--) {
    const monthDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() - i,
        1
    );

    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    let total = 0;

    transactions.forEach(txn => {
        const txnDate = new Date(txn.date);

        if (
            txnDate.getFullYear() === year &&
            txnDate.getMonth() === month
        ) {
            total += Number(txn.amount) || 0;
        }
    });

    monthlyTotals.push(total);
}

console.log("Latest 3 months spending:", monthlyTotals);
        // Find the next forecast month
        const forecastDate = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() + 1,
            1
        );

        const forecastMonth = forecastDate.toLocaleString("en-IN", {
            month: "long",
            year: "numeric"
        });

        // Send monthly totals to ML API
        const response = await fetch("https://expensetracker-ml.onrender.com/predict-spend", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                monthly_totals: monthlyTotals,
                forecast_month: forecastMonth
            })
        });

        const result = await response.json();
        res.status(response.status).json(result);

    } catch (error) {
        console.error("Prediction error:", error);

        res.status(500).json({
            error: "Could not calculate spending prediction"
        });
    }
});




// Add a new transaction to MongoDB
app.post("/transactions", async (req, res) => {
    try {
        const { merchant, category, amount, date, entryType } = req.body;

        // Validate transaction details
        if (!merchant || !category || amount === undefined ||
            amount === null || !Number.isFinite(Number(amount))) {
            return res.status(400).json({
                error: "Please provide valid transaction details"
            });
        }

        // Create transaction object
        const transaction = {
            merchant,
            category,
            amount: Number(amount),
            date: date || new Date().toLocaleDateString("en-IN"),
            entryType: entryType || "Manual",
            createdAt: new Date()
        };

        // Insert transaction into MongoDB
        const result = await getDB()
            .collection("transactions")
            .insertOne(transaction);

        res.status(201).json({
            message: "Transaction added successfully!",
            transactionId: result.insertedId,
            transaction: transaction
        });

    } catch (error) {
        console.error("Error adding transaction:", error);

        res.status(500).json({
            error: "Could not add transaction"
        });
    }
});


// Get all transactions from MongoDB
app.get("/transactions", async (req, res) => {
    try {
        const transactions = await getDB()
            .collection("transactions")
            .find({})
            .sort({ createdAt: -1 })
            .toArray();

        res.status(200).json({
            message: "Transactions fetched successfully!",
            count: transactions.length,
            transactions: transactions
        });

    } catch (error) {
        console.error("Error fetching transactions:", error);

        res.status(500).json({
            error: "Could not fetch transactions"
        });
    }
});

// Update an existing transaction
app.put("/transactions/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { merchant, category, amount, date } = req.body;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Invalid transaction ID"
            });
        }

        if (
            !merchant ||
            !category ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                error: "Please provide valid transaction details"
            });
        }

        const result = await getDB()
            .collection("transactions")
            .updateOne(
                { _id: new ObjectId(id) },
                {
                    $set: {
                        merchant: merchant.trim(),
                        category: category.trim(),
                        amount: Number(amount),
                        date: date
                    }
                }
            );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                error: "Transaction not found"
            });
        }

        res.status(200).json({
            message: "Transaction updated successfully!"
        });

    } catch (error) {
        console.error("Update transaction error:", error);
        res.status(500).json({
            error: "Could not update transaction"
        });
    }
});

// Delete a transaction from MongoDB
app.delete("/transactions/:id", async (req, res) => {
    try {
        const { id } = req.params;

        // Check whether the ID is valid
        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Invalid transaction ID"
            });
        }

        // Delete the transaction from MongoDB
        const result = await getDB()
            .collection("transactions")
            .deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                error: "Transaction not found"
            });
        }

        res.status(200).json({
            message: "Transaction deleted successfully!"
        });

    } catch (error) {
        console.error("Error deleting transaction:", error);

        res.status(500).json({
            error: "Could not delete transaction"
        });
    }
});


// =====================================================
// EVENTS - MongoDB API
// =====================================================

// Get all events
app.get("/events", async (req, res) => {
    try {
        const events = await getDB()
            .collection("events")
            .find({})
            .sort({ date: 1 })
            .toArray();

        res.status(200).json({
            message: "Events fetched successfully!",
            count: events.length,
            events: events
        });

    } catch (error) {
        console.error("Error fetching events:", error);
        res.status(500).json({
            error: "Could not fetch events"
        });
    }
});


// Add a new event
app.post("/events", async (req, res) => {
    try {
        const { name, date, budget, saved } = req.body;

        if (
            !name ||
            !name.trim() ||
            !date ||
            !Number.isFinite(Number(budget)) ||
            !Number.isFinite(Number(saved)) ||
            Number(budget) < 0 ||
            Number(saved) < 0
        ) {
            return res.status(400).json({
                error: "Please provide valid event details"
            });
        }

        const event = {
            name: name.trim(),
            date,
            budget: Number(budget),
            saved: Number(saved),
            createdAt: new Date()
        };

        const result = await getDB()
            .collection("events")
            .insertOne(event);

        res.status(201).json({
            message: "Event added successfully!",
            event: {
                ...event,
                _id: result.insertedId
            }
        });

    } catch (error) {
        console.error("Error adding event:", error);
        res.status(500).json({
            error: "Could not add event"
        });
    }
});


// Update an existing event
app.put("/events/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { name, date, budget, saved } = req.body;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Invalid event ID"
            });
        }

        if (
            !name ||
            !name.trim() ||
            !date ||
            !Number.isFinite(Number(budget)) ||
            !Number.isFinite(Number(saved)) ||
            Number(budget) < 0 ||
            Number(saved) < 0
        ) {
            return res.status(400).json({
                error: "Please provide valid event details"
            });
        }

        const result = await getDB()
            .collection("events")
            .updateOne(
                { _id: new ObjectId(id) },
                {
                    $set: {
                        name: name.trim(),
                        date,
                        budget: Number(budget),
                        saved: Number(saved),
                        updatedAt: new Date()
                    }
                }
            );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                error: "Event not found"
            });
        }

        res.status(200).json({
            message: "Event updated successfully!"
        });

    } catch (error) {
        console.error("Error updating event:", error);
        res.status(500).json({
            error: "Could not update event"
        });
    }
});


// Delete an event
app.delete("/events/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({
                error: "Invalid event ID"
            });
        }

        const result = await getDB()
            .collection("events")
            .deleteOne({
                _id: new ObjectId(id)
            });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                error: "Event not found"
            });
        }

        res.status(200).json({
            message: "Event deleted successfully!"
        });

    } catch (error) {
        console.error("Error deleting event:", error);
        res.status(500).json({
            error: "Could not delete event"
        });
    }
});



// ================= NOTES API =================

// GET all notes
app.get('/notes', async (req, res) => {
  try {
    const db = getDB();
    const notes = await db.collection('notes').find({}).toArray();

    res.json({
      message: 'Notes fetched successfully!',
      count: notes.length,
      notes
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADD a note
app.post('/notes', async (req, res) => {
  try {
    const { eventName, title, items } = req.body;

    if (!eventName || !title || !Array.isArray(items)) {
      return res.status(400).json({
        message: 'Event name, title and items are required.'
      });
    }

    const newNote = {
      eventName,
      title,
      items,
      createdAt: new Date()
    };

    const result = await getDB().collection('notes').insertOne(newNote);

    res.status(201).json({
      message: 'Note added successfully!',
      note: { ...newNote, _id: result.insertedId }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE a note
app.put('/notes/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID.' });
    }

    const { eventName, title, items } = req.body;

    const result = await getDB().collection('notes').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: { eventName, title, items, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    res.json({ message: 'Note updated successfully!' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE a note
app.delete('/notes/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID.' });
    }

    const result = await getDB().collection('notes').deleteOne({
      _id: new ObjectId(req.params.id)
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    res.json({ message: 'Note deleted successfully!' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});



// =====================================================
// PROFILE - MongoDB API
// =====================================================

// Get saved profile
app.get("/profile", async (req, res) => {
    try {
        const profile = await getDB()
            .collection("profiles")
            .findOne({ _id: "default" });

        res.status(200).json({
            message: "Profile fetched successfully!",
            profile: profile || null
        });

    } catch (error) {
        console.error("Error fetching profile:", error);
        res.status(500).json({
            error: "Could not fetch profile"
        });
    }
});


// Save or update profile
app.put("/profile", async (req, res) => {
    try {
        const { name, email, budget } = req.body;

        if (
            !name ||
            !name.trim() ||
            !email ||
            !email.trim() ||
            !Number.isFinite(Number(budget)) ||
            Number(budget) < 0
        ) {
            return res.status(400).json({
                error: "Please provide valid profile details"
            });
        }

        const profile = {
            name: name.trim(),
            email: email.trim(),
            budget: Number(budget),
            updatedAt: new Date()
        };

        await getDB()
            .collection("profiles")
            .updateOne(
                { _id: "default" },
                { $set: profile },
                { upsert: true }
            );

        res.status(200).json({
            message: "Profile saved successfully!"
        });

    } catch (error) {
        console.error("Error saving profile:", error);
        res.status(500).json({
            error: "Could not save profile"
        });
    }
});



const PORT = process.env.PORT || 5000;
// Start the backend after connecting to MongoDB
async function startServer() {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Spendsight Backend is running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Failed to start backend:", error);
    }
}

startServer();