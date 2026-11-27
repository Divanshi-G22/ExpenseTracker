
const { MongoClient } = require("mongodb");

// MongoDB connection URL
const uri = "mongodb://127.0.0.1:27017";

// Create MongoDB client
const client = new MongoClient(uri);

// Database variable
let db;

// Connect to MongoDB
async function connectDB() {
    try {
        await client.connect();

        db = client.db("Spendsight");

        console.log("Connected to MongoDB successfully!");

        return db;

    } catch (error) {
        console.error("MongoDB connection failed:", error);
        throw error;
    }
}

// Access the database
function getDB() {
    if (!db) {
        throw new Error("Database is not connected yet!");
    }

    return db;
}

// Export functions
module.exports = { connectDB, getDB };
