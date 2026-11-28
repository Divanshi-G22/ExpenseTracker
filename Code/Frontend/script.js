const loginForm = document.getElementById('loginForm');

if (loginForm) {
  loginForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const email = document.getElementById('Email').value;
    const password = document.getElementById('password').value;

    if (email === '' || password === '') {
      alert('Please fill in all fields');
      return;
    }

    window.location.href = 'dashboard.html';
  });
}

// ===== Spendsight: app.js =====
// One shared file for every page. Each block below only runs if that
// page's key element exists, so this is safe to include everywhere.
//
// Shared localStorage keys:
//   spendsight_txns     -> array of { merchant, category, amount, date, entryType }
//   spendsight_events   -> array of { name, date, budget, saved }
//   spendsight_notes    -> array of { eventName, title, items: [{text, done}] }
//   spendsight_profile  -> { name, email, budget }

document.addEventListener('DOMContentLoaded', () => {
  seedDefaultsIfEmpty();
  syncSidebarUser();

  if (document.getElementById('valSpent'))       initDashboard();
  if (document.getElementById('addTxnBtn'))      initTransactions();
  if (document.getElementById('addEventBtn'))    initEvents();
  if (document.getElementById('addNoteBtn'))     initNotes();
  if (document.getElementById('saveProfileBtn')) initProfile();
});

// ---------------------------------------------------------------------
// shared helpers
// ---------------------------------------------------------------------

function fmt(n) {
  return '₹' + parseFloat(n || 0).toLocaleString('en-IN');
}

function daysLeft(d) {
  return Math.ceil((new Date(d) - new Date()) / 86400000);
}

function dClass(d) {
  return d <= 10 ? 'urgent' : d <= 20 ? 'soon' : 'ok';
}

const badgeStyle = {
  Food: 'background:#5C2E2E15;color:#5C2E2E', Travel: 'background:#2E3F5C15;color:#2E3F5C',
  Shopping: 'background:#D4B48322;color:#C4A06A', Bills: 'background:#C4A06A22;color:#C4A06A',
  Gifts: 'background:#7A3A3A18;color:#7A3A3A'
};

function getTxns()    { return JSON.parse(localStorage.getItem('spendsight_txns')    || '[]'); }
function saveTxns(v)  { localStorage.setItem('spendsight_txns', JSON.stringify(v)); }
function getEvents()  { return JSON.parse(localStorage.getItem('spendsight_events')  || '[]'); }
function saveEvents(v){ localStorage.setItem('spendsight_events', JSON.stringify(v)); }
function getNotes()   { return JSON.parse(localStorage.getItem('spendsight_notes')   || '[]'); }
function saveNotes(v) { localStorage.setItem('spendsight_notes', JSON.stringify(v)); }
function getEventNames() { return getEvents().map(e => e.name); }

function syncSidebarUser() {
  const profile = JSON.parse(localStorage.getItem('spendsight_profile') || '{}');
  const nameEl = document.querySelector('.s-uname');
  const emailEl = document.querySelector('.s-uemail');
  if (nameEl && profile.name) nameEl.textContent = profile.name;
  if (emailEl && profile.email) emailEl.textContent = profile.email;
}

