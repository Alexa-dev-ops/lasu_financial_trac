import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../models/index.js";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// Add this check at the top of your signup route
router.post("/signup", async (req, res) => {
    // Check if JWT_SECRET is available
    if (!JWT_SECRET) {
        console.error("JWT_SECRET is undefined. Check your .env file");
        return res.status(500).json({ 
            success: false, 
            message: "Server configuration error. Please contact administrator." 
        });
    }

    const { email, password, fullName, faculty, department, level } = req.body;

    if (!email || !password || !fullName) {
        return res.status(400).json({ success: false, message: "Email, password, and full name are required." });
    }

    if (password.length < 6) {
        return res.status(400).json({ success: false, message: "Password must be at least 6 characters long." });
    }

    try {
        // Check if user already exists
        const existingUser = await new Promise((resolve, reject) => {
            db.get("SELECT id FROM users WHERE email = ?", [email], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (existingUser) {
            return res.status(400).json({ success: false, message: "User already exists with this email." });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Insert new user
        const result = await new Promise((resolve, reject) => {
            db.run(
                "INSERT INTO users (email, password, full_name, faculty, department, level) VALUES (?, ?, ?, ?, ?, ?)",
                [email, hashedPassword, fullName, faculty, department, level],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });

        // Generate JWT token
        const token = jwt.sign({ userId: result, email: email }, JWT_SECRET, { expiresIn: '24h' });

        res.status(201).json({
            success: true,
            message: "User created successfully!",
            token: token,
            user: { id: result, email, fullName, faculty, department, level }
        });

    } catch (error) {
        console.error("Signup error:", error);
        res.status(500).json({ success: false, message: "Internal server error during signup." });
    }
});

// Also update the login route with the same check
router.post("/login", async (req, res) => {
    // Check if JWT_SECRET is available
    if (!JWT_SECRET) {
        console.error("JWT_SECRET is undefined. Check your .env file");
        return res.status(500).json({ 
            success: false, 
            message: "Server configuration error. Please contact administrator." 
        });
    }

    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    try {
        // Find user
        const user = await new Promise((resolve, reject) => {
            db.get("SELECT * FROM users WHERE email = ?", [email], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!user) {
            return res.status(400).json({ success: false, message: "Invalid email or password." });
        }

        // Check password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ success: false, message: "Invalid email or password." });
        }

        // Generate JWT token
        const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

        res.json({
            success: true,
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.full_name,
                faculty: user.faculty,
                department: user.department,
                level: user.level
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ success: false, message: "Internal server error during login." });
    }
});

export default router;