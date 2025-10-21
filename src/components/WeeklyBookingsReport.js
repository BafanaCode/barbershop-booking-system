// src/components/WeeklyBookingsReport.js
import React, { useState, useEffect } from "react";
import { db, isFirebaseAvailable } from "../firebase";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";

function WeeklyBookingsReport() {
  const [weeklyBookings, setWeeklyBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Get start of current week (Monday)
  const getStartOfWeek = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Adjust for Sunday
    const monday = new Date(now.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  };

  // Fetch weekly bookings from Firebase
  useEffect(() => {
    const fetchWeeklyBookings = async () => {
      setLoading(true);
      setError("");

      try {
        if (!isFirebaseAvailable) {
          setError(
            "Firebase is not available. Cannot fetch real booking data."
          );
          setLoading(false);
          return;
        }

        const startOfWeek = getStartOfWeek();

        // Query bookings created this week
        const bookingsQuery = query(
          collection(db, "bookings"),
          where("createdAt", ">=", startOfWeek),
          orderBy("createdAt", "desc")
        );

        const querySnapshot = await getDocs(bookingsQuery);
        const bookings = [];

        querySnapshot.forEach((doc) => {
          const bookingData = doc.data();
          bookings.push({
            id: doc.id,
            customerEmail: bookingData.userEmail || "N/A",
            barberName: bookingData.barber?.name || "N/A",
            serviceName: bookingData.service?.name || "N/A",
            date: bookingData.date || "N/A",
            time: bookingData.time || "N/A",
            status: bookingData.status || "N/A",
            createdAt: bookingData.createdAt,
          });
        });

        setWeeklyBookings(bookings);
      } catch (error) {
        console.error("Error fetching weekly bookings:", error);
        setError("Failed to fetch weekly bookings. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchWeeklyBookings();
  }, []);

  // Generate CSV content
  const generateCSV = () => {
    const headers = [
      "Customer Email",
      "Barber Name",
      "Service Name",
      "Date",
      "Time",
      "Status",
    ];
    const csvContent = [
      headers.join(","),
      ...weeklyBookings.map((booking) =>
        [
          `"${booking.customerEmail}"`,
          `"${booking.barberName}"`,
          `"${booking.serviceName}"`,
          `"${booking.date}"`,
          `"${booking.time}"`,
          `"${booking.status}"`,
        ].join(",")
      ),
    ].join("\n");

    return csvContent;
  };

  // Download CSV file
  const downloadCSV = () => {
    if (weeklyBookings.length === 0) {
      alert("No data to export");
      return;
    }

    const csvContent = generateCSV();
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");

    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `weekly_bookings_report_${new Date().toISOString().split("T")[0]}.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Format date for display
  const formatDate = (date) => {
    if (!date) return "N/A";
    if (typeof date === "string") return new Date(date).toLocaleDateString();
    if (date.toDate) return date.toDate().toLocaleDateString();
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="weekly-bookings-report">
      {/* Scoped professional table styles */}
      <style>
        {`
          .report-shell {
            background: transparent;
            border: none;
            box-shadow: none;
            padding: 0;
          }
          .page-title {
            color: var(--text-light);
            font-size: 1.8rem;
            font-weight: 700;
            margin-bottom: 8px;
          }
          .gold-line {
            width: 96px;
            height: 4px;
            background: linear-gradient(90deg, var(--primary-gold), #f4d03f);
            border-radius: 9999px;
            margin-bottom: 12px;
          }
          .download-btn {
            background: linear-gradient(135deg, var(--primary-gold), #f4d03f);
            color: #1a1a1a;
            padding: 10px 14px;
            border-radius: 10px;
            font-weight: 700;
            border: none;
            cursor: pointer;
            transition: transform 0.2s ease;
            display: inline-flex;
            align-items: center;
            gap: 8px;
          }
          .download-btn:hover { transform: translateY(-1px); }

          /* Dark card + header (matches bookings tab) */
          .weekly-report-container { margin-top: 1.5rem; }
          .weekly-report-card {
            background: rgba(0, 0, 0, 0.88);
            border: 1px solid rgba(201, 166, 70, 0.30);
            border-radius: 14px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.45);
            overflow: hidden;
          }
          .weekly-report-header {
            background: rgba(0, 0, 0, 0.55);
            border-bottom: 1px solid rgba(201, 166, 70, 0.35);
            padding: 16px 24px;
          }
          .weekly-report-header h3 {
            margin: 0;
            color: var(--primary-gold);
            font-size: 1.15rem;
            font-weight: 700;
          }
          .weekly-report-header p {
            margin: 6px 0 0;
            color: var(--text-muted);
            font-size: 0.95rem;
            font-weight: 500;
          }

          /* Dark table */
          .weekly-report-table-wrapper { overflow-x: auto; background: transparent; }
          .weekly-report-table { width: 100%; border-collapse: separate; border-spacing: 0; }

          .weekly-report-table thead th {
            background: rgba(255, 255, 255, 0.06);
            color: var(--primary-gold);
            font-weight: 700;
            font-size: 0.85rem;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            padding: 14px 16px;
            text-align: left;
            border-bottom: 1px solid rgba(201, 166, 70, 0.35);
          }

          .weekly-report-table tbody tr {
            transition: all 0.2s ease;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          }
          .weekly-report-table tbody tr:nth-child(even) {
            background-color: rgba(255, 255, 255, 0.05);
          }
          .weekly-report-table tbody tr:nth-child(odd) {
            background-color: rgba(255, 255, 255, 0.03);
          }
          .weekly-report-table tbody tr:hover {
            background: rgba(201, 166, 70, 0.08);
          }
          .weekly-report-table tbody td {
            padding: 12px 16px;
            color: var(--text-light);
            font-weight: 500;
            font-size: 0.95rem;
            vertical-align: middle;
            border-right: 1px solid rgba(255, 255, 255, 0.08);
          }
          .weekly-report-table tbody td:last-child { border-right: none; }

          /* Status badges (dark) */
          .status-badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 6px 10px;
            border-radius: 9999px;
            font-weight: 700;
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            min-width: 88px;
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.12);
            color: var(--text-light);
          }
          .status-badge.confirmed {
            color: #27ae60;
            border-color: rgba(39, 174, 96, 0.45);
            background: rgba(39, 174, 96, 0.12);
          }
          .status-badge.pending {
            color: #f39c12;
            border-color: rgba(243, 156, 18, 0.45);
            background: rgba(243, 156, 18, 0.12);
          }
          .status-badge.cancelled {
            color: #e74c3c;
            border-color: rgba(231, 76, 60, 0.45);
            background: rgba(231, 76, 60, 0.12);
          }

          /* Footer */
          .weekly-report-footer {
            background: rgba(0, 0, 0, 0.55);
            border-top: 1px solid rgba(201, 166, 70, 0.35);
            padding: 12px 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            color: var(--text-light);
          }
          .weekly-report-footer .summary-chip {
            background: linear-gradient(135deg, var(--primary-gold), #f4d03f);
            color: #1a1a1a;
            padding: 4px 10px;
            border-radius: 9999px;
            font-weight: 700;
            border: none;
          }
        `}
      </style>

      <div className="max-w-7xl mx-auto">
        {/* Main Report Container */}
        <div className="report-shell">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
            <div className="mb-4 sm:mb-0">
              <h1 className="page-title">Weekly Bookings Report</h1>
              <div className="gold-line"></div>
              <p className="text-gray-300 text-lg">
                Bookings created from {getStartOfWeek().toLocaleDateString()}{" "}
                onwards
              </p>
            </div>

            {/* Download CSV Button - Top Right */}
            {weeklyBookings.length > 0 && (
              <button onClick={downloadCSV} className="download-btn">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <span>Download CSV</span>
              </button>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-xl mb-6 flex items-center space-x-3">
              <svg
                className="w-5 h-5 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mb-4"></div>
              <p className="text-gray-600 text-lg">
                Loading weekly bookings...
              </p>
            </div>
          ) : weeklyBookings.length === 0 ? (
            /* Empty State */
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-12 h-12 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m-6 0V6a2 2 0 012-2h4a2 2 0 012 2v1m-6 0h8m-8 0l-1 12a2 2 0 002 2h8a2 2 0 002-2L15 7"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                No bookings found
              </h3>
              <p className="text-gray-600">
                No bookings were created this week yet.
              </p>
            </div>
          ) : (
            /* Data Table Card Container */
            <div className="weekly-report-container">
              <div className="weekly-report-card">
                {/* Table Header */}
                <div className="weekly-report-header">
                  <h3>Booking Details</h3>
                  <p>Complete list of weekly bookings</p>
                </div>

                {/* Table */}
                <div className="weekly-report-table-wrapper">
                  <table className="weekly-report-table">
                    <thead>
                      <tr>
                        <th>Customer Email</th>
                        <th>Barber Name</th>
                        <th>Service Name</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weeklyBookings.map((booking, index) => (
                        <tr key={booking.id || index}>
                          <td>{booking.customerEmail}</td>
                          <td>{booking.barberName}</td>
                          <td>{booking.serviceName}</td>
                          <td>{formatDate(booking.date)}</td>
                          <td>{booking.time}</td>
                          <td>
                            <span
                              className={`status-badge ${
                                booking.status === "confirmed"
                                  ? "confirmed"
                                  : booking.status === "pending"
                                  ? "pending"
                                  : booking.status === "cancelled"
                                  ? "cancelled"
                                  : "default"
                              }`}
                            >
                              {booking.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer Summary */}
                <div className="weekly-report-footer">
                  <div>
                    Showing{" "}
                    <span className="summary-chip">
                      {weeklyBookings.length}
                    </span>{" "}
                    booking{weeklyBookings.length !== 1 ? "s" : ""} for this
                    week
                  </div>
                  <div>
                    <span>Total bookings: </span>
                    <span className="summary-chip">
                      {weeklyBookings.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WeeklyBookingsReport;
