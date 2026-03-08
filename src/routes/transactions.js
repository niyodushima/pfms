import express from "express";
import jwt from "jsonwebtoken";
import Transaction from "../models/Transaction.js";

const router = express.Router();

// Middleware to verify token
function auth(req, res, next) {
  const header = req.headers["authorization"];
  if (!header) return res.status(401).json({ error: "No token provided" });
  const token = header.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// Get all transactions
router.get("/", auth, async (req, res) => {
  const transactions = await Transaction.find({ userId: req.userId }).sort({ date: -1 });
  res.json(transactions);
});

// Add transaction
router.post("/", auth, async (req, res) => {
  try {
    const { description, amount, type } = req.body;
    const tx = new Transaction({ description, amount, type, userId: req.userId });
    await tx.save();
    res.json(tx);
  } catch (err) {
    res.status(500).json({ error: "Failed to add transaction" });
  }
});

// Update transaction
router.put("/:id", auth, async (req, res) => {
  try {
    const { description, amount, type } = req.body;
    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { description, amount, type },
      { new: true }
    );
    if (!tx) return res.status(404).json({ error: "Transaction not found" });
    res.json(tx);
  } catch (err) {
    res.status(500).json({ error: "Failed to update transaction" });
  }
});

// Delete transaction
router.delete("/:id", auth, async (req, res) => {
  try {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!tx) return res.status(404).json({ error: "Transaction not found" });
    res.json({ message: "Transaction deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete transaction" });
  }
});

export default router;
