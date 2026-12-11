Pennywise Planner

Pennywise Planner is a client-side personal finance and monthly budgeting web app
built with HTML, CSS, and vanilla JavaScript. It stores data locally in the browser using
localStorage, formats currency in INR (₹), and provides category budgeting,
expense tracking, payment reminders, a bill splitter, and a live dashboard summary.


Features

● Monthly Income & Surplus Planning: Enter monthly income, adjust category
budgets and debt payments, and view remaining surplus or over-budget alerts.

● 60 / 40 Surplus Split: Automatically suggests allocating positive monthly
surplus into 60% savings and 40% investments (displayed on the dashboard
alongside overall commitments).

● Budget Breakdown & Donut Chart: Groups categories into Home (Rent &
housing, Utilities & phone) and Life (Groceries, Children & family,
Travel & transport, Health & personal, Fun & little extras),
alongside debt and future allocations, with a CSS conic-gradient donut
chart.

● Daily, Weekly & Monthly Flexible Pacing: Calculates remaining flexible budget
across the current day, week, and month-to-date.

● Expense Logging: Add transactions with amount, category, and date; persists
to localStorage and updates category spend and totals immediately.

● Payment Reminders: Track upcoming one-time and recurring payments (loans/
repayments, friends & family, monthly bills). Adding a recurring reminder also
increases debtPayments in state.

● Smart Monthly Insight: Highlights over-budget plans, categories reaching 70%
or more of budget, or unassigned surplus.

● Bill Splitter: Splits an amount evenly across a number of people down to the
paise/cent, distributing any remainder fairly.

● Member Stories & Demo Forms: Includes an interactive testimonial carousel
plus contact and sign-in modal forms (client-side demo feedback only). Project Structure

● index.html — Page layout, modals/dialogs, forms, and target DOM IDs
● styles.css — Styling, donut chart gradient, bars, and responsive layout
● app.js — State management, calculations, DOM rendering, and event handlers



Getting Started

Because Pennywise Planner uses vanilla HTML, CSS, and JavaScript with
localStorage, no build step or backend server is required:


1. Clone or download the repository:
git clone https://github.com/<your-username>/pennywise-
planner.git
cd pennywise-planner


3. Open index.html directly in a browser, or serve the folder with any static
HTTP server (npx serve . or python3 -m http.server 8000).
Data & Persistence


● Storage Key: pennywise-planner-v1 in window.localStorage.

● Default Seed Data: Initializes on first visit with a sample monthly income of
₹52,000, default category budgets, ₹6,500 debt payments, 3 sample
transactions, and 3 sample reminders relative to the current date.

● Resetting Data: Clear pennywise-planner-v1 from your browser's
localStorage (DevTools -> Application -> Local Storage) to restore the default
sample dataset.
Notes & Current Limitations

● Client-Side Only: Contact and login forms display local confirmation messages
and do not connect to an external backend or authentication provider.

● Date Validation: Expense and reminder date pickers set min to today's local
date when opened via the UI buttons, and current-month filtering matches
YYYY-MM against today's date. ● DOM Dependencies: app.js expects matching element IDs and classes in
index.html (such as #incomeInput, #expenseDialog, #reminderDialog,
#planDialog, #budgetDonut, #toast, and .login-trigger).


License
Add your preferred license here (for example, MIT).
﻿# penny-wise
