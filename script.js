(() => {
  const STORAGE_KEY = "pennywise-planner-v1";
  const categories = [
    { id: "rent", name: "Rent & housing", group: "home", icon: "⌂", budget: 15000 },
    { id: "utilities", name: "Utilities & phone", group: "home", icon: "ϟ", budget: 2600 },
    { id: "groceries", name: "Groceries", group: "life", icon: "♧", budget: 5200 },
    { id: "children", name: "Children & family", group: "life", icon: "♡", budget: 4000 },
    { id: "travel", name: "Travel & transport", group: "life", icon: "↗", budget: 3000 },
    { id: "health", name: "Health & personal", group: "life", icon: "✳", budget: 1800 },
    { id: "fun", name: "Fun & little extras", group: "life", icon: "☼", budget: 2400 }
  ];

  function localDateOffset(offset) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  const defaultData = {
    income: 52000,
    budgets: Object.fromEntries(categories.map((category) => [category.id, category.budget])),
    debtPayments: 6500,
    transactions: [
      { id: "sample-1", name: "Weekly groceries", category: "groceries", amount: 684.2, date: localDateOffset(-1) },
      { id: "sample-2", name: "Bus pass", category: "travel", amount: 240, date: localDateOffset(-2) },
      { id: "sample-3", name: "Coffee with Maya", category: "fun", amount: 85, date: localDateOffset(-3) }
    ],
    reminders: [
      { id: "sample-r1", name: "Car loan payment", amount: 3200, date: localDateOffset(5), recurring: true, category: "debt" },
      { id: "sample-r2", name: "Pay back Jamie", amount: 450, date: localDateOffset(11), recurring: false, category: "family" },
      { id: "sample-r3", name: "Phone bill", amount: 680, date: localDateOffset(18), recurring: true, category: "utilities" }
    ]
  };
  const $ = (selector) => document.querySelector(selector);
  const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(amount) || 0);
  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const today = localDateOffset(0);

  function readStoredData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || typeof saved !== "object") return null;
      return {
        ...defaultData,
        ...saved,
        budgets: { ...defaultData.budgets, ...(saved.budgets || {}) },
        transactions: Array.isArray(saved.transactions) ? saved.transactions : defaultData.transactions,
        reminders: Array.isArray(saved.reminders) ? saved.reminders : defaultData.reminders
      };
    } catch (error) {
      console.warn("Pennywise could not load its saved plan.", error);
      return null;
    }
  }

  let state = readStoredData() || defaultData;

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Pennywise could not save your plan.", error);
      showToast("Your browser couldn’t save this change. Check your storage settings.");
    }
  }

  function monthTransactions() {
    const prefix = today.slice(0, 7);
    return state.transactions.filter((item) => item.date && item.date.slice(0, 7) === prefix);
  }

  function categorySpent(id) {
    return monthTransactions().filter((item) => item.category === id).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }

  function totals() {
    const budget = categories.reduce((sum, item) => sum + Number(state.budgets[item.id] || 0), 0);
    const spent = monthTransactions().reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const recurringDebts = state.reminders.filter((item) => item.recurring && item.category !== "utilities").reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const debtPlan = Math.max(Number(state.debtPayments || 0), recurringDebts);
    const surplus = Number(state.income || 0) - budget - debtPlan;
    return { budget, spent, debtPlan, surplus, savings: Math.max(0, surplus) * 0.6, investments: Math.max(0, surplus) * 0.4 };
  }

  function currentWeekSpent() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return monthTransactions().filter((item) => categories.some((category) => category.id === item.category && category.group === "life") && new Date(`${item.date}T12:00:00`) >= start).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }

  function renderDashboard() {
    const t = totals();
    const income = Number(state.income || 0);
    const commitments = t.budget + t.debtPlan;
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const flexibleBudget = categories.filter((item) => item.group === "life").reduce((sum, item) => sum + Number(state.budgets[item.id] || 0), 0);
    const flexibleTransactions = monthTransactions().filter((transaction) => categories.some((item) => item.id === transaction.category && item.group === "life"));
    const dailyBudget = flexibleBudget / daysInMonth;
    const dailySpent = flexibleTransactions.filter((item) => item.date === today).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const spentSoFar = flexibleTransactions.filter((item) => Number(item.date.slice(-2)) <= new Date().getDate()).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const weeklyBudget = flexibleBudget / (daysInMonth / 7);

    $("#incomeInput").value = income;
    $("#plannedBalance").textContent = money(Math.max(0, t.surplus));
    $("#balanceMessage").textContent = t.surplus < 0 ? `Your plan is ${money(Math.abs(t.surplus))} over income. Try adjusting a category.` : t.surplus === 0 ? "Your plan uses every dollar. Nice and clear." : "A little room for what matters.";
    $("#balanceProgress").style.width = `${Math.max(3, Math.min(100, income ? commitments / income * 100 : 0))}%`;
    $("#savingAmount").textContent = money(t.savings);
    $("#investAmount").textContent = money(t.investments);
    $("#savingBar").style.width = `${Math.max(4, income ? t.savings / income * 100 : 0)}%`;
    $("#investBar").style.width = `${Math.max(4, income ? t.investments / income * 100 : 0)}%`;

    const home = Number(state.budgets.rent || 0) + Number(state.budgets.utilities || 0);
    const life = t.budget - home;
    $("#homeTotal").textContent = money(home);
    $("#lifeTotal").textContent = money(life);
    $("#debtTotal").textContent = money(t.debtPlan);
    $("#futureTotal").textContent = money(t.savings + t.investments);
    $("#donutPercent").textContent = `${income ? Math.min(100, Math.round(commitments / income * 100)) : 0}%`;
    const homePct = income ? home / income * 100 : 0;
    const lifePct = income ? life / income * 100 : 0;
    const debtPct = income ? t.debtPlan / income * 100 : 0;
    const futurePct = income ? (t.savings + t.investments) / income * 100 : 0;
    const plannedPct = Math.min(100, homePct + lifePct + debtPct + futurePct);
    $("#budgetDonut").style.background = `conic-gradient(#b8dd83 0% ${homePct}%,#f1d4bf ${homePct}% ${homePct + lifePct}%,#d9d8ef ${homePct + lifePct}% ${homePct + lifePct + debtPct}%,#dfe9d3 ${homePct + lifePct + debtPct}% ${plannedPct}%,#edf0e9 ${plannedPct}% 100%)`;
    $("#planNoteText").textContent = t.surplus < 0 ? "Your planned commitments are higher than income. Adjust the categories to find more breathing room." : `Your plan gives ${money(t.surplus)} a purpose after planned bills and category budgets.`;
    $("#todayRemaining").textContent = money(Math.max(0, dailyBudget - dailySpent));
    $("#todayDate").textContent = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date(`${today}T12:00:00`));
    $("#weekRemaining").textContent = money(Math.max(0, weeklyBudget - currentWeekSpent()));
    $("#monthRemaining").textContent = money(Math.max(0, flexibleBudget - spentSoFar));
    $("#currentMonthLabel").textContent = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date());
    $("#monthSpentLabel").textContent = `${money(t.spent)} this month`;
    renderCategories();
    renderTransactions();
    renderReminders();
    renderInsight(t);
  }

  function renderCategories() {
    $("#categoryList").innerHTML = categories.map((item) => {
      const budget = Number(state.budgets[item.id] || 0);
      const spent = categorySpent(item.id);
      return `<div class="category-row"><span class="category-symbol">${item.icon}</span><span class="category-copy"><strong>${esc(item.name)}</strong><small>${money(spent)} spent · ${money(Math.max(0, budget - spent))} left</small></span><span class="category-amount">${money(budget)}<small> / month</small></span></div>`;
    }).join("");
    $("#expenseCategory").innerHTML = categories.map((item) => `<option value="${item.id}">${esc(item.name)}</option>`).join("");
    $("#expenseCategory").value = "groceries";
  }

  function renderTransactions() {
    const items = state.transactions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
    if (!items.length) {
      $("#transactionList").innerHTML = '<div class="empty-state"><span>✳</span>No spending logged yet. Add your first little expense.</div>';
      return;
    }
    $("#transactionList").innerHTML = items.map((item) => {
      const category = categories.find((entry) => entry.id === item.category);
      const date = new Date(`${item.date}T12:00:00`);
      const label = item.date === today ? "Today" : Number.isNaN(date.getTime()) ? "Date not set" : new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(date);
      const dayName = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", { weekday: "long" });
      return `<div class="transaction-row"><span class="transaction-icon">${category ? category.icon : "✳"}</span><span class="transaction-info"><strong>${esc(item.name)}</strong><span>${esc(category ? category.name : "Everyday")} · ${esc(label)}</span></span><span class="transaction-amount">−${money(item.amount)}<small>${esc(dayName)}</small></span></div>`;
    }).join("");
  }

  function renderReminders() {
    const upcoming = state.reminders.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
    if (!upcoming.length) {
      $("#reminderList").innerHTML = '<div class="empty-state"><span>◷</span>No upcoming payments. Add a reminder to stay ahead.</div>';
      return;
    }
    $("#reminderList").innerHTML = upcoming.map((item) => {
      const parsed = new Date(`${item.date}T12:00:00`);
      const categoryName = item.category === "debt" ? "Loan / repayment" : item.category === "family" ? "Friends & family" : item.category === "utilities" ? "Monthly bill" : "Payment";
      return `<div class="reminder-row"><span class="reminder-date"><b>${parsed.getDate()}</b><small>${new Intl.DateTimeFormat("en-US", { month: "short" }).format(parsed).toUpperCase()}</small></span><span class="reminder-copy"><strong>${esc(item.name)}</strong><span>${esc(categoryName)}${item.recurring ? " · Monthly" : ""}</span></span><span class="reminder-amount">${money(item.amount)}</span></div>`;
    }).join("");
  }

  function renderInsight(t) {
    const spendByCategory = categories.map((item) => ({ ...item, spent: categorySpent(item.id), budget: Number(state.budgets[item.id] || 0) })).filter((item) => item.budget > 0).sort((a, b) => b.spent / b.budget - a.spent / a.budget);
    const highest = spendByCategory[0];
    const percent = highest ? Math.round(highest.spent / highest.budget * 100) : 0;
    const daysLeft = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate();
    if (t.surplus < 0) {
      $("#smartInsight").textContent = `Your current plan is ${money(Math.abs(t.surplus))} above your monthly income. Start with a flexible category such as fun or travel, and adjust it to a number that feels doable.`;
    } else if (highest && highest.spent > 0 && percent >= 70) {
      $("#smartInsight").textContent = `${highest.name} is at ${percent}% of its monthly plan${daysLeft > 0 ? `, with ${daysLeft} days left` : ""}. A quick check-in now could help keep the rest of the month comfortable.`;
    } else if (t.surplus > 0 && t.budget + t.debtPlan > 0) {
      $("#smartInsight").textContent = `After your planned categories and debt payments, ${money(t.surplus)} is unassigned. Your dashboard divides that into a 60% savings suggestion and 40% investing suggestion. Adjust your plan to suit your priorities.`;
    } else {
      $("#smartInsight").textContent = "Add your income and a few expenses to get a helpful note about your month.";
    }
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2800);
  }

  function openDialog(dialog) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function closeDialog(dialog) {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  function installEvents() {
    $("#incomeInput").addEventListener("change", (event) => {
      state.income = Math.max(0, Number(event.target.value) || 0);
      save();
      renderDashboard();
    });

    $("#openExpenseButton").addEventListener("click", () => {
      $("#expenseDate").value = today;
      $("#expenseDate").min = today;
      openDialog($("#expenseDialog"));
      $("#expenseName").focus();
    });
    $("#expenseForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const amount = Number($("#expenseAmount").value);
      if (!Number.isFinite(amount) || amount <= 0) {
        showToast("Enter an expense amount greater than zero.");
        return;
      }
      state.transactions.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name: $("#expenseName").value.trim(), amount, category: $("#expenseCategory").value, date: $("#expenseDate").value });
      save();
      renderDashboard();
      event.target.reset();
      $("#expenseDate").value = today;
      closeDialog($("#expenseDialog"));
      showToast("Expense added. Your plan is up to date.");
    });

    const openReminder = () => {
      $("#reminderDate").value = localDateOffset(7);
      $("#reminderDate").min = today;
      openDialog($("#reminderDialog"));
    };
    $("#openReminderButton").addEventListener("click", openReminder);
    $("#addReminderLink").addEventListener("click", openReminder);
    $("#reminderForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const amount = Number($("#reminderAmount").value);
      if (!Number.isFinite(amount) || amount <= 0) {
        showToast("Enter a payment amount greater than zero.");
        return;
      }
      const name = $("#reminderName").value.trim();
      const recurring = $("#reminderRecurring").checked;
      const category = $("#reminderType").value;
      state.reminders.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name, amount, date: $("#reminderDate").value, recurring, category });
      if (recurring) state.debtPayments = Number(state.debtPayments || 0) + amount;
      save();
      renderDashboard();
      event.target.reset();
      closeDialog($("#reminderDialog"));
      showToast("Payment reminder saved.");
    });

    const openPlanEditor = () => {
      $("#planDebt").value = Number(state.debtPayments || 0);
      $("#planEditorList").innerHTML = categories.map((item) => `<div class="plan-editor-row"><label for="budget-${item.id}">${esc(item.name)}</label><div class="input-with-prefix"><span>₹</span><input id="budget-${item.id}" type="number" min="0" step="1" value="${Number(state.budgets[item.id] || 0)}" required></div></div>`).join("");
      openDialog($("#planDialog"));
    };
    $("#editPlanButton").addEventListener("click", openPlanEditor);
    $("#editCategoriesButton").addEventListener("click", openPlanEditor);
    $("#planForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const debt = Number($("#planDebt").value);
      const budgetUpdates = categories.map((item) => Number($(`#budget-${item.id}`).value));
      if (!Number.isFinite(debt) || debt < 0 || budgetUpdates.some((amount) => !Number.isFinite(amount) || amount < 0)) {
        showToast("Enter valid non-negative amounts in your plan.");
        return;
      }
      state.debtPayments = debt;
      categories.forEach((item, index) => { state.budgets[item.id] = budgetUpdates[index]; });
      save();
      renderDashboard();
      closeDialog($("#planDialog"));
      showToast("Your monthly plan has been updated.");
    });

    const calculateSplit = () => {
      const amount = Math.max(0, Number($("#splitAmount").value) || 0);
      const people = Math.max(1, Math.floor(Number($("#splitCount").value) || 1));
      const totalCents = Math.round(amount * 100);
      const baseCents = Math.floor(totalCents / people);
      const remainder = totalCents % people;
      $("#splitResult").textContent = remainder ? `${money(baseCents / 100)}–${money((baseCents + 1) / 100)}` : money(baseCents / 100);
      $("#splitCaption").textContent = remainder
        ? `${money(amount)} total · ${remainder} ${remainder === 1 ? "person pays" : "people pay"} ${money((baseCents + 1) / 100)}, the rest ${money(baseCents / 100)}`
        : `${money(amount)} shared fairly between ${people} ${people === 1 ? "person" : "people"}`;
    };
    $("#splitCalculateButton").addEventListener("click", calculateSplit);
    $("#splitAmount").addEventListener("input", calculateSplit);
    $("#splitCount").addEventListener("input", calculateSplit);

    const reviews = [
      { quote: "I used to avoid checking my bank account. Now I know what’s coming and actually feel good about it.", name: "Sam R.", location: "Pennywise member", initial: "S" },
      { quote: "The little daily spending check keeps me honest without making me feel guilty. That’s a pretty big deal.", name: "Alex M.", location: "Pennywise member", initial: "A" },
      { quote: "We finally figured out shared bills without a spreadsheet and a very awkward group chat.", name: "Jordan L.", location: "Pennywise member", initial: "J" }
    ];
    let activeReview = 0;
    const changeReview = (direction) => {
      activeReview = (activeReview + direction + reviews.length) % reviews.length;
      const review = reviews[activeReview];
      $("#reviewQuote").textContent = review.quote;
      $("#reviewName").textContent = review.name;
      $("#reviewLocation").textContent = review.location;
      $("#reviewAvatar").textContent = review.initial;
      $("#storyCount").textContent = `${String(activeReview + 1).padStart(2, "0")} / ${String(reviews.length).padStart(2, "0")}`;
    };
    $("#storyPrev").addEventListener("click", () => changeReview(-1));
    $("#storyNext").addEventListener("click", () => changeReview(1));

    $("#contactForm").addEventListener("submit", (event) => {
      event.preventDefault();
      $("#contactFeedback").textContent = "Thanks for your note! This demo doesn’t send messages, but your form is ready to connect.";
      event.target.reset();
    });
    $(".login-trigger").addEventListener("click", () => openDialog($("#loginDialog")));
    $("#loginForm").addEventListener("submit", (event) => {
      event.preventDefault();
      $("#loginFeedback").textContent = "Sign-in isn’t connected in this demo. Your plan stays saved on this device.";
    });
    document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => closeDialog(button.closest("dialog"))));
    document.querySelectorAll("dialog").forEach((dialog) => dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    }));
    $("#menuToggle").addEventListener("click", () => {
      const isOpen = $("#mainNav").classList.toggle("open");
      $("#menuToggle").setAttribute("aria-expanded", String(isOpen));
    });
    $("#mainNav").querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      $("#mainNav").classList.remove("open");
      $("#menuToggle").setAttribute("aria-expanded", "false");
    }));
  }

  $("#footerYear").textContent = new Date().getFullYear();
  $("#splitResult").textContent = money(1200 / 3);
  $("#splitCaption").textContent = `${money(1200)} shared fairly between 3 people`;
  installEvents();
  renderDashboard();
})();