function seedDefaultsIfEmpty() {
  if (!localStorage.getItem('spendsight_profile')) {
    localStorage.setItem('spendsight_profile', JSON.stringify({
      name: 'Divanshi Sharma', email: 'divanshi@mail.com', budget: 45000
    }));
  }
  if (!localStorage.getItem('spendsight_txns')) {
    localStorage.setItem('spendsight_txns', JSON.stringify([
      { merchant: 'Swiggy',        category: 'Food',     amount: 642,  date: '05 Sep 2026', entryType: 'Manual' },
      { merchant: 'Uber',          category: 'Travel',   amount: 289,  date: '05 Sep 2026', entryType: 'Csv' },
      { merchant: 'Amazon',        category: 'Shopping', amount: 3499, date: '04 Sep 2026', entryType: 'Csv' },
      { merchant: 'Zomato',        category: 'Food',     amount: 830,  date: '03 Sep 2026', entryType: 'Manual' },
      { merchant: 'Airtel Postpaid', category: 'Bills',  amount: 799,  date: '02 Sep 2026', entryType: 'Csv' },
      { merchant: 'BigBasket',     category: 'Food',     amount: 2145, date: '02 Sep 2026', entryType: 'Csv' },
      { merchant: 'IRCTC',         category: 'Travel',   amount: 1560, date: '01 Sep 2026', entryType: 'Manual' },
      { merchant: 'Tanishq',       category: 'Gifts',    amount: 8200, date: '31 Aug 2026', entryType: 'Manual' },
      { merchant: 'Myntra',        category: 'Shopping', amount: 2299, date: '30 Aug 2026', entryType: 'Csv' },
      { merchant: 'Tata Power',    category: 'Bills',    amount: 1420, date: '29 Aug 2026', entryType: 'Csv' }
    ]));
  }
  if (!localStorage.getItem('spendsight_events')) {
    localStorage.setItem('spendsight_events', JSON.stringify([
      { name: 'Diwali Celebration', date: '2026-11-08', budget: 25000, saved: 14200 },
      { name: "Aarav's Birthday",   date: '2026-09-14', budget: 8000,  saved: 6500 },
      { name: "Meera's Wedding",    date: '2026-09-22', budget: 40000, saved: 18900 },
      { name: 'Goa Trip',           date: '2026-12-18', budget: 30000, saved: 7400 },
      { name: 'Anniversary Dinner', date: '2026-09-18', budget: 5000,  saved: 4800 }
    ]));
  }
  if (!localStorage.getItem('spendsight_notes')) {
    localStorage.setItem('spendsight_notes', JSON.stringify([
      { eventName: 'Diwali Celebration', title: 'Diwali Shopping List', items: [
        { text: 'Order diyas & rangoli colours', done: true },
        { text: "Sweets from Haldiram's", done: true },
        { text: 'Gift hampers for neighbours', done: false },
        { text: 'New curtains', done: false }
      ]},
      { eventName: "Meera's Wedding", title: 'Wedding Checklist', items: [
        { text: 'Tailor fitting for lehenga', done: true },
        { text: 'Book cab for baraat', done: false },
        { text: 'Shagun envelopes', done: true },
        { text: 'Mehendi artist advance', done: false },
        { text: 'Hotel booking', done: false }
      ]},
      { eventName: 'Anniversary Dinner', title: 'Anniversary Ideas', items: [
        { text: 'Reserve table at Olive', done: true },
        { text: 'Order flowers', done: false }
      ]},
      { eventName: "Aarav's Birthday", title: 'Birthday Prep', items: [
        { text: 'Book chocolate truffle cake', done: true },
        { text: 'Balloons & decor', done: false },
        { text: 'Return gifts for kids', done: false }
      ]},
      { eventName: 'Goa Trip', title: 'Goa Trip Plan', items: [
        { text: 'Compare flight fares', done: false },
        { text: 'Shortlist beach stays', done: true }
      ]}
    ]));
  }
}

// ---------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------



