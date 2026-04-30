# 📈 StockIQ — Stock Buy-Sell Analyzer

A fully client-side dashboard web app that finds the optimal buy/sell strategy for stocks using Greedy and Dynamic Programming algorithms. No backend, no install, runs entirely in the browser.

---

## � Project Overview

StockIQ lets you input a list of daily stock prices and instantly calculates the maximum possible profit using three different trading strategies. It includes a login screen, a full dashboard with KPI cards, an interactive price chart, transaction breakdown, and persistent history.

### Pages
- **Login** — Enter your name and email to get started (stored locally, no server)
- **Dashboard** — KPI cards, quick analyze widget, recent history, last chart
- **Analyzer** — Full analysis with chart, stats, and transaction breakdown
- **History** — Log of all past analyses (persists across sessions)
- **About** — Algorithm explanations and complexity reference table

---

## 🛠 What We Used

| Layer | Technology |
|---|---|
| Structure | HTML5 |
| Styling | CSS3 (custom dark theme, CSS variables, responsive grid) |
| Logic | Vanilla JavaScript (ES6+) |
| Chart | HTML5 Canvas API (no external chart library) |
| Storage | Browser localStorage (login, history, stats) |
| Algorithms | Dynamic Programming + Greedy |

### Algorithms
| Mode | Algorithm | Time | Space |
|---|---|---|---|
| Single Transaction | DP — track min price, compute max profit | O(n) | O(1) |
| Multiple Transactions | Greedy — capture every valley-to-peak slope | O(n) | O(1) |
| At Most K Transactions | DP 2D table: dp[t][d] = max profit with t txs up to day d | O(kn) | O(kn) |

---

## 🚀 How to Run

### Step 1 — Open the terminal

In Kiro press `` Ctrl + ` `` or go to **Terminal → New Terminal**.

### Step 2 — Go to the project folder

```cmd
cd C:\Users\anusa\OneDrive\Desktop\ccc-
```

### Step 3 — Start a local server

```cmd
python -m http.server 8080
```

You'll see:
```
Serving HTTP on 0.0.0.0 port 8080 ...
```

### Step 4 — Open in browser

```
http://localhost:8080
```

### Step 5 — Stop the server

Press `Ctrl + C` in the terminal.

---

## 💡 Example Inputs

| Mode | Prices | Max Profit |
|---|---|---|
| Single | `7, 1, 5, 3, 6, 4` | $5 |
| Multiple | `3, 3, 5, 0, 0, 3, 1, 4` | $6 |
| K = 2 | `3, 2, 6, 5, 0, 3` | $7 |

---

## 📁 File Structure

```
ccc-/
├── index.html   # App shell — login screen + all dashboard pages
├── style.css    # Dark UI theme, layout, responsive styles
├── app.js       # Algorithms, chart rendering, login, state management
└── README.md
```
## 📸 Screenshots

![Screenshot 1](Screenshot 2026-04-30 212129.png)
![Screenshot 2](Screenshot 2026-04-30 212220.png)
![Screenshot 3](Screenshot 2026-04-30 212246.png)
![Screenshot 4](Screenshot 2026-04-30 212303.png)
![Screenshot 5](Screenshot 2026-04-30 212319.png)
![Screenshot 6](Screenshot 2026-04-30 212335.png)

> No dependencies. No build step. No internet required after opening.
