// src/components/admin/AdminAnalytics.js
import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Download, Printer } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import {
  buildAnalyticsCsv,
  buildBarberBreakdown,
  buildCustomerAnalytics,
  buildRevenueSeries,
  buildServiceBreakdown,
  buildStatusDistribution,
  computeBusinessMetrics,
  getDateRangeBounds,
} from "../../utils/analytics";
import { formatZAR } from "../../utils/currency";
import { Alert, Button, EmptyState, PageHeader } from "../ui";

const STATUS_COLORS = {
  pending: "#a98543",
  confirmed: "#274b73",
  completed: "#2f6b45",
  cancelled: "#9b2c2c",
};

export default function AdminAnalytics({
  bookings = [],
  orders = [],
  customers = [],
  barbers = [],
}) {
  const { isDark } = useTheme();
  const [preset, setPreset] = useState("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [granularity, setGranularity] = useState("daily");

  const range = useMemo(
    () => getDateRangeBounds(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const metrics = useMemo(
    () =>
      computeBusinessMetrics({
        bookings,
        orders,
        customers,
        barbers,
        range,
      }),
    [bookings, orders, customers, barbers, range]
  );

  const series = useMemo(
    () => buildRevenueSeries(bookings, orders, range, granularity),
    [bookings, orders, range, granularity]
  );

  const serviceData = useMemo(
    () => buildServiceBreakdown(bookings, range),
    [bookings, range]
  );

  const barberData = useMemo(
    () => buildBarberBreakdown(bookings, range),
    [bookings, range]
  );

  const statusData = useMemo(
    () => buildStatusDistribution(bookings, range),
    [bookings, range]
  );

  const customerStats = useMemo(
    () => buildCustomerAnalytics(customers, bookings, range),
    [customers, bookings, range]
  );

  const axisColor = isDark ? "#a8a193" : "#6a6457";
  const gridColor = isDark ? "#322f26" : "#e5decb";
  const tooltipStyle = {
    backgroundColor: isDark ? "#1d1b16" : "#fffdf8",
    border: `1px solid ${isDark ? "#322f26" : "#ddd6c5"}`,
    borderRadius: 6,
    color: isDark ? "#f3eee2" : "#1a1914",
    fontSize: "0.85rem",
  };

  const handleExportCsv = () => {
    const csv = buildAnalyticsCsv({
      metrics,
      series,
      rangeLabel: range.label,
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BarberZ_Analytics_${range.start}_to_${range.end}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <div className="stack">
      <PageHeader
        title="Analytics & Reports"
        subtitle={`Real Firebase data for ${range.label} (South Africa time).`}
        actions={
          <div className="no-print" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="ghost" icon={Download} onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button variant="dark" icon={Printer} onClick={() => window.print()}>
              Print report
            </Button>
          </div>
        }
      />

      <div className="card no-print">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Date range">
            {[
              { id: "7d", label: "7 days" },
              { id: "30d", label: "30 days" },
              { id: "90d", label: "90 days" },
              { id: "year", label: "This year" },
              { id: "custom", label: "Custom" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={preset === p.id}
                onClick={() => setPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === "custom" && (
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="date"
                className="input input--sm"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Start date"
              />
              <span className="cell-sub">to</span>
              <input
                type="date"
                className="input input--sm"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="End date"
              />
            </div>
          )}

          <div className="seg" role="group" aria-label="Time grouping" style={{ marginLeft: "auto" }}>
            {["daily", "weekly", "monthly"].map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={granularity === g}
                onClick={() => setGranularity(g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!metrics.hasRecordedPayments && (
        <Alert tone="info">
          Payment settlement records are not yet captured on bookings or older orders.
          Completed service value and order value are shown separately from collected
          revenue ({formatZAR(metrics.collectedRevenue)}) so unpaid items are never
          overstated.
        </Alert>
      )}

      <div className="metrics">
        <div className="metric">
          <span>Appointments</span>
          <strong>{metrics.totalAppointments}</strong>
          <small>{metrics.completedAppointments} completed • {metrics.cancelledAppointments} cancelled</small>
        </div>
        <div className="metric">
          <span>Completed service value</span>
          <strong>{formatZAR(metrics.completedServiceValue)}</strong>
          <small>Completed bookings only</small>
        </div>
        <div className="metric">
          <span>Booked value</span>
          <strong>{formatZAR(metrics.bookedAppointmentValue)}</strong>
          <small>Pending &amp; confirmed</small>
        </div>
        <div className="metric">
          <span>Shop order value</span>
          <strong>{formatZAR(metrics.orderValue)}</strong>
          <small>{metrics.totalOrders} active orders</small>
        </div>
        <div className="metric">
          <span>Collected revenue</span>
          <strong>{formatZAR(metrics.collectedRevenue)}</strong>
          <small>Paid transactions only</small>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card__head">
            <h2>Revenue &amp; Value Trend (ZAR)</h2>
          </div>
          <div className="card__body">
            {series.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No financial activity in range"
                children="Completed appointments and orders in the selected period appear here."
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="period" stroke={axisColor} fontSize={12} />
                    <YAxis stroke={axisColor} fontSize={12} tickFormatter={(v) => `R${v}`} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => formatZAR(val)}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="completedServiceValue"
                      name="Completed services"
                      stroke="#a98543"
                      fill="#a98543"
                      fillOpacity={0.25}
                    />
                    <Area
                      type="monotone"
                      dataKey="orderValue"
                      name="Shop orders"
                      stroke="#2f6b45"
                      fill="#2f6b45"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Appointments &amp; Cancellations</h2>
          </div>
          <div className="card__body">
            {series.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No appointments in range"
                children="Select a wider date range to view booking trends."
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="period" stroke={axisColor} fontSize={12} />
                    <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="appointments" name="Total bookings" fill="#a98543" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="cancelled" name="Cancelled" fill="#9b2c2c" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Completed Value by Service (ZAR)</h2>
          </div>
          <div className="card__body">
            {serviceData.length === 0 ? (
              <EmptyState
                title="No service data in range"
                children="Service performance appears once bookings fall in this period."
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serviceData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis type="number" stroke={axisColor} fontSize={12} tickFormatter={(v) => `R${v}`} />
                    <YAxis type="category" dataKey="name" stroke={axisColor} fontSize={12} width={110} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(val) => formatZAR(val)} />
                    <Bar dataKey="completedValue" name="Completed value" fill="#a98543" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Barber Workload &amp; Completed Value</h2>
          </div>
          <div className="card__body">
            {barberData.length === 0 ? (
              <EmptyState
                title="No barber attribution in range"
                children="Appointments with an assigned barber appear here."
              />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barberData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="name" stroke={axisColor} fontSize={12} />
                    <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="bookings" name="Active bookings" fill="#274b73" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="completedValue" name="Completed (ZAR)" fill="#2f6b45" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Status Distribution</h2>
          </div>
          <div className="card__body">
            {statusData.length === 0 ? (
              <EmptyState title="No status data in range" />
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      {statusData.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || "#6a6457"}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Customer Activity</h2>
          </div>
          <div className="card__body stack">
            <div className="metrics">
              <div className="metric">
                <span>Active in range</span>
                <strong>{customerStats.activeCustomersInRange}</strong>
              </div>
              <div className="metric">
                <span>Single-visit</span>
                <strong>{customerStats.newCustomers}</strong>
              </div>
              <div className="metric">
                <span>Repeat</span>
                <strong>{customerStats.returningCustomers}</strong>
              </div>
            </div>

            {customerStats.registrationsSeries.length === 0 ? (
              <EmptyState
                title="No registration timestamps in range"
                children="Customer signups with timestamps in this period appear here."
              />
            ) : (
              <div className="chart-box" style={{ height: 185 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={customerStats.registrationsSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="month" stroke={axisColor} fontSize={12} />
                    <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="New registrations" fill="#a98543" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
