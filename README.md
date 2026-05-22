# 📱 Smart Phonebook — Premium CRM & Contact Manager

A modern, responsive, and feature-rich CRM Contact Manager built with the MERN stack (MongoDB, Express, React, Node.js). Featuring an elegant dark/light theme, real-time sync, interaction tracking, birthday alerts, and quick-sharing tools.

Deployed Live Backend: [https://smart-phonebook.onrender.com](https://smart-phonebook.onrender.com)

---

## ✨ Features

### 1. 💼 Advanced Contact Management
* **Interactive Timeline Notes:** Keep a detailed history of your interactions with each contact. Add notes and delete them on-the-fly.
* **Tagging & Favorites:** Label contacts with custom tags and toggle favorite status instantly.
* **Zodiac Sign Calculator:** Automatically calculates the contact's astrological sign (with representative emojis) based on their birthday.

### 2. 🎂 Birthday Reminders
* **Upcoming Birthdays Banner:** Automatically scans and notifies you of any birthdays occurring within the next 7 days.
* **Smart Age Calculation:** Shows the contact's age alongside their birthday information.

### 3. 📤 Quick Sharing Tools
* **WhatsApp Share:** Generate a pre-filled message with the contact's complete details to share instantly.
* **vCard QR Code Generator:** Generate a dynamic QR code containing a standard vCard 3.0 configuration. Scan with any mobile device to import the contact directly to your phone.

### 4. 🛠️ Utilities & UI
* **Emerald Design System:** Premium HSL-based emerald color palette with glassmorphism effects.
* **Automated Data Backup:** Export all your contacts to a structured JSON file, or restore/import a previous backup file.
* **Theme Customization:** Seamless light and dark mode styling.

---

## 🚀 Tech Stack

* **Frontend:** React 19, Vite, Tailwind CSS v4, React Icons
* **Backend:** Node.js, Express 5, Mongoose 9, MongoDB Atlas
* **Authentication:** JWT, bcryptjs, Cookie Parser
* **APIs Used:** QR Code API (`api.qrserver.com`)

---

## 📂 Project Structure

```
Smart_Phonebook/
├── README.md                    # Root Documentation
├── .gitignore                   # Project-wide gitignore
└── Smart_Phonebook/
    ├── Backend_Phone/           # Node.js + Express API
    │   ├── index.js             # Main server logic and Mongoose schemas
    │   ├── config/
    │   │   ├── db.js            # MongoDB Atlas connection setup
    │   │   └── token.js         # JWT helper utilities
    │   └── package.json
    └── Frontend_Phone/          # React + Vite Client
        ├── src/
        │   ├── App.jsx          # UI Layout & Application state
        │   ├── index.css        # CSS Tokens & Global Tailwind directives
        │   └── assets/          # Application images and media assets
        └── package.json
```

---

## 🛠️ Setup & Local Installation

### Prerequisites
* [Node.js](https://nodejs.org/) installed
* [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account and connection URI

### 1. Clone the repository
```bash
git clone https://github.com/samyy009/Smart_Phonebook.git
cd Smart_Phonebook
```

### 2. Configure Backend
Navigate to the `Backend_Phone` directory, create a `.env` file, and install dependencies:
```bash
cd Smart_Phonebook/Backend_Phone
npm install
```

Create a `.env` file in `Smart_Phonebook/Backend_Phone/`:
```env
MONGO_URI=your_mongodb_connection_uri
JWT_SECRET=your_jwt_secret_key
FRONTEND_URL=http://localhost:5173
PORT=5000
```

Start the backend:
```bash
npm run dev
```

### 3. Configure Frontend
Navigate to the `Frontend_Phone` directory, create a `.env` file, and install dependencies:
```bash
cd ../Frontend_Phone
npm install
```

Create a `.env` file in `Smart_Phonebook/Frontend_Phone/`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🏁 Production & Deployment

### Backend (Render)
* Host the backend using the Node start command: `node index.js`.
* Ensure you configure `MONGO_URI`, `JWT_SECRET`, and `FRONTEND_URL` in Render's environment variables.

### Frontend (Vercel)
* Deploy the `Frontend_Phone` directory to Vercel.
* The frontend is configured to automatically fallback to `https://smart-phonebook.onrender.com/api` if no `VITE_API_URL` environment variable is specified, making production deployments seamless.