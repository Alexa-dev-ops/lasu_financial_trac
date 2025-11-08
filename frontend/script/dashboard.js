// LASU Finance Tracker - Dashboard JavaScript

document.addEventListener("DOMContentLoaded", () => {
    // Authentication elements
    const usernameDisplay = document.getElementById("username-display");
    const logoutBtn = document.getElementById("logout-btn");
    const userFullname = document.getElementById("user-fullname");

    // Navigation elements
    const navButtons = document.querySelectorAll('.nav-btn');
    const pages = document.querySelectorAll('.page');

    // Dark mode toggle
    const darkModeToggle = document.getElementById("darkModeToggle");

    // Transaction categories (LASU-specific)
    const TRANSACTION_CATEGORIES = {
        income: [
            "Allowance",
            "Part-time Job",
            "Freelance",
            "Scholarship",
            "Gift",
            "Business",
            "Other Income"
        ],
        expense: [
            "School Fees",
            "Accommodation",
            "Feeding",
            "Transport",
            "Books & Materials",
            "Data & Airtime",
            "Entertainment",
            "Personal Care",
            "Health",
            "Other Expenses"
        ]
    };

    // Initialize theme
    const initializeTheme = () => {
        const savedTheme = localStorage.getItem("theme") || "light";
        document.documentElement.setAttribute("data-theme", savedTheme);
        if (darkModeToggle) {
            darkModeToggle.checked = savedTheme === "dark";
        }
        updateBodyTheme(savedTheme);
    };

    const toggleTheme = () => {
        const newTheme = darkModeToggle.checked ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
        updateBodyTheme(newTheme);
    };

    const updateBodyTheme = (theme) => {
        document.body.className = theme + '-mode';
    };

    if (darkModeToggle) {
        initializeTheme();
        darkModeToggle.addEventListener("change", toggleTheme);
    }

    // Authentication check
    const token = localStorage.getItem("token");
    const email = localStorage.getItem("email");
    const fullName = localStorage.getItem("fullName");

    if (!token || !email) {
        window.location.href = "login.html";
        return;
    }

    // Display user info
    usernameDisplay.innerHTML = `<ion-icon name="person-circle-outline"></ion-icon> ${email}`;
    if (userFullname && fullName) {
        userFullname.textContent = fullName;
    }

    // Logout functionality
    logoutBtn.addEventListener("click", () => {
        localStorage.removeItem("token");
        localStorage.removeItem("email");
        localStorage.removeItem("fullName");
        localStorage.removeItem("faculty");
        localStorage.removeItem("department");
        localStorage.removeItem("level");
        window.location.href = "login.html";
    });

    // Page navigation
    navButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetPage = button.getAttribute('data-page');
            
            // Update active button
            navButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Show target page
            pages.forEach(page => page.classList.remove('active'));
            document.getElementById(`${targetPage}-page`).classList.add('active');

            // Load page-specific content
            if (targetPage === 'dashboard') {
                loadDashboard();
            } else if (targetPage === 'transactions') {
                loadTransactions();
            } else if (targetPage === 'analytics') {
                loadAnalytics();
            } else if (targetPage === 'add-transaction') {
                initializeTransactionForm();
            }
        });
    });

    // Initialize dashboard on load
    loadDashboard();

    // Dashboard functions
    async function loadDashboard() {
        try {
            const response = await fetch('/api/analytics', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                updateDashboard(data);
            } else {
                if (response.status === 401) {
                    window.location.href = "login.html";
                }
            }
        } catch (error) {
            console.error('Error loading dashboard:', error);
        }
    }

    function updateDashboard(data) {
        // Update stats
        document.getElementById('monthly-income').textContent = `₦${data.monthlyTotals.total_income.toLocaleString()}`;
        document.getElementById('monthly-expenses').textContent = `₦${data.monthlyTotals.total_expenses.toLocaleString()}`;
        const balance = data.monthlyTotals.total_income - data.monthlyTotals.total_expenses;
        document.getElementById('monthly-balance').textContent = `₦${balance.toLocaleString()}`;

        // Update recent transactions
        const recentContainer = document.getElementById('recent-transactions');
        if (data.recentTransactions.length === 0) {
            recentContainer.innerHTML = '<div class="no-data">No transactions yet</div>';
        } else {
            recentContainer.innerHTML = data.recentTransactions.map(transaction => `
                <div class="transaction-item ${transaction.type}">
                    <div class="transaction-info">
                        <strong>${transaction.category}</strong>
                        <div class="transaction-description">${transaction.description || ''}</div>
                        <small>${new Date(transaction.date).toLocaleDateString()}</small>
                    </div>
                    <div class="transaction-amount ${transaction.type}">
                        ${transaction.type === 'income' ? '+' : '-'}₦${parseFloat(transaction.amount).toLocaleString()}
                    </div>
                </div>
            `).join('');
        }
    }

    // Transactions page
    async function loadTransactions() {
        const container = document.getElementById('transactions-list');
        container.innerHTML = '<div class="loading"><ion-icon name="hourglass-outline"></ion-icon><p>Loading transactions...</p></div>';

        try {
            const response = await fetch('/api/transactions', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                displayTransactions(data.transactions);
            }
        } catch (error) {
            container.innerHTML = '<div class="error">Error loading transactions</div>';
        }
    }

    function displayTransactions(transactions) {
        const container = document.getElementById('transactions-list');
        
        if (transactions.length === 0) {
            container.innerHTML = '<div class="no-data">No transactions found</div>';
            return;
        }

        container.innerHTML = transactions.map(transaction => `
            <div class="transaction-item ${transaction.type}">
                <div class="transaction-info">
                    <strong>${transaction.category}</strong>
                    <div class="transaction-description">${transaction.description || ''}</div>
                    <small>${new Date(transaction.date).toLocaleDateString()}</small>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'income' ? '+' : '-'}₦${parseFloat(transaction.amount).toLocaleString()}
                </div>
                <div class="transaction-actions">
                    <button class="btn-icon btn-delete" onclick="deleteTransaction(${transaction.id})">
                        <ion-icon name="trash-outline"></ion-icon>
                    </button>
                </div>
            </div>
        `).join('');
    }

    // Analytics page
    async function loadAnalytics() {
        const container = document.getElementById('analytics-content');
        container.innerHTML = '<div class="loading"><ion-icon name="hourglass-outline"></ion-icon><p>Loading analytics...</p></div>';

        try {
            const response = await fetch('/api/analytics', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                displayAnalytics(data);
            }
        } catch (error) {
            container.innerHTML = '<div class="error">Error loading analytics</div>';
        }
    }

    function displayAnalytics(data) {
        const container = document.getElementById('analytics-content');
        const balance = data.monthlyTotals.total_income - data.monthlyTotals.total_expenses;

        container.innerHTML = `
            <div class="analytics-card">
                <h3>Monthly Summary</h3>
                <div style="margin-top: 1rem;">
                    <div class="category-item">
                        <span>Total Income:</span>
                        <span style="color: var(--success);">₦${data.monthlyTotals.total_income.toLocaleString()}</span>
                    </div>
                    <div class="category-item">
                        <span>Total Expenses:</span>
                        <span style="color: var(--danger);">₦${data.monthlyTotals.total_expenses.toLocaleString()}</span>
                    </div>
                    <div class="category-item">
                        <span>Balance:</span>
                        <span style="color: ${balance >= 0 ? 'var(--success)' : 'var(--danger)'};">₦${balance.toLocaleString()}</span>
                    </div>
                </div>
            </div>

            <div class="analytics-card">
                <h3>Expense Categories</h3>
                <div style="margin-top: 1rem;">
                    ${data.expenseCategories.length === 0 ? 
                        '<p>No expenses this month</p>' : 
                        data.expenseCategories.map(cat => `
                            <div class="category-item">
                                <span>${cat.category}:</span>
                                <span>₦${parseFloat(cat.total).toLocaleString()}</span>
                            </div>
                        `).join('')
                    }
                </div>
            </div>

            <div class="analytics-card">
                <h3>Recent Activity</h3>
                <div style="margin-top: 1rem;">
                    ${data.recentTransactions.length === 0 ? 
                        '<p>No recent transactions</p>' : 
                        data.recentTransactions.map(transaction => `
                            <div class="category-item">
                                <span>${transaction.category}</span>
                                <span style="color: ${transaction.type === 'income' ? 'var(--success)' : 'var(--danger)'};">
                                    ${transaction.type === 'income' ? '+' : '-'}₦${parseFloat(transaction.amount).toLocaleString()}
                                </span>
                            </div>
                        `).join('')
                    }
                </div>
            </div>
        `;
    }

    // Add transaction form
    function initializeTransactionForm() {
        const typeSelect = document.getElementById('transaction-type');
        const categorySelect = document.getElementById('transaction-category');
        const dateInput = document.getElementById('transaction-date');
        
        // Set today's date as default
        dateInput.value = new Date().toISOString().split('T')[0];
        
        // Update categories when type changes
        typeSelect.addEventListener('change', () => {
            updateCategoryOptions(typeSelect.value);
        });
        
        // Initialize form
        updateCategoryOptions('expense');
        
        // Form submission
        document.getElementById('transaction-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = {
                amount: parseFloat(document.getElementById('transaction-amount').value),
                category: document.getElementById('transaction-category').value,
                type: document.getElementById('transaction-type').value,
                description: document.getElementById('transaction-description').value,
                date: document.getElementById('transaction-date').value
            };
            
            try {
                const response = await fetch('/api/transactions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(formData)
                });
                
                if (response.ok) {
                    alert('Transaction added successfully!');
                    document.getElementById('transaction-form').reset();
                    dateInput.value = new Date().toISOString().split('T')[0];
                    updateCategoryOptions('expense');
                } else {
                    const error = await response.json();
                    alert('Error: ' + error.message);
                }
            } catch (error) {
                alert('Network error. Please try again.');
            }
        });
    }

    function updateCategoryOptions(type) {
        const categorySelect = document.getElementById('transaction-category');
        const categories = TRANSACTION_CATEGORIES[type] || [];
        
        categorySelect.innerHTML = '<option value="">Select Category</option>' +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    }

    // Global function for deleting transactions
    window.deleteTransaction = async function(transactionId) {
        if (!confirm('Are you sure you want to delete this transaction?')) {
            return;
        }
        
        try {
            const response = await fetch(`/api/transactions/${transactionId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                alert('Transaction deleted successfully!');
                loadTransactions(); // Reload the list
                loadDashboard(); // Update dashboard
            } else {
                alert('Error deleting transaction');
            }
        } catch (error) {
            alert('Network error. Please try again.');
        }
    };
});