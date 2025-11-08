# lasu-finance-tracker/README.md

# Lasu Finance Tracker

Lasu Finance Tracker is a web application designed to help users manage their financial transactions and gain insights into their spending habits. This project consists of a backend server and a frontend user interface.

## Project Structure

```
lasu-finance-tracker
├── backend
│   ├── models
│   ├── routes
│   └── server.js
├── frontend
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── styles
│   └── script
├── package.json
├── .env.example
└── README.md
```

## Backend

The backend is built using Node.js and Express. It handles user authentication, transaction management, and analytics.

### Endpoints

- **Authentication**
  - `POST /auth/login`: User login
  - `POST /auth/signup`: User registration

- **Transactions**
  - `GET /transactions`: Retrieve all transactions
  - `POST /transactions`: Create a new transaction
  - `DELETE /transactions/:id`: Delete a transaction

- **Analytics**
  - `GET /analytics`: Retrieve analytics data based on transactions

## Frontend

The frontend is a simple HTML/CSS/JavaScript application that allows users to interact with the backend services.

### Pages

- **Home**: `index.html`
- **Login**: `login.html`
- **Signup**: `signup.html`

## Installation

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/lasu-finance-tracker.git
   ```

2. Navigate to the project directory:
   ```
   cd lasu-finance-tracker
   ```

3. Install dependencies:
   ```
   npm install
   ```

4. Set up environment variables by copying `.env.example` to `.env` and updating the values.

5. Start the server:
   ```
   npm start
   ```

## Usage

Open `frontend/index.html` in your browser to access the application.

## Contributing

Feel free to submit issues or pull requests for improvements and bug fixes.