async function initDashboard() {
    // Display current month and year
  const monthElement = document.getElementById('dashboardMonth');

  if (monthElement) {
    monthElement.textContent =
      new Date().toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric'
      }) + ' overview';
  }
  // Fetch transactions from MongoDB through Express
  let txns = [];

  try {
    const response = await fetch(`${API_URL}/transactions`);

    if (!response.ok) {
      throw new Error("Could not fetch transactions");
    }

    const data = await response.json();
    txns = data.transactions || [];

  } catch (error) {
    console.error("Dashboard transaction error:", error);
    alert("Could not load dashboard transactions. Please check your backend.");
    return;
  }

  // Events and profile are still stored in localStorage
  const events = getEvents();
  const profile = JSON.parse(localStorage.getItem('spendsight_profile') || '{}');
  const budget = parseFloat(profile.budget || 0);

  const setCard = (valId, valText, subId, subText) => {
    const val = document.getElementById(valId);
    const sub = document.getElementById(subId);

    if (!val) return;

    val.textContent = valText;
    val.className = 'sc-value';

    if (sub) {
      sub.textContent = subText;
      sub.className = 'sc-sub';
    }
  };

 
  // Filter transactions for the current month and year
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthlyTxns = txns.filter(t => {
    const transactionDate = new Date(t.date);

    return (
      !isNaN(transactionDate.getTime()) &&
      transactionDate.getMonth() === currentMonth &&
      transactionDate.getFullYear() === currentYear
    );
  });

  // Calculate spending for the current month only
  const totalSpent = monthlyTxns.reduce(
    (sum, t) => sum + parseFloat(t.amount || 0), 0
  );

  setCard(
    'valSpent',
    fmt(totalSpent),
    'subSpent',
    'Total recorded expenses this month'
  );

  // Calculate remaining monthly budget
  if (budget > 0) {
    const remainingBudget = budget - totalSpent;

    setCard(
      'valBudget',
      fmt(remainingBudget),
      'subBudget',
      'of ' + fmt(budget)
    );
  }

  // Upcoming events count
  if (events.length > 0) {
    setCard('valEvents', events.length, 'subEvents', 'next 60 days');
  }

  
  // Fetch spending prediction from ML API through Express
  try {
    const predictionResponse = await fetch(`${API_URL}/predict-spend`, {
      method: 'POST'
    });

    if (!predictionResponse.ok) {
      throw new Error("Could not fetch spending prediction");
    }

    const predictionData = await predictionResponse.json();

    const predictedAmount = parseFloat(
      predictionData.Predicted_Spending
    );

    const predictionCard = document.getElementById('valPredict');

    if (predictionCard && Number.isFinite(predictedAmount)) {

      // Display predicted amount
      predictionCard.textContent = fmt(predictedAmount);
      predictionCard.className = 'sc-value';

      // Update forecast month heading
      const predictionLabel = predictionCard.parentElement.querySelector('.sc-label');

      if (predictionLabel) {
        predictionLabel.textContent = `Predicted — ${predictionData.Forecast_Month}`;
      }

      // Update forecast method
      const predictionHint = predictionCard.nextElementSibling;

      if (predictionHint) {
        predictionHint.textContent =
          `${predictionData.Forecast_Method} (INR)`;
      }
    }

  } catch (error) {
    console.error("Prediction error:", error);
  }
  

  // Spending by category for the current month
  const catColors = {
    Food: '#5C2E2E',
    Travel: '#2E3F5C',
    Shopping: '#D4B483',
    Bills: '#C4A06A',
    Gifts: '#7A3A3A'
  };

  const catTotals = {
    Food: 0,
    Travel: 0,
    Shopping: 0,
    Bills: 0,
    Gifts: 0
  };

  monthlyTxns.forEach(t => {
    if (catTotals[t.category] !== undefined) {
      catTotals[t.category] += parseFloat(t.amount || 0);
    }
  });

  const maxCat = Math.max(...Object.values(catTotals));

  if (maxCat > 0) {
    document.getElementById('chartEmpty').style.display = 'none';
    document.getElementById('barsContainer').style.display = 'flex';

    Object.entries(catTotals).forEach(([cat, val]) => {
      const key = cat.toLowerCase();
      const bar = document.getElementById('bar-' + key);
      const amt = document.getElementById('amt-' + key);

      if (bar && val > 0) {
        bar.style.height = Math.max((val / maxCat) * 100, 4) + '%';
        bar.style.background = catColors[cat];
      } else if (bar) {
        bar.style.height = '0%';
      }

      if (amt) {
        amt.textContent = fmt(val);
      }
    });
  } else {
    document.getElementById('barsContainer').style.display = 'none';
    document.getElementById('chartEmpty').style.display = 'flex';
  }


  // Recent transactions
  const list = document.getElementById('txnList');

  if (list) {
    list.innerHTML = '';

    if (txns.length > 0) {
      document.getElementById('txnEmpty').style.display = 'none';

      txns.slice(0, 6).forEach(t => {
        list.innerHTML += `
          <div class="txn-row">
            <span class="txn-merchant">${t.merchant || '—'}</span>
            <span class="badge" style="${badgeStyle[t.category] || ''}">
              ${t.category || ''}
            </span>
            <span class="txn-date">${t.date || ''}</span>
            <span class="txn-amt">${fmt(t.amount)}</span>
          </div>
        `;
      });
    } else {
      document.getElementById('txnEmpty').style.display = 'flex';
    }
  }

  // Upcoming events
  if (events.length > 0) {
    const upcoming = events
      .filter(e => daysLeft(e.date) >= 0)
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    if (upcoming.length > 0) {
      document.getElementById('evtEmpty').style.display = 'none';

      const list = document.getElementById('evtList');
      list.innerHTML = '';

      upcoming.slice(0, 5).forEach(e => {
        const d = daysLeft(e.date);

        list.innerHTML += `
          <div class="ev-row">
            <div>
              <div class="ev-name">${e.name}</div>
              <div class="ev-date">
                ${new Date(e.date).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </div>
            </div>
            <span class="days-badge ${dClass(d)}">${d} days</span>
          </div>
        `;
      });
    }
  }
}



// ---------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------


// ---------------------------------------------------------------------
// Transactions - Connected to MongoDB through Express Backend
// ---------------------------------------------------------------------

const API_URL = "https://expensetracker-backend-42of.onrender.com";
// Initialize Transactions page
function initTransactions() {
  renderTransactions();

  document.getElementById('addTxnBtn')
    .addEventListener('click', addTransactionFlow);

  document.getElementById('uploadCsvBtn')
    .addEventListener('click', uploadCsvFlow);
}




