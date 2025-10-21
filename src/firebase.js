// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import {
  mockServices,
  mockBarbers,
  mockTimeSlots,
  mockUserData,
  mockBookings,
  mockReviews,
} from "./utils/mockData";

const firebaseConfig = {
  apiKey: "AIzaSyDbZIJbPhk5hv4s0Ld9s13tONNoI3J0I3A",
  authDomain: "barberz-eaaa8.firebaseapp.com",
  projectId: "barberz-eaaa8",
  storageBucket: "barberz-eaaa8.appspot.com",
  messagingSenderId: "627994985508",
  appId: "1:627994985508:web:287e503171440f6d9044b1",
  measurementId: "G-60RZGFZD6P",
};

let app;
let auth;
let db;
let storage;
let isFirebaseAvailable = true;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
} catch (error) {
  console.error("Firebase initialization error:", error);
  isFirebaseAvailable = false;
}

// Helper function to get mock data when Firebase is unavailable
export const getMockData = (type) => {
  switch (type) {
    case "services":
      return mockServices;
    case "barbers":
      return mockBarbers;
    case "bookings":
      return mockBookings;
    case "timeSlots":
      return mockTimeSlots;
    case "userData":
      return mockUserData;
    case "reviews":
      return mockReviews;
    case "users":
      return [
        {
          id: "user1",
          name: "John Smith",
          email: "john@example.com",
          createdAt: new Date(2023, 0, 15),
        },
        {
          id: "user2", 
          name: "Robert Davis",
          email: "robert@example.com",
          createdAt: new Date(2023, 1, 20),
        },
        {
          id: "user3",
          name: "Michael Wilson", 
          email: "michael@example.com",
          createdAt: new Date(2023, 2, 10),
        },
      ];
    default:
      return [];
  }
};

export { auth, db, storage, isFirebaseAvailable };
