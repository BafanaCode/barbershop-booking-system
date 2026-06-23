# 💈 Barbershop Booking System

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-12-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![React Router](https://img.shields.io/badge/React_Router-7-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-Maps-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Status](https://img.shields.io/badge/Status-Academic_Project-lightgrey?style=for-the-badge)

A web application that allows customers to browse barbershop services and book appointments online. Built with React and powered by Firebase for real-time data storage and authentication, the app also integrates an interactive map and PDF receipt generation.

---

## 📋 Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [What I Learned](#what-i-learned)
- [Future Improvements](#future-improvements)

---

## About the Project

This project simulates a booking platform for a barbershop business. Customers can view services, select a time slot, and submit a booking — with all data stored via Firebase Firestore. The app uses React Router for client-side navigation, Leaflet to display the barbershop's location on a map, and jsPDF to generate a downloadable booking receipt.

> 🎯 Built as a portfolio project to practise React, Firebase integration, and building a multi-feature web application end-to-end.

---

## ✨ Features

- 📅 Appointment booking — select a service, date, and time slot
- 🔥 Firebase Firestore — real-time data storage for bookings
- 🔐 Firebase Authentication — user sign-up and login
- 🗺️ Interactive map — Leaflet-powered location display
- 📄 PDF receipts — downloadable booking confirmation via jsPDF
- 🔀 Client-side routing — multi-page navigation with React Router DOM
- 📱 Responsive design — mobile-friendly CSS layout

---

## 🛠️ Tech Stack

| Category       | Technology                        |
|----------------|-----------------------------------|
| Frontend       | React 19, JavaScript (ES6+), CSS3 |
| Routing        | React Router DOM v7               |
| Backend/DB     | Firebase (Firestore, Auth)        |
| Maps           | Leaflet, React-Leaflet            |
| PDF Generation | jsPDF                             |
| Testing        | React Testing Library, Jest       |
| Tooling        | Create React App, npm             |

---

## 📁 Project Structure

```
barbershop-booking-system/
├── public/
│   └── index.html
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Route-level page components
│   ├── firebase/        # Firebase config and initialisation
│   ├── App.js           # Root component with routing
│   └── index.js         # App entry point
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)
- npm

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/BafanaCode/barbershop-booking-system.git
   cd barbershop-booking-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Add Firebase credentials**

   Create a `.env` file in the project root:
   ```env
   REACT_APP_FIREBASE_API_KEY=your_api_key
   REACT_APP_FIREBASE_AUTH_DOMAIN=your_auth_domain
   REACT_APP_FIREBASE_PROJECT_ID=your_project_id
   REACT_APP_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   REACT_APP_FIREBASE_APP_ID=your_app_id
   ```
   > ⚠️ Never commit your `.env` file — it is already in `.gitignore`.

4. **Start the development server**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📚 What I Learned

- Building and composing reusable React components
- Reading and writing real-time data with Firebase Firestore
- Implementing user authentication with Firebase Auth
- Setting up multi-page navigation with React Router DOM
- Integrating third-party libraries — interactive maps (Leaflet) and PDF generation (jsPDF)
- Managing form state, user session state, and async data fetching in React

---

## 🔮 Future Improvements

- [ ] Add an admin dashboard for barbers to manage and confirm bookings
- [ ] Send email confirmation notifications after a booking is made
- [ ] Add a calendar view showing available time slots
- [ ] Integrate payment processing (e.g. PayFast for South African users)
- [ ] Deploy to Firebase Hosting

---

## 👨‍💻 Author

**Luyanda Nhlapho**
📍 Kimberley, South Africa
🎓 Advanced Diploma in ICT – Sol Plaatje University

[![GitHub](https://img.shields.io/badge/GitHub-BafanaCode-181717?style=flat-square&logo=github)](https://github.com/BafanaCode)
