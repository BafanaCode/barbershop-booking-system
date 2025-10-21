// src/components/Home.js
import React, { useState, useEffect } from "react";
import { auth, db } from "../firebase";
import { useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import serviceIcons from "../utils/serviceIcons";
import Reviews from "./Reviews";

// Import all components
import Dashboard from "./Dashboard";
import BookingSystem from "./BookingSystem";
import ServicesTab from "./ServicesTab";
import ProfileTab from "./ProfileTab";
import EditProfile from "./EditProfile";

function Home() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      if (auth.currentUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", auth.currentUser.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
        }
      }
    };
    fetchUserData();
  }, []);

  const handleLogout = async () => {
    await auth.signOut();
    navigate("/login");
  };

  // Static data - can be moved to a separate data file later
  const services = [
    {
      name: "Classic Cut",
      price: "R35",
      duration: "30 min",
      icon: serviceIcons.classicCut,
    },
    {
      name: "Beard Trim",
      price: "R20",
      duration: "20 min",
      icon: serviceIcons.beardTrim,
    },
    {
      name: "Hot Shave",
      price: "R40",
      duration: "45 min",
      icon: serviceIcons.hotShave,
    },
    {
      name: "Hair Wash",
      price: "R15",
      duration: "15 min",
      icon: serviceIcons.hairWash,
    },
    {
      name: "Styling",
      price: "R25",
      duration: "25 min",
      icon: serviceIcons.styling,
    },
    {
      name: "Full Package",
      price: "R80",
      duration: "90 min",
      icon: serviceIcons.fullPackage,
    },
    {
      name: "Mustache Trim",
      price: "R18",
      duration: "15 min",
      icon: serviceIcons.mustacheTrim,
    },
    {
      name: "Eyebrow Trim",
      price: "R12",
      duration: "10 min",
      icon: serviceIcons.eyebrowTrim,
    },
  ];

  const barbers = [
    {
      name: "Mike Johnson",
      specialty: "Classic Cuts",
      rating: 4.9,
      experience: "8 years",
      image: "/images/image7.jpg",
    },
    {
      name: "Alex Rodriguez",
      specialty: "Modern Styles",
      rating: 4.8,
      experience: "6 years",
      image: "/images/image8.jpg",
    },
    {
      name: "David Chen",
      specialty: "Beard Expert",
      rating: 4.9,
      experience: "10 years",
      image: "/images/image9.avif",
    },
    {
      name: "Marcus Williams",
      specialty: "Fade Master",
      rating: 4.7,
      experience: "5 years",
      image: "/images/image10.jpg",
    },
  ];

  const timeSlots = [
    "9:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "1:00 PM",
    "2:00 PM",
    "3:00 PM",
    "4:00 PM",
    "5:00 PM",
  ];

  // Function to render the active component
  const renderActiveComponent = () => {
    switch (activeTab) {
      case "booking":
        return (
          <BookingSystem
            userData={userData}
            setActiveTab={setActiveTab}
            services={services}
            barbers={barbers}
            timeSlots={timeSlots}
          />
        );
      case "services":
        return (
          <ServicesTab
            services={services}
            barbers={barbers}
            setActiveTab={setActiveTab}
          />
        );
      case "reviews":
        return <Reviews />;
      case "profile":
        return (
          <ProfileTab userData={userData} setShowEditModal={setShowEditModal} />
        );
      default:
        return (
          <Dashboard
            userData={userData}
            setActiveTab={setActiveTab}
            navigate={navigate}
          />
        );
    }
  };

  return (
    <div className="home-wrapper">
      {/* Header */}
      <header className="home-header">
        <div className="header-content">
          <h1 className="logo">BarberZ</h1>
          <nav className="nav-tabs">
            <button
              className={`nav-tab ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              Dashboard
            </button>
            <button
              className={`nav-tab ${activeTab === "booking" ? "active" : ""}`}
              onClick={() => setActiveTab("booking")}
            >
              Book Now
            </button>
            <button
              className={`nav-tab ${activeTab === "services" ? "active" : ""}`}
              onClick={() => setActiveTab("services")}
            >
              Services
            </button>
            <button
              className={`nav-tab ${activeTab === "reviews" ? "active" : ""}`}
              onClick={() => setActiveTab("reviews")}
            >
              Reviews
            </button>
            <button
              className={`nav-tab ${activeTab === "profile" ? "active" : ""}`}
              onClick={() => setActiveTab("profile")}
            >
              Profile
            </button>
          </nav>
          <button className="logout-btn" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="home-main">{renderActiveComponent()}</main>

      {/* Edit Profile Modal Component */}
      <EditProfile
        userData={userData}
        setUserData={setUserData}
        showModal={showEditModal}
        setShowModal={setShowEditModal}
      />
    </div>
  );
}

export default Home;
