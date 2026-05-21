// FEATURE START: Constants and Configuration
const STORAGE_KEYS = {
  users: "finSightUsers",
  session: "finSightCurrentUser",
  theme: "finSightTheme"
};

const CATEGORIES = ["Food", "Travel", "Bills", "Shopping", "Others"];
const CATEGORY_COLORS = {
  Food: "#1e3a8a",
  Travel: "#365fd6",
  Bills: "#10b981",
  Shopping: "#f59e0b",
  Others: "#ef5b74"
};

const NOTE_CATEGORY_RULES = [
  { keywords: ["pizza", "burger", "food", "lunch", "dinner", "cafe"], category: "Food" },
  { keywords: ["uber", "ola", "taxi", "bus", "train", "fuel", "trip"], category: "Travel" },
  { keywords: ["bill", "electricity", "rent", "internet", "water"], category: "Bills" },
  { keywords: ["shopping", "amazon", "dress", "shoes", "mall"], category: "Shopping" }
];

const ADVISORS = [
  { name: "Riya Sharma", experience: "8 years in wealth planning", rating: 4.9, reviews: 128, trusted: true },
  { name: "Arjun Mehta", experience: "6 years in tax strategy", rating: 4.7, reviews: 94, trusted: true },
  { name: "Neha Verma", experience: "10 years in family budgeting", rating: 4.8, reviews: 153, trusted: false }
];
// FEATURE END: Constants and Configuration

// FEATURE START: DOM References
const authScreen = document.getElementById("auth-screen");
const appScreen = document.getElementById("app-screen");
const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const authTabs = document.querySelectorAll("[data-auth-tab]");
const navButtons = document.querySelectorAll(".nav-btn");
const contentSections = document.querySelectorAll(".content-section");
const expenseForm = document.getElementById("expense-form");
const budgetForm = document.getElementById("budget-form");
const goalForm = document.getElementById("goal-form");
const walletForm = document.getElementById("wallet-form");
const chatForm = document.getElementById("chat-form");
const reportCategoryFilter = document.getElementById("report-category-filter");
const reportStartDate = document.getElementById("report-start-date");
const reportEndDate = document.getElementById("report-end-date");
const expenseCancelBtn = document.getElementById("expense-cancel-btn");
const chartCanvas = document.getElementById("report-chart");
const chatWindow = document.getElementById("chat-window");
const toastContainer = document.getElementById("toast-container");
const sidebar = document.getElementById("sidebar");
const mobileNavBtn = document.getElementById("mobile-nav-btn");
const themeButtons = [
  document.getElementById("theme-toggle"),
  document.getElementById("theme-toggle-profile")
];
// FEATURE END: DOM References

let currentUser = null;
let editingExpenseId = null;

initializeApp();

// FEATURE START: Initialization
function initializeApp() {
  setDefaultDate();
  bindEvents();
  applyStoredTheme();
  renderAdvisorCards();
  restoreSession();
  renderGuestChat();
}

function bindEvents() {
  authTabs.forEach((button) => {
    button.addEventListener("click", () => switchAuthTab(button.dataset.authTab));
  });

  loginForm.addEventListener("submit", handleLogin);
  signupForm.addEventListener("submit", handleSignup);
  expenseForm.addEventListener("submit", handleExpenseSubmit);
  budgetForm.addEventListener("submit", handleBudgetSave);
  goalForm.addEventListener("submit", handleGoalSave);
  walletForm.addEventListener("submit", handleWalletSubmit);
  chatForm.addEventListener("submit", handleChatSubmit);
  expenseCancelBtn.addEventListener("click", resetExpenseForm);

  navButtons.forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });

  document.getElementById("logout-top-btn").addEventListener("click", logoutUser);
  document.getElementById("logout-profile-btn").addEventListener("click", logoutUser);
  document.getElementById("expense-notes").addEventListener("input", applyAutoCategoryHint);
  document.getElementById("download-csv-btn").addEventListener("click", downloadCsvReport);
  document.getElementById("print-report-btn").addEventListener("click", () => window.print());
  mobileNavBtn.addEventListener("click", () => sidebar.classList.toggle("open"));

  [reportCategoryFilter, reportStartDate, reportEndDate].forEach((element) => {
    element.addEventListener("input", renderReports);
  });

  themeButtons.forEach((button) => {
    button.addEventListener("click", toggleTheme);
  });

  document.querySelectorAll(".chat-prompt-btn").forEach((button) => {
    button.addEventListener("click", () => handleChatPrompt(button.dataset.prompt));
  });
}
// FEATURE END: Initialization

// FEATURE START: Storage Helpers
function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || "[]");
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

function getUserById(userId) {
  return getUsers().find((user) => user.id === userId) || null;
}

function saveUser(updatedUser) {
  const users = getUsers().map((user) => (user.id === updatedUser.id ? updatedUser : user));
  saveUsers(users);
  currentUser = updatedUser;
}

