function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000);
}

function showLoading() {
  document.getElementById("loading-overlay").classList.remove("hidden");
}

function hideLoading() {
  document.getElementById("loading-overlay").classList.add("hidden");
}

import Chart from "chart.js/auto";

const API_URL = "http://localhost:5000/api";
const app = document.querySelector("#app");
let chart;

// --- Auth ---
function renderAuth() {
  app.innerHTML = `
    <div class="auth-container">
      <h2>PFMS Login</h2>
      <form id="loginForm">
        <input type="email" id="email" placeholder="Email" required />
        <input type="password" id="password" placeholder="Password" required />
        <button type="submit">Login</button>
      </form>
      <p>No account? <a href="#" id="showRegister">Register</a></p>
    </div>
    <div id="toast-container"></div>
    <div id="loading-overlay" class="hidden"><div class="spinner"></div></div>
  `;
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    showLoading();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem("token", data.token);
        showToast("Login successful!", "success");
        renderDashboard();
      } else {
        showToast(data.error || "Login failed", "error");
      }
    } finally {
      hideLoading();
    }
  });
  document.getElementById("showRegister").addEventListener("click", renderRegister);
}

function renderRegister() {
  app.innerHTML = `
    <div class="auth-container">
      <h2>PFMS Register</h2>
      <form id="registerForm">
        <input type="text" id="username" placeholder="Username" required />
        <input type="email" id="email" placeholder="Email" required />
        <input type="password" id="password" placeholder="Password" required />
        <button type="submit">Register</button>
      </form>
      <p>Already have an account? <a href="#" id="showLogin">Login</a></p>
    </div>
    <div id="toast-container"></div>
    <div id="loading-overlay" class="hidden"><div class="spinner"></div></div>
  `;
  document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    showLoading();
    const username = document.getElementById("username").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password })
      });
      const data = await res.json();
      if (data.message === "User registered successfully") {
        showToast("Registration successful, please login.", "success");
        renderAuth();
      } else {
        showToast(data.error || "Registration failed", "error");
      }
    } finally {
      hideLoading();
    }
  });
  document.getElementById("showLogin").addEventListener("click", renderAuth);
}

// --- Dashboard ---
async function renderDashboard() {
  app.innerHTML = `
    <div class="sidebar">
      <h2>PFMS</h2>
      <button id="sidebarToggle" class="sidebar-toggle">☰ Menu</button>
      <ul>
        <li>Dashboard</li>
        <li>Transactions</li>
        <li>Reports</li>
        <li id="logout">Logout</li>
        <li id="toggleTheme">Toggle Dark Mode</li>
      </ul>
    </div>
    <div class="main">
      <div class="card balance-card">
        <h3>Net Balance</h3>
        <p id="balanceValue">RWF 0</p>
      </div>
      <div class="card">
        <h3>Add Transaction</h3>
        <form id="transactionForm">
          <input type="text" id="desc" placeholder="Description" required />
          <input type="number" id="amount" placeholder="Amount (RWF)" required />
          <select id="type">
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <button type="submit">Add</button>
        </form>
      </div>
      <div class="card">
        <h3>Filters</h3>
        <label>Type:</label>
        <select id="filterType">
          <option value="all">All</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <label>Month:</label>
        <select id="filterMonth">
          <option value="all">All</option>
          <option value="0">Jan</option>
          <option value="1">Feb</option>
          <option value="2">Mar</option>
          <option value="3">Apr</option>
          <option value="4">May</option>
          <option value="5">Jun</option>
          <option value="6">Jul</option>
          <option value="7">Aug</option>
          <option value="8">Sep</option>
          <option value="9">Oct</option>
          <option value="10">Nov</option>
          <option value="11">Dec</option>
        </select>
        <button id="applyFilters">Apply</button>
      </div>
      <div class="card">
        <h3>Monthly Summary</h3>
        <canvas id="summaryChart"></canvas>
      </div>
      <div class="card">
        <h3>Recent Transactions</h3>
        <table id="transactionTable">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Type</th>
              <th>Amount (RWF)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
      <div class="card insights-card">
        <h3>Quick Insights</h3>
        <ul id="insightsList"></ul>
      </div>
      <div class="card graphics-card">
        <img src="images/finance-illustration.png" alt="Finance Graphic" />
        <p>Stay on top of your finances with PFMS!</p>
      </div>
    </div>
    <div id="toast-container"></div>
    <div id="loading-overlay" class="hidden"><div class="spinner"></div></div>
  `;

  document.getElementById("sidebarToggle").addEventListener("click", () => {
    document.querySelector(".sidebar").classList.toggle("collapsed");
  });
  document.getElementById("logout").addEventListener("click", () => {
    localStorage.removeItem("token");
    showToast("Logged out successfully.", "success");
    renderAuth();
  });
  document.getElementById("toggleTheme").addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    showToast("Theme toggled.", "success");
  });

  await loadTransactions();

  document.getElementById("transactionForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    showLoading();
    const desc = document.getElementById("desc").value;
    const amount = document.getElementById("amount").value;
    const type = document.getElementById("type").value;
    try {
      const res = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ description: desc, amount, type })
      });
      const data = await res.json();
      if (data._id) {
        showToast("Transaction added successfully!", "success");
        await loadTransactions();
      } else {
        showToast(data.error || "Failed to add transaction", "error");
      }
    } finally {
            hideLoading();
    }
  });

  document.getElementById("applyFilters").addEventListener("click", async () => {
    await loadTransactions();
    showToast("Filters applied.", "success");
  });
}

