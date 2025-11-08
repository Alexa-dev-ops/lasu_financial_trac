import express from "express";
import jwt from "jsonwebtoken";
import db from "../models/index.js";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// ... rest of your analytics code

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

// Get financial analytics
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { month } = req.query;
        const currentMonth = month || new Date().toISOString().slice(0, 7); // YYYY-MM

        // Total income and expenses for the month
        const monthlyTotals = await new Promise((resolve, reject) => {
            db.get(`
                SELECT 
                    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
                    COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses
                FROM transactions 
                WHERE user_id = ? AND strftime('%Y-%m', date) = ?
            `, [req.userId, currentMonth], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        // Category breakdown for expenses
        const expenseCategories = await new Promise((resolve, reject) => {
            db.all(`
                SELECT category, SUM(amount) as total
                FROM transactions 
                WHERE user_id = ? AND type = 'expense' AND strftime('%Y-%m', date) = ?
                GROUP BY category 
                ORDER BY total DESC
            `, [req.userId, currentMonth], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // Recent transactions (last 5)
        const recentTransactions = await new Promise((resolve, reject) => {
            db.all(`
                SELECT * FROM transactions 
                WHERE user_id = ? 
                ORDER BY date DESC, created_at DESC 
                LIMIT 5
            `, [req.userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // Monthly trend (last 6 months)
        const monthlyTrend = await new Promise((resolve, reject) => {
            db.all(`
                SELECT 
                    strftime('%Y-%m', date) as month,
                    SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
                    SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
                FROM transactions 
                WHERE user_id = ? AND date >= date('now', '-6 months')
                GROUP BY strftime('%Y-%m', date)
                ORDER BY month DESC
            `, [req.userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.json({
            monthlyTotals,
            expenseCategories,
            recentTransactions,
            monthlyTrend,
            currentMonth
        });

    } catch (error) {
        console.error("Analytics error:", error);
        res.status(500).json({ error: "Failed to fetch analytics" });
    }
});

export default router;