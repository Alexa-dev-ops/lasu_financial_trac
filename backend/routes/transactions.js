import express from "express";
import jwt from "jsonwebtoken";
import db from "../models/index.js";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    
    if (!token) {
        return res.status(401).json({ message: "Access token required." });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token." });
    }
};

// ... rest of your transactions code

// Get all transactions for user
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 20, type, category, month } = req.query;
        const offset = (page - 1) * limit;

        let query = "SELECT * FROM transactions WHERE user_id = ?";
        let params = [req.userId];

        if (type) {
            query += " AND type = ?";
            params.push(type);
        }

        if (category) {
            query += " AND category = ?";
            params.push(category);
        }

        if (month) {
            query += " AND strftime('%Y-%m', date) = ?";
            params.push(month);
        }

        query += " ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?";
        params.push(limit, offset);

        const transactions = await new Promise((resolve, reject) => {
            db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // Get total count for pagination
        const countQuery = query.replace("SELECT *", "SELECT COUNT(*) as count").split("ORDER BY")[0];
        const totalResult = await new Promise((resolve, reject) => {
            db.get(countQuery, params.slice(0, -2), (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        res.json({
            transactions,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: totalResult.count,
                totalPages: Math.ceil(totalResult.count / limit)
            }
        });

    } catch (error) {
        console.error("Get transactions error:", error);
        res.status(500).json({ error: "Failed to fetch transactions" });
    }
});

// Add new transaction
router.post("/", authenticateToken, async (req, res) => {
    const { amount, category, type, description, date } = req.body;

    if (!amount || !category || !type || !date) {
        return res.status(400).json({ message: "Amount, category, type, and date are required." });
    }

    if (type !== 'income' && type !== 'expense') {
        return res.status(400).json({ message: "Type must be 'income' or 'expense'." });
    }

    if (amount <= 0) {
        return res.status(400).json({ message: "Amount must be greater than 0." });
    }

    try {
        const result = await new Promise((resolve, reject) => {
            db.run(
                "INSERT INTO transactions (user_id, amount, category, type, description, date) VALUES (?, ?, ?, ?, ?, ?)",
                [req.userId, amount, category, type, description, date],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });

        // Get the created transaction
        const transaction = await new Promise((resolve, reject) => {
            db.get("SELECT * FROM transactions WHERE id = ?", [result], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        res.status(201).json({
            message: "Transaction added successfully!",
            transaction
        });

    } catch (error) {
        console.error("Add transaction error:", error);
        res.status(500).json({ error: "Failed to add transaction" });
    }
});

// Update transaction
router.put("/:id", authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { amount, category, type, description, date } = req.body;

    try {
        // Verify transaction belongs to user
        const existingTransaction = await new Promise((resolve, reject) => {
            db.get("SELECT * FROM transactions WHERE id = ? AND user_id = ?", [id, req.userId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!existingTransaction) {
            return res.status(404).json({ message: "Transaction not found." });
        }

        await new Promise((resolve, reject) => {
            db.run(
                "UPDATE transactions SET amount = ?, category = ?, type = ?, description = ?, date = ? WHERE id = ? AND user_id = ?",
                [amount, category, type, description, date, id, req.userId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.changes);
                }
            );
        });

        res.json({ message: "Transaction updated successfully!" });

    } catch (error) {
        console.error("Update transaction error:", error);
        res.status(500).json({ error: "Failed to update transaction" });
    }
});

// Delete transaction
router.delete("/:id", authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        const result = await new Promise((resolve, reject) => {
            db.run("DELETE FROM transactions WHERE id = ? AND user_id = ?", [id, req.userId], function(err) {
                if (err) reject(err);
                else resolve(this.changes);
            });
        });

        if (result === 0) {
            return res.status(404).json({ message: "Transaction not found." });
        }

        res.json({ message: "Transaction deleted successfully!" });

    } catch (error) {
        console.error("Delete transaction error:", error);
        res.status(500).json({ error: "Failed to delete transaction" });
    }
});

export default router;