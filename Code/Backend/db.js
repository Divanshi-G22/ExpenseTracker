require("dotenv").config();

const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;

if (!uri) {
    throw new Error("MONGODB_URI is missing from .env file");
}

const client = new MongoClient(uri);

let db;

async function connectDB() {
    try {
        await client.connect();

        db = client.db("ExpenseTracker");

        console.log("Connected to MongoDB successfully!");

        return db;

    } catch (error) {
        console.error("MongoDB connection failed:", error);
        throw error;
    }
}

function getDB() {
    if (!db) {
        throw new Error("Database is not connected yet!");
    }

    return db;
}

module.exports = { connectDB, getDB };