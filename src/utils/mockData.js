// src/utils/mockData.js
// This file provides mock data when Firebase connection fails

const mockServices = [
  {
    name: "Classic Cut",
    price: "R35",
    duration: "30 min",
    icon: "/images/image1.jpg",
  },
  {
    name: "Beard Trim",
    price: "R20",
    duration: "20 min",
    icon: "/images/image2.jpg",
  },
  {
    name: "Hot Shave",
    price: "R40",
    duration: "45 min",
    icon: "/images/image3.jpg",
  },
  {
    name: "Hair Wash",
    price: "R15",
    duration: "15 min",
    icon: "/images/image4.jpg",
  },
  {
    name: "Styling",
    price: "R25",
    duration: "25 min",
    icon: "/images/image5.jpg",
  },
  {
    name: "Full Package",
    price: "R80",
    duration: "90 min",
    icon: "/images/image6.jpg",
  },
  {
    name: "Mustache Trim",
    price: "R18",
    duration: "15 min",
    icon: "/images/image11.jpg",
  },
  {
    name: "Eyebrow Trim",
    price: "R12",
    duration: "10 min",
    icon: "/images/image12.jpg",
  },
];

// Add barber authentication data
export const mockBarbers = [
  {
    id: "barber1",
    name: "Mike Johnson",
    email: "mike@barberz.com",
    specialties: ["Classic Cuts", "Beard Trim"],
    rating: 4.8,
    experience: "5 years",
    image: "/images/image11.jpg",
  },
  {
    id: "barber2",
    name: "David Wilson",
    email: "david@barberz.com",
    specialties: ["Modern Styles", "Hair Wash"],
    rating: 4.9,
    experience: "7 years",
    image: "/images/image12.jpg",
  },
  {
    id: "barber3",
    name: "Alex Brown",
    email: "alex@barberz.com",
    specialties: ["Buzz Cut", "Mustache Trim"],
    rating: 4.7,
    experience: "3 years",
    image: "/images/image13.jpg",
  },
];

// Combined mockBookings with customer names and additional booking data
export const mockBookings = [
  {
    id: "booking1",
    userId: "user123",
    customerName: "John Smith",
    service: { name: "Classic Haircut", price: "R25" },
    barber: { id: "barber1", name: "Mike Johnson" },
    date: "2024-01-20",
    time: "10:00 AM",
    status: "confirmed",
    createdAt: "2024-01-15T10:00:00Z",
  },
  {
    id: "booking2",
    userId: "user456",
    customerName: "Robert Davis",
    service: { name: "Beard Trim", price: "R15" },
    barber: { id: "barber1", name: "Mike Johnson" },
    date: "2024-01-20",
    time: "11:30 AM",
    status: "pending",
    createdAt: "2024-01-16T14:30:00Z",
  },
  {
    id: "booking3",
    userId: "user789",
    customerName: "Michael Wilson",
    service: { name: "Modern Style", price: "R35" },
    barber: { id: "barber2", name: "David Wilson" },
    date: "2024-01-21",
    time: "2:00 PM",
    status: "confirmed",
    createdAt: "2024-01-17T09:15:00Z",
  },
  {
    id: "booking4",
    userId: "user101",
    customerName: "Demo User",
    service: { name: "Classic Cut", price: "R25", duration: "30 min" },
    barber: { name: "John Smith", specialty: "Classic Cuts" },
    date: new Date(Date.now() + 86400000), // tomorrow
    time: "10:00 AM",
    status: "confirmed",
    createdAt: new Date(Date.now() - 86400000), // yesterday
  },
  {
    id: "booking5",
    userId: "user102",
    customerName: "Demo User",
    service: { name: "Beard Trim", price: "R15", duration: "20 min" },
    barber: { name: "Mike Johnson", specialty: "Beard Styling" },
    date: new Date(Date.now() + 172800000), // day after tomorrow
    time: "2:00 PM",
    status: "pending",
    createdAt: new Date(Date.now() - 172800000), // 2 days ago
  },
];

const mockTimeSlots = [
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
];

const mockUserData = {
  fullName: "Demo User",
  email: "demo@example.com",
  phone: "555-123-4567",
  memberSince: new Date(2022, 0, 15),
  createdAt: new Date(2022, 0, 15),
  updatedAt: new Date(2023, 2, 10),
  totalBookings: 8,
  preferredBarber: "John Smith",
};

// Mock reviews data for admin dashboard
const mockReviews = [
  {
    id: "review1",
    customerName: "John Smith",
    barberName: "Mike Johnson",
    rating: 5,
    comment: "Excellent service! Mike gave me the best haircut I've had in years. Very professional and friendly.",
    date: new Date(2024, 0, 15),
    createdAt: new Date(2024, 0, 15),
  },
  {
    id: "review2",
    customerName: "Robert Davis",
    barberName: "David Wilson",
    rating: 4,
    comment: "Great experience overall. David really knows his craft and the atmosphere is welcoming.",
    date: new Date(2024, 0, 18),
    createdAt: new Date(2024, 0, 18),
  },
  {
    id: "review3",
    customerName: "Michael Wilson",
    barberName: "Alex Brown",
    rating: 5,
    comment: "Amazing attention to detail! Alex took his time and made sure everything was perfect. Highly recommend!",
    date: new Date(2024, 0, 20),
    createdAt: new Date(2024, 0, 20),
  },
  {
    id: "review4",
    customerName: "Sarah Johnson",
    barberName: "Mike Johnson",
    rating: 4,
    comment: "Very satisfied with the service. Clean environment and skilled barbers. Will definitely return.",
    date: new Date(2024, 0, 22),
    createdAt: new Date(2024, 0, 22),
  },
  {
    id: "review5",
    customerName: "Demo User",
    barberName: "David Wilson",
    rating: 5,
    comment: "Outstanding service! David is a true professional and the results exceeded my expectations.",
    date: new Date(2024, 0, 25),
    createdAt: new Date(2024, 0, 25),
  },
];

export { mockServices, mockTimeSlots, mockUserData, mockReviews };