// Fetch and display transactions from MongoDB
async function renderTransactions() {
  const body = document.getElementById('txnTableBody');
  const empty = document.getElementById('txnEmptyState');
  const count = document.getElementById('txnCount');

  try {
    const response = await fetch(`${API_URL}/transactions`);

    if (!response.ok) {
      throw new Error("Could not fetch transactions");
    }

    const data = await response.json();
    const txns = data.transactions || [];

    count.textContent = `${txns.length} record${txns.length === 1 ? '' : 's'} this period`;

    body.innerHTML = '';

    if (txns.length === 0) {
      empty.style.display = 'flex';
      return;
    }

    empty.style.display = 'none';

    txns.forEach(t => {
      const row = document.createElement('tr');

      
row.innerHTML = `
  <td class="td-merchant">${t.merchant || '—'}</td>
  <td>
    <span class="badge" style="${badgeStyle[t.category] || ''}">
      ${t.category || ''}
    </span>
  </td>
  <td class="td-amt">${fmt(t.amount)}</td>
  <td class="td-date">${t.date || ''}</td>
  <td class="td-entry">${t.entryType || 'Manual'}</td>
  <td>
    <button
      class="edit-txn-btn"
      data-id="${t._id}">
      Edit
    </button>

    <button
      class="delete-txn-btn"
      data-id="${t._id}">
      Delete
    </button>
  </td>
`;

body.appendChild(row);


      body.appendChild(row);
    });

    // Add edit functionality
    body.querySelectorAll('.edit-txn-btn').forEach(button => {
      button.addEventListener('click', async () => {
        const transactionId = button.dataset.id;
        const transaction = txns.find(t => t._id === transactionId);

        if (!transaction) return;

        const merchant = prompt("Merchant name:", transaction.merchant);
        if (!merchant || !merchant.trim()) return;

        const category = prompt(
          "Category (Food, Travel, Shopping, Bills, Gifts):",
          transaction.category
        );
        if (!category || !category.trim()) return;

        const amount = parseFloat(
          prompt("Amount (₹):", transaction.amount)
        );

        if (!Number.isFinite(amount) || amount <= 0) {
          alert("Please enter a valid amount.");
          return;
        }

        const date = prompt("Date (YYYY-MM-DD):", transaction.date);
        if (!date || !date.trim()) return;

        try {
          const editResponse = await fetch(
            `${API_URL}/transactions/${transactionId}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                merchant: merchant.trim(),
                category: category.trim(),
                amount: amount,
                date: date.trim()
              })
            }
          );

          const result = await editResponse.json();

          if (!editResponse.ok) {
            throw new Error(result.error || "Could not update transaction");
          }

          alert("Transaction updated successfully!");
          await renderTransactions();

        } catch (error) {
          console.error("Edit transaction error:", error);
          alert("Could not update transaction. Please check your backend.");
        }
      });
    });

    // Add delete functionality
    body.querySelectorAll('.delete-txn-btn').forEach(button => {
      button.addEventListener('click', async () => {
        const transactionId = button.dataset.id;

        if (!transactionId) {
          alert("Transaction ID is missing.");
          return;
        }

        const confirmDelete = confirm(
          "Are you sure you want to delete this transaction?"
        );

        if (!confirmDelete) return;

        try {
          const deleteResponse = await fetch(
            `${API_URL}/transactions/${transactionId}`,
            {
              method: "DELETE"
            }
          );

          const result = await deleteResponse.json();

          if (!deleteResponse.ok) {
            throw new Error(result.error || "Could not delete transaction");
          }

          alert("Transaction deleted successfully!");
          await renderTransactions();

        } catch (error) {
          console.error("Delete transaction error:", error);
          alert("Could not delete transaction. Please check your backend.");
        }
      });
    });

  } catch (error) {
    console.error("Error loading transactions:", error);
    alert("Could not load transactions. Please check whether the backend is running.");
  }
}





async function addTransactionFlow() {
  const merchant = prompt('Merchant name:');
  if (!merchant || !merchant.trim()) return;

  const category = prompt(
    'Category (Food, Travel, Shopping, Bills, Gifts):',
    'Food'
  );

  if (!category || !category.trim()) return;

  const amount = parseFloat(prompt('Amount (₹):', '0'));

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a valid amount.");
    return;
  }

  // Step 1: Check the expense using the ML anomaly detection API
  try {
    const anomalyResponse = await fetch(`${API_URL}/detect-anomaly`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: amount,
        category: category.trim()
      })
    });

    if (!anomalyResponse.ok) {
      throw new Error("Anomaly detection request failed");
    }

    const anomalyData = await anomalyResponse.json();

    console.log("ML Anomaly Response:", anomalyData);
    // Step 2: Warn the user if the expense looks unusual
    if (anomalyData.Result === "Potential Anomaly") {
      const shouldSave = confirm(
        `⚠️ Unusual Expense Detected!\n\n` +
        `Merchant: ${merchant}\n` +
        `Category: ${category}\n` +
        `Amount: ₹${amount}\n` +
        `Z-Score: ${anomalyData.Z_Score}\n\n` +
        `This expense is unusually high compared to typical ` +
        `${category} expenses.\n\n` +
        `Do you still want to save this transaction?`
      );

      if (!shouldSave) return;
    }

  } catch (error) {
    console.error("Anomaly detection error:", error);
    alert("Warning: ML anomaly detection is unavailable. The transaction can still be saved.");
  }
   
  // Step 3: Prepare the transaction
  const date = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const transaction = {
    merchant: merchant.trim(),
    category: category.trim(),
    amount,
    date,
    entryType: 'Manual'
  };

  // Step 4: Save the transaction in MongoDB
  try {
    const response = await fetch(`${API_URL}/transactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(transaction)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not add transaction");
    }

    alert("Transaction added successfully!");
    renderTransactions();

  } catch (error) {
    console.error("Error adding transaction:", error);
    alert("Could not add transaction. Please check your backend.");
  }
}



// Upload CSV transactions to MongoDB
function uploadCsvFlow() {
  const input = document.createElement('input');

  input.type = 'file';
  input.accept = '.csv';

  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = async e => {
      try {
        // Read CSV content and remove extra spaces/BOM
        const csvText = e.target.result.replace(/^\uFEFF/, '').trim();

        if (!csvText) {
          alert("The CSV file is empty.");
          return;
        }

        // Convert one CSV row into individual columns
        function parseCSVRow(row) {
          const values = [];
          let current = '';
          let insideQuotes = false;

          for (let i = 0; i < row.length; i++) {
            const char = row[i];

            if (char === '"') {
              if (insideQuotes && row[i + 1] === '"') {
                current += '"';
                i++;
              } else {
                insideQuotes = !insideQuotes;
              }
            } else if (char === ',' && !insideQuotes) {
              values.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }

          values.push(current.trim());
          return values;
        }

        // Separate CSV rows
        const rows = csvText
          .split(/\r?\n/)
          .filter(row => row.trim() !== '');

        if (rows.length < 2) {
          alert("The CSV file must contain a header and at least one transaction.");
          return;
        }

        // Read column headings
        const headers = parseCSVRow(rows[0]).map(header =>
          header.trim().toLowerCase()
        );

        const merchantIndex = headers.indexOf('merchant');
        const categoryIndex = headers.indexOf('category');
        const amountIndex = headers.indexOf('amount');
        const dateIndex = headers.indexOf('date');

        // Check required columns
        if (
          merchantIndex === -1 ||
          categoryIndex === -1 ||
          amountIndex === -1
        ) {
          alert("CSV must contain Merchant, Category and Amount columns. Date is optional.");
          return;
        }

        let uploadedCount = 0;
        let skippedCount = 0;
        let failedCount = 0;

        // Avoid importing identical rows twice within this file
        const seenTransactions = new Set();

        // Process each transaction
        for (let i = 1; i < rows.length; i++) {
          const values = parseCSVRow(rows[i]);

          const merchant = values[merchantIndex];
          const category = values[categoryIndex];
          const amountText = values[amountIndex];
          const date = dateIndex !== -1
            ? values[dateIndex]
            : '';

          const amount = Number(amountText);

          // Validate transaction details
          if (
            !merchant ||
            !category ||
            !Number.isFinite(amount) ||
            amount <= 0
          ) {
            skippedCount++;
            continue;
          }

          const transactionDate = date ||
            new Date().toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            });

          const transactionKey = [
            merchant.toLowerCase(),
            category.toLowerCase(),
            amount,
            transactionDate
          ].join('|');

          if (seenTransactions.has(transactionKey)) {
            skippedCount++;
            continue;
          }

          seenTransactions.add(transactionKey);

          const transaction = {
            merchant: merchant.trim(),
            category: category.trim(),
            amount: amount,
            date: transactionDate.trim(),
            entryType: 'Csv'
          };

          // Save transaction in MongoDB through Express
          try {
            const response = await fetch(`${API_URL}/transactions`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify(transaction)
            });

            if (response.ok) {
              uploadedCount++;
            } else {
              failedCount++;
            }

          } catch (error) {
            console.error("Transaction upload error:", error);
            failedCount++;
          }
        }

        // Display upload summary
        alert(
          `CSV Upload Completed!\n\n` +
          `Successfully uploaded: ${uploadedCount}\n` +
          `Skipped: ${skippedCount}\n` +
          `Failed: ${failedCount}`
        );

        // Refresh transaction table
        await renderTransactions();

      } catch (error) {
        console.error("CSV upload error:", error);
        alert("Could not process the CSV file. Please check its format.");
      }
    };

    reader.onerror = () => {
      alert("Could not read the selected CSV file.");
    };

    reader.readAsText(file);
  });

  input.click();
}


// ---------------------------------------------------------------------
// Events - Connected to MongoDB
// ---------------------------------------------------------------------

// Initialize Events page
async function initEvents() {
    document.getElementById('addEventBtn')
        .addEventListener('click', addEventFlow);

    await migrateLocalEvents();
    await renderEvents();
}


// Fetch events from MongoDB
async function fetchEvents() {
    const response = await fetch(`${API_URL}/events`);

    if (!response.ok) {
        throw new Error("Could not fetch events");
    }

    const data = await response.json();
    return data.events || [];
}


// Migrate existing localStorage events into MongoDB
async function migrateLocalEvents() {
    try {
        const existingEvents = await fetchEvents();

        if (existingEvents.length === 0) {
            const localEvents = getEvents();

            for (const event of localEvents) {
                const response = await fetch(`${API_URL}/events`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(event)
                });

                if (!response.ok) {
                    throw new Error("Could not migrate existing events");
                }
            }
        }

    } catch (error) {
        console.error("Event migration error:", error);
        alert("Could not connect to Events database. Please check your backend.");
    }
}