function setCurrentSession(userId) {
  localStorage.setItem(STORAGE_KEYS.session, userId);
}

function clearCurrentSession() {
  localStorage.removeItem(STORAGE_KEYS.session);
}
// FEATURE END: Storage Helpers

// FEATURE START: Authentication
function switchAuthTab(tabName) {
  authTabs.forEach((button) => button.classList.toggle("active", button.dataset.authTab === tabName));
  loginForm.classList.toggle("active", tabName === "login");
  signupForm.classList.toggle("active", tabName === "signup");
}

function switchAuthView(showAuth) {
  authScreen.classList.toggle("hidden", !showAuth);
  appScreen.classList.toggle("hidden", showAuth);
}

function restoreSession() {
  const sessionId = localStorage.getItem(STORAGE_KEYS.session);
  if (!sessionId) {
    switchAuthView(true);
    return;
  }

  const user = getUserById(sessionId);
  if (!user) {
    clearCurrentSession();
    switchAuthView(true);
    return;
  }

  currentUser = ensureUserShape(user);
  saveUser(currentUser);
  switchAuthView(false);
  renderApp();
}

function handleSignup(event) {
  event.preventDefault();
  const email = document.getElementById("signup-email").value.trim().toLowerCase();
  const password = document.getElementById("signup-password").value.trim();

  if (!email || !password) {
    showToast("Please enter email and password to sign up.", "error");
    return;
  }

  if (!isValidEmail(email)) {
    showToast("Please enter a valid email address.", "error");
    return;
  }

  if (password.length < 4) {
    showToast("Password must be at least 4 characters long.", "error");
    return;
  }

  const users = getUsers();
  if (users.some((user) => user.email === email)) {
    showToast("A user with this email already exists.", "error");
    return;
  }

  const user = ensureUserShape({
    id: `user-${Date.now()}`,
    name: deriveNameFromEmail(email),
    email,
    password,
    budget: 0,
    goalAmount: 0,
    expenses: [],
    wallet: {
      balance: 0,
      transactions: []
    },
    activityLog: []
  });

  user.activityLog.unshift(buildActivity("Account created", `${user.name} created a FinSight account.`));
  users.push(user);
  saveUsers(users);
  signupForm.reset();
  switchAuthTab("login");
  showToast("Signup successful. Please log in.", "success");
}

function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value.trim();

  if (!email || !password) {
    showToast("Please enter both email and password.", "error");
    return;
  }

  const matchedUser = getUsers().find((user) => user.email === email && user.password === password);
  if (!matchedUser) {
    showToast("Invalid login credentials.", "error");
    return;
  }

  currentUser = ensureUserShape(matchedUser);
  saveUser(currentUser);
  addActivity("Logged in", "User signed in successfully.");
  setCurrentSession(currentUser.id);
  switchAuthView(false);
  loginForm.reset();
  renderApp();
  showToast("Login successful.", "success");
}

function logoutUser() {
  if (!currentUser) {
    return;
  }

  addActivity("Logged out", "User signed out from FinSight.");
  clearCurrentSession();
  currentUser = null;
  resetExpenseForm();
  switchAuthTab("login");
  switchAuthView(true);
  renderGuestChat();
  showToast("Logged out successfully.", "success");
}
// FEATURE END: Authentication

// FEATURE START: Expense Management
function handleExpenseSubmit(event) {
  event.preventDefault();
  if (!currentUser) {
    return;
  }

  const amount = Number(document.getElementById("expense-amount").value);
  const notes = document.getElementById("expense-notes").value.trim();
  const detectedCategory = detectCategoryFromNotes(notes);
  const chosenCategory = document.getElementById("expense-category").value || detectedCategory;
  const date = document.getElementById("expense-date").value;

  if (!amount || amount <= 0 || !date || !notes) {
    showToast("Please enter valid amount, date, and notes.", "error");
    return;
  }

  if (!chosenCategory) {
    showToast("Please choose a category or use notes with a known keyword.", "error");
    return;
  }

  const updatedUser = getUserById(currentUser.id);
  if (editingExpenseId) {
    updatedUser.expenses = updatedUser.expenses.map((expense) =>
      expense.id === editingExpenseId
        ? { ...expense, amount, category: chosenCategory, date, notes, updatedAt: new Date().toISOString() }
        : expense
    );
    saveUser(updatedUser);
    addActivity("Expense updated", `${chosenCategory} expense updated for Rs ${formatNumber(amount)}.`);
    showToast("Expense updated successfully.", "success");
  } else {
    updatedUser.expenses.unshift({
      id: `expense-${Date.now()}`,
      amount,
      category: chosenCategory,
      date,
      notes,
      createdAt: new Date().toISOString()
    });
    saveUser(updatedUser);
    addActivity("Expense added", `${chosenCategory} expense added for Rs ${formatNumber(amount)}.`);
    showToast("Expense added successfully.", "success");
  }

  currentUser = getUserById(currentUser.id);
  resetExpenseForm();
  renderApp();
  showSection("dashboard");
}