// --- Insights + Graphics ---
function generateInsights(transactions, totalIncome, totalExpense) {
  const insightsList = document.getElementById("insightsList");
  insightsList.innerHTML = "";

  const balance = totalIncome - totalExpense;

  // Balance insight
  if (balance >= 0) {
    insightsList.innerHTML += `<li>You saved RWF ${balance.toLocaleString()} this month.</li>`;
  } else {
    insightsList.innerHTML += `<li>Your expenses exceeded income by RWF ${Math.abs(balance).toLocaleString()}.</li>`;
  }

  // Expense ratio
  const ratio = totalExpense / (totalIncome || 1);
  if (ratio > 0.7) {
    insightsList.innerHTML += `<li>Expenses are more than 70% of income. Consider reducing spending.</li>`;
  } else {
    insightsList.innerHTML += `<li>Healthy spending: expenses are under 70% of income.</li>`;
  }

  // Transaction activity
  if (transactions.length > 10) {
    insightsList.innerHTML += `<li>You made ${transactions.length} transactions this month — very active!</li>`;
  } else {
    insightsList.innerHTML += `<li>You made ${transactions.length} transactions this month.</li>`;
  }
}

function updateGraphics(balance) {
  const img = document.querySelector(".graphics-card img");
  const text = document.querySelector(".graphics-card p");
  if (!img || !text) return;

  if (balance >= 0) {
    img.src = "images/piggy-bank.png";
    text.textContent = "Great job! You're saving money.";
  } else {
    img.src = "images/expense-warning.png";
    text.textContent = "Careful! Expenses are higher than income.";
  }
}

// --- Transactions ---
async function loadTransactions() {
  showLoading();
  try {
    const res = await fetch(`${API_URL}/transactions`, {
      headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` }
    });
    const transactions = await res.json();

    const filterType = document.getElementById("filterType")?.value || "all";
    const filterMonth = document.getElementById("filterMonth")?.value || "all";

    const filtered = transactions.filter(tx => {
      const month = new Date(tx.date).getMonth();
      const typeMatch = filterType === "all" || tx.type === filterType;
      const monthMatch = filterMonth === "all" || month === Number(filterMonth);
      return typeMatch && monthMatch;
    });

    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const incomeData = new Array(12).fill(0);
    const expenseData = new Array(12).fill(0);
    let totalIncome = 0;
    let totalExpense = 0;

    const tbody = document.querySelector("#transactionTable tbody");
    tbody.innerHTML = "";

    filtered.forEach(tx => {
      const month = new Date(tx.date).getMonth();
      if (tx.type === "income") {
        incomeData[month] += tx.amount;
        totalIncome += tx.amount;
      } else {
        expenseData[month] += tx.amount;
        totalExpense += tx.amount;
      }

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${new Date(tx.date).toLocaleDateString()}</td>
        <td>${tx.description}</td>
        <td>${tx.type}</td>
        <td>RWF ${tx.amount.toLocaleString()}</td>
        <td>
          <button class="edit-btn" data-id="${tx._id}">Edit</button>
          <button class="delete-btn" data-id="${tx._id}">Delete</button>
        </td>
      `;
      tbody.appendChild(row);
    });

    // Delete handler
    document.querySelectorAll(".delete-btn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = e.target.dataset.id;
        const res = await fetch(`${API_URL}/transactions/${id}`, {
          method: "DELETE",
          headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` }
        });
        if (res.ok) {
          showToast("Transaction deleted successfully!", "success");
          await loadTransactions();
        } else {
          showToast("Failed to delete transaction", "error");
        }
      });
    });

    // Edit handler
    document.querySelectorAll(".edit-btn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = e.target.dataset.id;
        const tx = transactions.find(t => t._id === id);
        const newDesc = prompt("Edit description:", tx.description);
        const newAmount = prompt("Edit amount (RWF):", tx.amount);
        const newType = prompt("Edit type (income/expense):", tx.type);

        if (newDesc && newAmount && newType) {
          const res = await fetch(`${API_URL}/transactions/${id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${localStorage.getItem("token")}`
            },
            body: JSON.stringify({
              description: newDesc,
              amount: Number(newAmount),
              type: newType
            })
          });
          if (res.ok) {
            showToast("Transaction updated successfully!", "success");
            await loadTransactions();
          } else {
            showToast("Failed to update transaction", "error");
          }
        }
      });
    });

    // Update balance card
    const balance = totalIncome - totalExpense;
    document.getElementById("balanceValue").textContent = `RWF ${balance.toLocaleString()}`;

    // Update insights + graphics
    generateInsights(filtered, totalIncome, totalExpense);
    updateGraphics(balance);

    // Chart update
    const ctx = document.getElementById("summaryChart");
    if (chart) chart.destroy();
    chart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: months,
        datasets: [
          { label: "Expenses (RWF)", data: expenseData, backgroundColor: "rgba(231, 76, 60, 0.7)" },
          { label: "Income (RWF)", data: incomeData, backgroundColor: "rgba(46, 204, 113, 0.7)" }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: "top" },
          title: { display: true, text: "Monthly Income vs Expenses (RWF)" }
        }
      }
    });
  } catch (err) {
    showToast("Failed to load transactions", "error");
  } finally {
    hideLoading();
  }
}

// --- Start app ---
if (localStorage.getItem("token")) {
  renderDashboard();
} else {
  renderAuth();
}