// Display events from MongoDB
async function renderEvents() {
    const grid = document.getElementById('eventsGrid');
    const empty = document.getElementById('eventsEmptyState');

    try {
        const events = await fetchEvents();

        grid.innerHTML = '';

        if (events.length === 0) {
            empty.style.display = 'flex';
            return;
        }

        empty.style.display = 'none';

        events.forEach(event => {
            const d = daysLeft(event.date);

            const pct = event.budget > 0
                ? Math.min(
                    Math.round((event.saved / event.budget) * 100),
                    100
                )
                : 0;

            const card = document.createElement('div');
            card.className = 'glass event-card';

            const name = document.createElement('div');
            name.className = 'ev-card-name';
            name.textContent = event.name;

            const date = document.createElement('div');
            date.className = 'ev-card-date';
            date.textContent = new Date(event.date + 'T00:00:00')
                .toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                });

            const badge = document.createElement('span');
            badge.className = `days-badge ${dClass(d)}`;
            badge.style.display = 'inline-block';
            badge.style.marginBottom = '12px';
            badge.textContent = d >= 0
                ? `${d} days left`
                : 'past';

            const budget = document.createElement('div');
            budget.className = 'ev-card-budget';
            budget.textContent = `Budget ${fmt(event.budget)}`;

            const track = document.createElement('div');
            track.className = 'progress-track';

            const fill = document.createElement('div');
            fill.className = 'progress-fill';
            fill.style.width = `${pct}%`;

            track.appendChild(fill);

            const saved = document.createElement('div');
            saved.className = 'ev-card-saved';
            saved.textContent =
                `${fmt(event.saved)} saved · ${pct}%`;

            // Edit button
            const editBtn = document.createElement('button');
            editBtn.textContent = 'Edit';
            editBtn.className = 'btn btn-primary';

            editBtn.addEventListener('click', () => {
                editEventFlow(event);
            });

            // Delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Delete';
            deleteBtn.className = 'btn';
            deleteBtn.style.marginLeft = '8px';

            deleteBtn.addEventListener('click', () => {
                deleteEventFlow(event._id);
            });

            card.append(
                name,
                date,
                badge,
                budget,
                track,
                saved,
                editBtn,
                deleteBtn
            );

            grid.appendChild(card);
        });

    } catch (error) {
        console.error("Error displaying events:", error);
        alert("Could not load events. Please check your backend.");
    }
}


