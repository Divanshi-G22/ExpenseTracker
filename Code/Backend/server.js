const express = require("express");
const { connectDB, getDB } = require("./db");
const { ObjectId } = require("mongodb");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
// Create the Express application
const app = express();
app.use(cors());
// Allow the backend to read JSON request data
app.use(express.json());

// ================= REGISTRATION API =================

app.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Please provide valid details and a password of at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const users = getDB().collection("users");

        const existingUser = await users.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await users.insertOne({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Account created successfully!"
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        console.error("Registration error:", error);

        res.status(500).json({
            message: "Registration failed."
        });
    }
});

// ================= LOGIN API =================

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = await getDB()
            .collection("users")
            .findOne({
                email: email.trim().toLowerCase()
            });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { userId: user._id.toString() },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed."
        });
    }
});

// ================= AUTHENTICATION MIDDLEWARE =================

function authenticateToken(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please log in first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        req.userId = decoded.userId;

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired session."
        });
    }
}

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to Spendsight Backend"
    });
});

app.use(authenticateToken);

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
            .find({ userId: req.userId })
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
            userId: req.userId,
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
            .find({ userId: req.userId })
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
                { _id: new ObjectId(id), userId: req.userId },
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
            .deleteOne({ _id: new ObjectId(id), userId: req.userId });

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
            .find({ userId: req.userId })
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
            userId: req.userId,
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
                { _id: new ObjectId(id), userId: req.userId },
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
                _id: new ObjectId(id), userId: req.userId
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
    const notes = await db.collection('notes').find({ userId: req.userId }).toArray();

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
      userId: req.userId,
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
      { _id: new ObjectId(req.params.id), userId: req.userId },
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
      _id: new ObjectId(req.params.id), userId: req.userId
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
            .findOne({ _id: req.userId });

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
                { _id: req.userId },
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

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
}

await getDB().collection("users").createIndex(
    { email: 1 },
    { unique: true }
);

        app.listen(PORT, () => {
            console.log(`Spendsight Backend is running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Failed to start backend:", error);
    }
}

startServer();