function startExpenseEdit(expenseId) {
  const expense = currentUser.expenses.find((item) => item.id === expenseId);
  if (!expense) {
    return;
  }

  editingExpenseId = expenseId;
  document.getElementById("expense-id").value = expense.id;
  document.getElementById("expense-amount").value = expense.amount;
  document.getElementById("expense-category").value = expense.category;
  document.getElementById("expense-date").value = expense.date;
  document.getElementById("expense-notes").value = expense.notes;
  document.getElementById("expense-form-title").textContent = "Edit Expense";
  document.getElementById("expense-submit-btn").textContent = "Update Expense";
  expenseCancelBtn.classList.remove("hidden");
  applyAutoCategoryHint();
  showSection("expenses");
}

function deleteExpense(expenseId) {
  const updatedUser = getUserById(currentUser.id);
  const expense = updatedUser.expenses.find((item) => item.id === expenseId);
  if (!expense) {
    return;
  }

  updatedUser.expenses = updatedUser.expenses.filter((item) => item.id !== expenseId);
  saveUser(updatedUser);
  addActivity("Expense deleted", `${expense.category} expense of Rs ${formatNumber(expense.amount)} was removed.`);
  currentUser = getUserById(currentUser.id);
  renderApp();
  showToast("Expense deleted successfully.", "success");
}

function resetExpenseForm() {
  editingExpenseId = null;
  expenseForm.reset();
  setDefaultDate();
  document.getElementById("expense-form-title").textContent = "Add Expense";
  document.getElementById("expense-submit-btn").textContent = "Add Expense";
  document.getElementById("auto-category-hint").textContent = 'Type notes like "pizza" or "uber" to auto-detect category.';
  expenseCancelBtn.classList.add("hidden");
}

function applyAutoCategoryHint() {
  const notes = document.getElementById("expense-notes").value.trim();
  const detected = detectCategoryFromNotes(notes);
  const hint = document.getElementById("auto-category-hint");

  if (detected) {
    document.getElementById("expense-category").value = detected;
    hint.textContent = `Smart detection matched this expense to ${detected}.`;
  } else {
    hint.textContent = 'Type notes like "pizza" or "uber" to auto-detect category.';
  }
}
// FEATURE END: Expense Management

// FEATURE START: Wallet System
function handleWalletSubmit(event) {
  event.preventDefault();
  const amount = Number(document.getElementById("wallet-amount").value);
  const action = document.getElementById("wallet-action").value;

  if (!amount || amount <= 0) {
    showToast("Please enter a valid wallet amount.", "error");
    return;
  }

  const updatedUser = getUserById(currentUser.id);
  const wallet = ensureWalletShape(updatedUser.wallet);

  if (action === "withdraw" && amount > wallet.balance) {
    showToast("Insufficient wallet balance for this withdrawal.", "error");
    return;
  }

  wallet.balance = action === "add" ? wallet.balance + amount : wallet.balance - amount;
  wallet.transactions.unshift({
    type: action,
    amount,
    date: new Date().toISOString()
  });

  updatedUser.wallet = wallet;
  saveUser(updatedUser);
  addActivity(
    action === "add" ? "Wallet credited" : "Wallet debited",
    `${action === "add" ? "Added" : "Withdrawn"} Rs ${formatNumber(amount)} ${action === "add" ? "to" : "from"} wallet.`
  );
  currentUser = getUserById(currentUser.id);
  walletForm.reset();
  document.getElementById("wallet-action").value = "add";
  renderApp();
  showToast(`Wallet ${action === "add" ? "updated" : "withdrawal completed"} successfully.`, "success");
}
// FEATURE END: Wallet System

// FEATURE START: Budget and Goals
function handleBudgetSave(event) {
  event.preventDefault();
  const budgetValue = Number(document.getElementById("monthly-budget").value);

  if (Number.isNaN(budgetValue) || budgetValue < 0) {
    showToast("Monthly budget must be 0 or more.", "error");
    return;
  }

  const updatedUser = getUserById(currentUser.id);
  updatedUser.budget = budgetValue;
  saveUser(updatedUser);
  addActivity("Budget updated", `Monthly budget set to Rs ${formatNumber(budgetValue)}.`);
  currentUser = getUserById(currentUser.id);
  renderApp();
  showToast("Budget saved successfully.", "success");
}