// Add a new event
async function addEventFlow() {
    const name = prompt('Event name:');
    if (!name || !name.trim()) return;

    const date = prompt('Event date (YYYY-MM-DD):');
    if (!date) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        isNaN(new Date(date + 'T00:00:00').getTime())) {
        alert("Please enter a valid date in YYYY-MM-DD format.");
        return;
    }

    const budget = Number(prompt('Budget (₹):', '0'));
    const saved = Number(prompt('Already saved (₹):', '0'));

    if (
        !Number.isFinite(budget) ||
        !Number.isFinite(saved) ||
        budget < 0 ||
        saved < 0
    ) {
        alert("Please enter valid amounts.");
        return;
    }

    const event = {
        name: name.trim(),
        date,
        budget,
        saved
    };

    try {
        const response = await fetch(`${API_URL}/events`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(event)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not add event");
        }

        alert("Event added successfully!");
        await renderEvents();

    } catch (error) {
        console.error("Add event error:", error);
        alert("Could not add event. Please check your backend.");
    }
}


// Edit an existing event
async function editEventFlow(event) {
    const name = prompt('Event name:', event.name);
    if (!name || !name.trim()) return;

    const date = prompt('Event date (YYYY-MM-DD):', event.date);
    if (!date) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        isNaN(new Date(date + 'T00:00:00').getTime())) {
        alert("Please enter a valid date.");
        return;
    }

    const budget = Number(prompt('Budget (₹):', event.budget));
    const saved = Number(prompt('Already saved (₹):', event.saved));

    if (
        !Number.isFinite(budget) ||
        !Number.isFinite(saved) ||
        budget < 0 ||
        saved < 0
    ) {
        alert("Please enter valid amounts.");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/events/${event._id}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name.trim(),
                    date,
                    budget,
                    saved
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not update event");
        }

        alert("Event updated successfully!");
        await renderEvents();

    } catch (error) {
        console.error("Edit event error:", error);
        alert("Could not update event.");
    }
}


