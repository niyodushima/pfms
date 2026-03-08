const Transaction = require("../models/Transaction");

// Add transaction
exports.addTransaction = async (req, res) => {
  try {
    const { description, amount, type } = req.body;
    if (!description || !amount || !type) {
      return res.status(400).json({ error: "All fields required" });
    }

    const transaction = new Transaction({
      description,
      amount,
      type,
      user: req.user.id
    });

    await transaction.save();
    res.status(201).json(transaction);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

// Get all transactions
exports.getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user.id }).sort({ date: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

// Update transaction
exports.updateTransaction = async (req, res) => {
  try {
    const { description, amount, type } = req.body;
    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { description, amount, type },
      { new: true }
    );
    if (!tx) return res.status(404).json({ error: "Transaction not found" });
    res.json(tx);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

// Delete transaction
exports.deleteTransaction = async (req, res) => {
  try {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!tx) return res.status(404).json({ error: "Transaction not found" });
    res.json({ message: "Transaction deleted" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};