function handleGoalSave(event) {
  event.preventDefault();
  const goalAmount = Number(document.getElementById("goal-amount").value);

  if (Number.isNaN(goalAmount) || goalAmount < 0) {
    showToast("Savings goal must be 0 or more.", "error");
    return;
  }

  const updatedUser = getUserById(currentUser.id);
  updatedUser.goalAmount = goalAmount;
  saveUser(updatedUser);
  addActivity("Goal updated", `Savings goal set to Rs ${formatNumber(goalAmount)}.`);
  currentUser = getUserById(currentUser.id);
  renderApp();
  showToast("Savings goal updated.", "success");
}
// FEATURE END: Budget and Goals

// FEATURE START: App Rendering
function renderApp() {
  if (!currentUser) {
    return;
  }

  currentUser = ensureUserShape(getUserById(currentUser.id));
  saveUser(currentUser);

  document.getElementById("welcome-message").textContent = `Welcome, ${currentUser.name}`;
  renderDashboard();
  renderExpenseTable();
  renderReports();
  renderWallet();
  renderGoals();
  renderProfile();
  renderAdvisorCards();
  renderDefaultChat();
}

function renderDashboard() {
  const totalExpenses = getTotalExpenses(currentUser.expenses);
  const budget = Number(currentUser.budget || 0);
  const walletBalance = ensureWalletShape(currentUser.wallet).balance;
  const remainingBudget = budget - totalExpenses;
  const usage = getBudgetUsage(totalExpenses, budget);

  document.getElementById("total-expenses").textContent = formatCurrency(totalExpenses);
  document.getElementById("remaining-budget").textContent = formatCurrency(remainingBudget);
  document.getElementById("wallet-balance-card").textContent = formatCurrency(walletBalance);
  document.getElementById("hero-activity-count").textContent = String((currentUser.activityLog || []).length);
  document.getElementById("sidebar-budget-bar").style.width = `${Math.min(usage, 100)}%`;
  document.getElementById("sidebar-budget-text").textContent = `${usage}% used`;

  renderCategoryBreakdown();
  renderRecentTransactions();
  renderSmartTips();
  renderInvestmentRecommendation();
  renderActivityLog();
}

function renderCategoryBreakdown() {
  const container = document.getElementById("category-breakdown");
  const rows = CATEGORIES.map((category) => {
    const total = currentUser.expenses
      .filter((expense) => expense.category === category)
      .reduce((sum, expense) => sum + Number(expense.amount), 0);

    return `
      <div class="stack-item">
        <div>
          <strong>${category}</strong>
          <p>${formatCurrency(total)}</p>
        </div>
        <span style="width:12px;height:12px;border-radius:999px;background:${CATEGORY_COLORS[category]};display:block;"></span>
      </div>
    `;
  });

  container.innerHTML = currentUser.expenses.length
    ? rows.join("")
    : buildEmptyState("No expenses yet. Add one to view category breakdown.");
}

function renderRecentTransactions() {
  const container = document.getElementById("recent-transactions");
  const recent = [...currentUser.expenses]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  container.innerHTML = recent.length
    ? recent.map((expense) => `
        <div class="stack-item">
          <div>
            <strong>${expense.category}</strong>
            <p>${expense.notes}</p>
          </div>
          <div>
            <strong>${formatCurrency(expense.amount)}</strong>
            <p>${formatDate(expense.date)}</p>
          </div>
        </div>
      `).join("")
    : buildEmptyState("No recent transactions available.");
}

function renderSmartTips() {
  const container = document.getElementById("smart-tips");
  const tips = generateSmartTips(currentUser);
  container.innerHTML = tips.map((tip) => `
    <div class="tip-card">
      <strong>${tip.title}</strong>
      <p>${tip.message}</p>
    </div>
  `).join("");
}

function renderInvestmentRecommendation() {
  const tip = getInvestmentTip(currentUser);
  document.getElementById("investment-tip").innerHTML = `<strong>${tip.title}</strong><p>${tip.message}</p>`;
}

function renderActivityLog() {
  const container = document.getElementById("activity-log");
  const items = (currentUser.activityLog || []).slice(0, 8);
  container.innerHTML = items.length
    ? items.map((entry) => `
        <div class="stack-item">
          <div>
            <strong>${entry.action}</strong>
            <p>${entry.details}</p>
          </div>
          <p>${formatDateTime(entry.timestamp)}</p>
        </div>
      `).join("")
    : buildEmptyState("No activity recorded yet.");
}