// Delete an event
async function deleteEventFlow(id) {
    if (!confirm("Are you sure you want to delete this event?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/events/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not delete event");
        }

        alert("Event deleted successfully!");
        await renderEvents();

    } catch (error) {
        console.error("Delete event error:", error);
        alert("Could not delete event.");
    }
}


// ---------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------


// ---------------------------------------------------------------------
// Notes - MongoDB Integration
// ---------------------------------------------------------------------

async function initNotes() {
  const addButton = document.getElementById('addNoteBtn');

  if (addButton) {
    addButton.addEventListener('click', addNoteFlow);
  }

  // Migrate existing localStorage notes to MongoDB if needed
  await migrateLocalNotes();

  // Display notes from MongoDB
  await renderNotes();
}


// Fetch all notes from MongoDB
async function fetchNotes() {
  const response = await fetch(`${API_URL}/notes`);

  if (!response.ok) {
    throw new Error('Could not fetch notes');
  }

  const data = await response.json();
  return data.notes || [];
}


// Migrate old localStorage notes to MongoDB
async function migrateLocalNotes() {
  try {
    const existingNotes = await fetchNotes();

    // Do not migrate again if MongoDB already has notes
    if (existingNotes.length > 0) return;

    const oldNotes = getNotes();

    if (!oldNotes || oldNotes.length === 0) return;

    for (const note of oldNotes) {
      await fetch(`${API_URL}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          eventName: note.eventName,
          title: note.title,
          items: note.items
        })
      });
    }

    console.log('Old notes migrated to MongoDB!');
  } catch (error) {
    console.error('Notes migration error:', error);
  }
}


// Display notes
async function renderNotes() {
  const grid = document.getElementById('notesGrid');
  const empty = document.getElementById('notesEmptyState');

  if (!grid || !empty) return;

  try {
    const notes = await fetchNotes();

    grid.innerHTML = '';

    if (notes.length === 0) {
      empty.style.display = 'flex';
      return;
    }

    empty.style.display = 'none';

    notes.forEach(note => {
      const card = document.createElement('div');
      card.className = 'glass note-card';

      // Event name
      const tag = document.createElement('span');
      tag.className = 'note-tag';
      tag.textContent = note.eventName;

      // Note title
      const title = document.createElement('div');
      title.className = 'note-title';
      title.textContent = note.title;

      card.appendChild(tag);
      card.appendChild(title);

      // Checklist items
      (note.items || []).forEach((item, index) => {
        const label = document.createElement('label');
        label.className = `note-item ${item.done ? 'done' : ''}`;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = item.done;

        const span = document.createElement('span');
        span.textContent = item.text;

        checkbox.addEventListener('change', async () => {
          const updatedItems = note.items.map((oldItem, i) => ({
            ...oldItem,
            done: i === index ? checkbox.checked : oldItem.done
          }));

          try {
            await fetch(`${API_URL}/notes/${note._id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                eventName: note.eventName,
                title: note.title,
                items: updatedItems
              })
            });

            await renderNotes();
          } catch (error) {
            alert('Could not update checklist item.');
            console.error(error);
          }
        });

        label.appendChild(checkbox);
        label.appendChild(span);
        card.appendChild(label);
      });


      // Add new checklist item
      const addItemButton = document.createElement('button');
      addItemButton.textContent = '+ Add Item';
      addItemButton.style.marginRight = '10px';

      addItemButton.addEventListener('click', async () => {
        const newItem = prompt('Enter new checklist item:');

        if (!newItem || !newItem.trim()) return;

        const updatedItems = [
          ...(note.items || []),
          {
            text: newItem.trim(),
            done: false
          }
        ];

        try {
          const response = await fetch(`${API_URL}/notes/${note._id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              eventName: note.eventName,
              title: note.title,
              items: updatedItems
            })
          });

          if (!response.ok) {
            throw new Error('Could not add item');
          }

          await renderNotes();

        } catch (error) {
          alert('Could not add checklist item.');
          console.error(error);
        }
      });

      card.appendChild(addItemButton);


      // Edit button
      const editButton = document.createElement('button');
      editButton.textContent = 'Edit';
      editButton.style.marginRight = '10px';

      editButton.addEventListener('click', async () => {
        const newTitle = prompt('Enter new note title:', note.title);
        if (newTitle === null || !newTitle.trim()) return;

        const newEvent = prompt('Enter event name:', note.eventName);
        if (newEvent === null || !newEvent.trim()) return;

        try {
          const response = await fetch(`${API_URL}/notes/${note._id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              eventName: newEvent.trim(),
              title: newTitle.trim(),
              items: note.items
            })
          });

          if (!response.ok) throw new Error('Update failed');

          await renderNotes();
        } catch (error) {
          alert('Could not edit note.');
          console.error(error);
        }
      });

      // Delete button
      const deleteButton = document.createElement('button');
      deleteButton.textContent = 'Delete';

      deleteButton.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to delete this note?')) return;

        try {
          const response = await fetch(`${API_URL}/notes/${note._id}`, {
            method: 'DELETE'
          });

          if (!response.ok) throw new Error('Delete failed');

          await renderNotes();
        } catch (error) {
          alert('Could not delete note.');
          console.error(error);
        }
      });

      card.appendChild(editButton);
      card.appendChild(deleteButton);

      grid.appendChild(card);
    });

  } catch (error) {
    console.error('Notes loading error:', error);
    empty.style.display = 'flex';
    empty.textContent = 'Could not load notes. Please check your backend.';
  }
}