function renderExpenseTable() {
  const body = document.getElementById("expense-table-body");
  const expenses = [...currentUser.expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

  body.innerHTML = expenses.length
    ? expenses.map((expense) => `
        <tr>
          <td>${formatCurrency(expense.amount)}</td>
          <td>${expense.category}</td>
          <td>${formatDate(expense.date)}</td>
          <td>${expense.notes}</td>
          <td>
            <div class="button-row">
              <button class="ghost-btn" type="button" data-action="edit" data-id="${expense.id}">Edit</button>
              <button class="ghost-btn" type="button" data-action="delete" data-id="${expense.id}">Delete</button>
            </div>
          </td>
        </tr>
      `).join("")
    : `<tr><td colspan="5"><div class="subtle-card">No expenses saved yet.</div></td></tr>`;

  body.querySelectorAll("[data-action='edit']").forEach((button) => {
    button.addEventListener("click", () => startExpenseEdit(button.dataset.id));
  });
  body.querySelectorAll("[data-action='delete']").forEach((button) => {
    button.addEventListener("click", () => deleteExpense(button.dataset.id));
  });
}

function renderReports() {
  if (!currentUser) {
    return;
  }

  const filteredExpenses = getFilteredExpenses(currentUser.expenses);
  const monthlyExpenses = getCurrentMonthExpenses(currentUser.expenses);
  const filteredTotal = getTotalExpenses(filteredExpenses);

  document.getElementById("monthly-expense-total").textContent = formatCurrency(getTotalExpenses(monthlyExpenses));
  document.getElementById("filtered-total").textContent = formatCurrency(filteredTotal);

  renderReportSummary(filteredExpenses, filteredTotal);
  drawReportChart(filteredExpenses);
}

function renderReportSummary(filteredExpenses, filteredTotal) {
  const summary = document.getElementById("report-summary");
  const totals = CATEGORIES.map((category) => ({
    category,
    total: filteredExpenses
      .filter((expense) => expense.category === category)
      .reduce((sum, expense) => sum + Number(expense.amount), 0)
  })).filter((item) => item.total > 0);

  summary.innerHTML = totals.length
    ? totals.map((item) => `
        <div class="stack-item">
          <div>
            <strong>${item.category}</strong>
            <p>${filteredTotal ? Math.round((item.total / filteredTotal) * 100) : 0}% of filtered spend</p>
          </div>
          <strong>${formatCurrency(item.total)}</strong>
        </div>
      `).join("")
    : buildEmptyState("No filtered records available for this report.");
}

function renderWallet() {
  const wallet = ensureWalletShape(currentUser.wallet);
  document.getElementById("wallet-balance-main").textContent = formatCurrency(wallet.balance);

  const history = document.getElementById("wallet-history");
  history.innerHTML = wallet.transactions.length
    ? wallet.transactions.slice(0, 8).map((transaction) => `
        <div class="stack-item">
          <div>
            <strong>${transaction.type === "add" ? "Money Added" : "Withdrawal / UPI Transfer"}</strong>
            <p>${formatDateTime(transaction.date)}</p>
          </div>
          <strong>${transaction.type === "add" ? "+" : "-"} ${formatCurrency(transaction.amount)}</strong>
        </div>
      `).join("")
    : buildEmptyState("No wallet transactions yet.");
}

function renderGoals() {
  const goal = Number(currentUser.goalAmount || 0);
  const availableSavings = Math.max(Number(currentUser.budget || 0) - getTotalExpenses(currentUser.expenses), 0) + ensureWalletShape(currentUser.wallet).balance;
  const progress = goal > 0 ? Math.min(Math.round((availableSavings / goal) * 100), 100) : 0;

  document.getElementById("goal-amount").value = goal || "";
  document.getElementById("goal-progress-text").textContent = `${progress}%`;
  document.getElementById("goal-progress-bar").style.width = `${progress}%`;
  document.getElementById("goal-summary").textContent = goal > 0
    ? `You currently have about ${formatCurrency(availableSavings)} that could support your ${formatCurrency(goal)} target.`
    : "Set a goal to start tracking your savings progress.";
  document.getElementById("goal-insight").innerHTML = `<strong>Goal Strategy</strong><p>${getGoalInsight(goal, availableSavings)}</p>`;
}

function renderProfile() {
  const totalExpenses = getTotalExpenses(currentUser.expenses);
  const usage = getBudgetUsage(totalExpenses, Number(currentUser.budget || 0));

  document.getElementById("profile-name").textContent = currentUser.name;
  document.getElementById("profile-email").textContent = currentUser.email;
  document.getElementById("profile-avatar").textContent = currentUser.name.charAt(0).toUpperCase();
  document.getElementById("monthly-budget").value = currentUser.budget || "";
  document.getElementById("budget-usage-text").textContent = `${usage}%`;
  document.getElementById("budget-usage-bar").style.width = `${Math.min(usage, 100)}%`;
  document.getElementById("budget-suggestion-box").innerHTML = getBudgetPlanningMarkup(Number(currentUser.budget || 0));
  document.getElementById("planning-tip-text").textContent = getPlanningTip(Number(currentUser.budget || 0));
}

function renderAdvisorCards() {
  const grid = document.getElementById("advisor-grid");
  grid.innerHTML = ADVISORS.map((advisor) => `
    <article class="advisor-card ${advisor.trusted ? "trusted-card" : ""}">
      <div class="advisor-head">
        <h4>${advisor.name}</h4>
        <span class="premium-tag"><i class="fa-solid fa-crown"></i>Premium Required</span>
      </div>
      <p>${advisor.experience}</p>
      <div class="advisor-meta">
        <span class="verified-tag"><i class="fa-solid fa-badge-check"></i>Verified</span>
        <span class="rating-tag"><i class="fa-solid fa-star"></i>${advisor.rating}</span>
      </div>
      <p>${advisor.reviews} user reviews with strong trust indicators.</p>
      <button class="primary-btn contact-btn" type="button">Contact Advisor</button>
    </article>
  `).join("");

  grid.querySelectorAll(".contact-btn").forEach((button) => {
    button.addEventListener("click", () => {
      showToast("Premium feature demo: advisor contact is locked.", "success");
    });
  });
}
// FEATURE END: App Rendering

// FEATURE START: Chat Assistant
function renderGuestChat() {
  chatWindow.innerHTML = `
    <div class="chat-bubble assistant">
      <strong>FinSight Assistant</strong>
      <p>Log in to ask about spending patterns, wallet balance, budget status, or savings ideas.</p>
    </div>
  `;
}

function renderDefaultChat() {
  if (!currentUser) {
    renderGuestChat();
    return;
  }

  chatWindow.innerHTML = `
    <div class="chat-bubble assistant">
      <strong>FinSight Assistant</strong>
      <p>Hello ${currentUser.name}. Ask where you are spending more, how to save money, or what your wallet balance is.</p>
    </div>
  `;
}

function handleChatPrompt(promptText) {
  document.getElementById("chat-input").value = promptText;
  processChatMessage(promptText);
}

function handleChatSubmit(event) {
  event.preventDefault();
  const input = document.getElementById("chat-input");
  const message = input.value.trim();

  if (!message) {
    showToast("Please type a message for the chat assistant.", "error");
    return;
  }

  processChatMessage(message);
  input.value = "";
}

function processChatMessage(message) {
  if (!currentUser) {
    showToast("Please log in to use the chat assistant.", "error");
    return;
  }

  appendChatBubble("user", "You", message);
  appendChatBubble("assistant", "FinSight Assistant", getChatResponse(message, currentUser));
}

function appendChatBubble(role, title, message) {
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${role}`;
  bubble.innerHTML = `<strong>${title}</strong><p>${message}</p>`;
  chatWindow.appendChild(bubble);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}
// FEATURE END: Chat Assistant

// FEATURE START: Navigation and Theme
function showSection(sectionName) {
  navButtons.forEach((button) => button.classList.toggle("active", button.dataset.section === sectionName));
  contentSections.forEach((section) => {
    const isActive = section.id === `section-${sectionName}`;
    section.classList.toggle("active-section", isActive);
    section.classList.toggle("fade-in", isActive);
  });
  sidebar.classList.remove("open");

  if (sectionName === "reports") {
    renderReports();
  }
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark-mode");
  localStorage.setItem(STORAGE_KEYS.theme, isDark ? "dark" : "light");
  if (currentUser) {
    drawReportChart(getFilteredExpenses(currentUser.expenses));
  }
}

function applyStoredTheme() {
  document.body.classList.toggle("dark-mode", localStorage.getItem(STORAGE_KEYS.theme) === "dark");
}
// FEATURE END: Navigation and Theme

// FEATURE START: Reports and Export
function getFilteredExpenses(expenses) {
  const category = reportCategoryFilter.value;
  const startDate = reportStartDate.value;
  const endDate = reportEndDate.value;

  return expenses.filter((expense) => {
    const matchesCategory = category === "All" || expense.category === category;
    const matchesStart = !startDate || expense.date >= startDate;
    const matchesEnd = !endDate || expense.date <= endDate;
    return matchesCategory && matchesStart && matchesEnd;
  });
}

function downloadCsvReport() {
  if (!currentUser) {
    return;
  }

  const expenses = getFilteredExpenses(currentUser.expenses);
  if (!expenses.length) {
    showToast("No filtered data available to export.", "error");
    return;
  }

  const rows = [
    ["Amount", "Category", "Date", "Notes"],
    ...expenses.map((expense) => [expense.amount, expense.category, expense.date, expense.notes])
  ];

  const csvContent = rows.map((row) => row.map(escapeCsvValue).join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "finsight-report.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("CSV report downloaded.", "success");
}

function drawReportChart(expenses) {
  const ctx = chartCanvas.getContext("2d");
  const width = chartCanvas.width;
  const height = chartCanvas.height;
  ctx.clearRect(0, 0, width, height);

  const style = getComputedStyle(document.body);
  const textColor = style.getPropertyValue("--text").trim() || "#10213f";
  const mutedColor = style.getPropertyValue("--muted").trim() || "#5e6f8d";
  const bgColor = style.getPropertyValue("--card").trim() || "#ffffff";

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  const totals = CATEGORIES.map((category) => ({
    category,
    total: expenses
      .filter((expense) => expense.category === category)
      .reduce((sum, expense) => sum + Number(expense.amount), 0)
  }));

  const maxValue = Math.max(...totals.map((item) => item.total), 1);
  const padding = { top: 30, right: 20, bottom: 54, left: 54 };
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  const gap = 18;
  const barWidth = usableWidth / totals.length - gap;

  ctx.strokeStyle = mutedColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, height - padding.bottom);
  ctx.lineTo(width - padding.right, height - padding.bottom);
  ctx.stroke();

  ctx.fillStyle = mutedColor;
  ctx.font = "13px Inter";
  ctx.fillText("Expenses", 8, padding.top - 8);

  totals.forEach((item, index) => {
    const barHeight = (item.total / maxValue) * usableHeight;
    const x = padding.left + index * (barWidth + gap) + 10;
    const y = height - padding.bottom - barHeight;

    ctx.fillStyle = CATEGORY_COLORS[item.category];
    drawRoundedBar(ctx, x, y, barWidth, Math.max(barHeight, 8), 12);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.font = "12px Inter";
    ctx.fillText(item.category, x, height - padding.bottom + 22);
    ctx.fillText(`Rs ${formatNumber(item.total)}`, x, y - 10);
  });
}

function drawRoundedBar(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
// FEATURE END: Reports and Export

// FEATURE START: Smart Insights
function generateSmartTips(user) {
  const tips = [];
  const totals = getTotalsByCategory(user.expenses);
  const totalExpenses = getTotalExpenses(user.expenses);
  const budget = Number(user.budget || 0);

  if (!user.expenses.length) {
    return [{ title: "Start Tracking", message: "Add a few expenses to unlock smart savings insights." }];
  }

  const topCategory = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  if (topCategory && topCategory[1] > 0) {
    tips.push({
      title: "Highest Spend Category",
      message: `${topCategory[0]} is your top category at ${formatCurrency(topCategory[1])}.`
    });
  }

  if (totals.Food > totalExpenses * 0.35) {
    tips.push({
      title: "Reduce Food Spending",
      message: "Food is taking a large share of your expenses. Consider a weekly dining limit."
    });
  }

  if (budget > 0 && totalExpenses > budget) {
    tips.push({
      title: "You Are Overspending",
      message: `Your expenses exceed budget by ${formatCurrency(totalExpenses - budget)} this month.`
    });
  }

  if (totals.Travel > totalExpenses * 0.25) {
    tips.push({
      title: "Travel Control Tip",
      message: "Travel costs are high. Try route planning or shared rides to cut spending."
    });
  }

  if (!tips.length) {
    tips.push({
      title: "Healthy Spending Pattern",
      message: "Your category distribution looks balanced. Keep following the same discipline."
    });
  }

  return tips;
}

function getInvestmentTip(user) {
  const budget = Number(user.budget || 0);
  const expenses = getTotalExpenses(user.expenses);
  const wallet = ensureWalletShape(user.wallet).balance;
  const savings = Math.max(budget - expenses, 0) + wallet;

  if (!budget) {
    return {
      title: "Set a Budget First",
      message: "Add a monthly budget so FinSight can produce more accurate savings and investing guidance."
    };
  }

  if (savings <= 0) {
    return {
      title: "Focus on Cash Flow",
      message: "There is no savings room right now. Reduce discretionary expenses before exploring investments."
    };
  }

  if (savings < budget * 0.15) {
    return {
      title: "Build Emergency Savings",
      message: "Your current surplus is modest. Keep it liquid as a backup fund for now."
    };
  }

  return {
    title: "Beginner Investment Suggestion",
    message: `With about ${formatCurrency(savings)} available, you could split money between emergency savings and a basic SIP-style investment plan.`
  };
}

function getBudgetPlanningMarkup(budget) {
  if (!budget) {
    return "<strong>Budget Planning</strong><p>Set a monthly budget to receive category-wise planning suggestions.</p>";
  }

  const splits = [
    { label: "Food", value: budget * 0.25 },
    { label: "Travel", value: budget * 0.15 },
    { label: "Bills", value: budget * 0.30 },
    { label: "Shopping", value: budget * 0.15 },
    { label: "Savings / Others", value: budget * 0.15 }
  ];

  return `
    <strong>Budget Planning</strong>
    <p>Suggested split for ${formatCurrency(budget)}:</p>
    ${splits.map((item) => `<p>${item.label}: ${formatCurrency(item.value)}</p>`).join("")}
  `;
}

function getPlanningTip(budget) {
  if (!budget) {
    return "Set a budget to unlock tailored category planning.";
  }
  return `For a ${formatCurrency(budget)} budget, protect bills first and cap shopping early to improve savings.`;
}

function getGoalInsight(goal, availableSavings) {
  if (!goal) {
    return "Set a savings goal to receive progress insight and planning suggestions.";
  }
  if (availableSavings >= goal) {
    return "Your current savings capacity is strong enough to fully support this goal.";
  }
  return `You need about ${formatCurrency(goal - availableSavings)} more to fully reach this target.`;
}
// FEATURE END: Smart Insights

// FEATURE START: Chat Intelligence
function getChatResponse(message, user) {
  const normalized = message.toLowerCase();
  const totals = getTotalsByCategory(user.expenses);
  const highest = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  const budget = Number(user.budget || 0);
  const expenses = getTotalExpenses(user.expenses);
  const remaining = budget - expenses;
  const walletBalance = ensureWalletShape(user.wallet).balance;

  if (normalized.includes("spending more")) {
    return highest && highest[1] > 0
      ? `You are spending the most on ${highest[0]} at ${formatCurrency(highest[1])}.`
      : "You do not have enough expense data yet to identify a top category.";
  }

  if (normalized.includes("save money")) {
    return generateSmartTips(user).map((tip) => tip.message).join(" ");
  }

  if (normalized.includes("wallet")) {
    return `Your current demo wallet balance is ${formatCurrency(walletBalance)}.`;
  }

  if (normalized.includes("budget")) {
    if (!budget) {
      return "You have not set a monthly budget yet. Open Profile to set one.";
    }
    return `Your budget is ${formatCurrency(budget)} and your remaining budget is ${formatCurrency(remaining)}.`;
  }

  if (normalized.includes("invest")) {
    return getInvestmentTip(user).message;
  }

  return "I can help with spending categories, budget status, wallet balance, savings tips, and basic investment suggestions.";
}
// FEATURE END: Chat Intelligence

// FEATURE START: Utility Helpers
function ensureUserShape(user) {
  return {
    ...user,
    name: user.name || deriveNameFromEmail(user.email || "FinSight User"),
    budget: Number(user.budget || 0),
    goalAmount: Number(user.goalAmount || 0),
    expenses: Array.isArray(user.expenses) ? user.expenses : [],
    wallet: ensureWalletShape(user.wallet),
    activityLog: Array.isArray(user.activityLog) ? user.activityLog : []
  };
}

function ensureWalletShape(wallet) {
  return {
    balance: Number(wallet?.balance || 0),
    transactions: Array.isArray(wallet?.transactions) ? wallet.transactions : []
  };
}

function buildActivity(action, details) {
  return {
    id: `log-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    action,
    details,
    timestamp: new Date().toISOString()
  };
}

function addActivity(action, details) {
  const updatedUser = getUserById(currentUser.id);
  if (!updatedUser) {
    return;
  }

  updatedUser.activityLog = updatedUser.activityLog || [];
  updatedUser.activityLog.unshift(buildActivity(action, details));
  updatedUser.activityLog = updatedUser.activityLog.slice(0, 25);
  saveUser(updatedUser);
}

function detectCategoryFromNotes(notes) {
  const normalized = notes.toLowerCase();
  const rule = NOTE_CATEGORY_RULES.find((entry) =>
    entry.keywords.some((keyword) => normalized.includes(keyword))
  );
  return rule ? rule.category : "";
}

function getTotalsByCategory(expenses) {
  return CATEGORIES.reduce((accumulator, category) => {
    accumulator[category] = expenses
      .filter((expense) => expense.category === category)
      .reduce((sum, expense) => sum + Number(expense.amount), 0);
    return accumulator;
  }, {});
}

function getTotalExpenses(expenses) {
  return expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
}

function getBudgetUsage(totalExpenses, budget) {
  if (!budget) {
    return totalExpenses > 0 ? 100 : 0;
  }
  return Math.round((totalExpenses / budget) * 100);
}

function getCurrentMonthExpenses(expenses) {
  const now = new Date();
  return expenses.filter((expense) => {
    const expenseDate = new Date(expense.date);
    return expenseDate.getMonth() === now.getMonth() && expenseDate.getFullYear() === now.getFullYear();
  });
}

function deriveNameFromEmail(email) {
  const local = email.split("@")[0] || "FinSight User";
  return local
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function escapeCsvValue(value) {
  const text = String(value ?? "");
  if (text.includes(",") || text.includes('"') || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function buildEmptyState(message) {
  return `<div class="subtle-card">${message}</div>`;
}

function setDefaultDate() {
  const dateInput = document.getElementById("expense-date");
  if (dateInput) {
    dateInput.value = new Date().toISOString().split("T")[0];
  }
}

function formatCurrency(value) {
  return `Rs ${formatNumber(value)}`;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatDateTime(dateString) {
  return new Date(dateString).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
// FEATURE END: Utility Helpers