// Add a new note
async function addNoteFlow() {
  try {
    const eventsResponse = await fetch(`${API_URL}/events`);

    if (!eventsResponse.ok) {
   throw new Error('Could not fetch events');
   }

   const eventsData = await eventsResponse.json();

   const eventNames = (eventsData.events || [])
   .map(event => event.name || event.eventName || event.title)
   .filter(Boolean);

    const eventName = prompt(
      `Link to which event?\n(${eventNames.join(', ') || 'no events yet'})`
    );

    if (!eventName || !eventName.trim()) return;

    const title = prompt('Note title:', 'Checklist');
    if (!title || !title.trim()) return;

    const itemsRaw = prompt('Checklist items, comma-separated:');
    if (!itemsRaw || !itemsRaw.trim()) return;

    const items = itemsRaw
      .split(',')
      .map(item => item.trim())
      .filter(Boolean)
      .map(text => ({
        text,
        done: false
      }));

    const response = await fetch(`${API_URL}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        eventName: eventName.trim(),
        title: title.trim(),
        items
      })
    });

    if (!response.ok) {
      throw new Error('Could not add note');
    }

    await renderNotes();

  } catch (error) {
    alert('Could not save note. Please check your backend.');
    console.error('Add note error:', error);
  }
}


// Profile
 

async function initProfile() {
  await loadProfileIntoForm();

  document.getElementById('saveProfileBtn')
    .addEventListener('click', saveProfile);
}


// Load profile from MongoDB
async function loadProfileIntoForm() {
  try {
    const response = await fetch(`${API_URL}/profile`);

    if (!response.ok) {
      throw new Error("Could not load profile");
    }

    const data = await response.json();
    let profile = data.profile;

    // If MongoDB has no profile, check old localStorage data
    if (!profile) {
      profile = JSON.parse(
        localStorage.getItem('spendsight_profile') || '{}'
      );

      // Migrate old profile to MongoDB
      if (profile.name && profile.email) {
        const saveResponse = await fetch(`${API_URL}/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(profile)
        });

        if (!saveResponse.ok) {
          throw new Error("Could not migrate old profile");
        }
      }
    }

    document.getElementById('fName').value = profile.name || '';
    document.getElementById('fEmail').value = profile.email || '';
    document.getElementById('fBudget').value = profile.budget ?? '';

    localStorage.setItem(
      'spendsight_profile',
      JSON.stringify(profile)
    );

    syncSidebarUser();

  } catch (error) {
    console.error("Profile loading error:", error);

    // Fallback to previously saved localStorage profile
    const profile = JSON.parse(
      localStorage.getItem('spendsight_profile') || '{}'
    );

    document.getElementById('fName').value = profile.name || '';
    document.getElementById('fEmail').value = profile.email || '';
    document.getElementById('fBudget').value = profile.budget ?? '';
  }
}


// Save profile to MongoDB
async function saveProfile() {
  const profile = {
    name: document.getElementById('fName').value.trim(),
    email: document.getElementById('fEmail').value.trim(),
    budget: Number(document.getElementById('fBudget').value)
  };

  if (
    !profile.name ||
    !profile.email ||
    !Number.isFinite(profile.budget) ||
    profile.budget < 0
  ) {
    alert("Please enter valid name, email and budget.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(profile)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not save profile");
    }

    // Keep localStorage updated for existing dashboard code
    localStorage.setItem(
      'spendsight_profile',
      JSON.stringify(profile)
    );

    syncSidebarUser();

    const msg = document.getElementById('saveMsg');
    msg.classList.add('show');
    setTimeout(() => msg.classList.remove('show'), 2000);

  } catch (error) {
    console.error("Profile saving error:", error);
    alert("Could not save profile. Please check the backend.");
  }
}

