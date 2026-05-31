import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = "smart-parking-secret-key-2026";

// In-memory data store
let users = [
  {
    id: "admin-1",
    email: "omsatange5788@gmail.com",
    password: bcrypt.hashSync("admin123", 10),
    displayName: "Admin User",
    role: "admin",
    savedLocations: []
  }
];

let parkingSpots = [
  {
    id: "1",
    name: "Sitabuldi Parking Zone",
    address: "Sitabuldi, Nagpur, Maharashtra",
    lat: 21.1458,
    lng: 79.0882,
    totalSlots: 150,
    availableSlots: 65,
    pricePerHour: 40,
    status: "available",
    operatingHours: "09:00 - 22:00",
    description: "Central parking for the busiest shopping district in Nagpur.",
    rating: 4.2,
    amenities: { hasEV: false, hasCCTV: false, isCovered: false, hasWheelchair: false },
    walkingDistance: 7,
    isCommunityMember: true
  },
  {
    id: "2",
    name: "Buldi Parking Plaza",
    address: "Variety Square, Sitabuldi, Nagpur",
    lat: 21.1465,
    lng: 79.0870,
    totalSlots: 200,
    availableSlots: 15,
    pricePerHour: 50,
    status: "limited",
    operatingHours: "24/7",
    description: "Premium multi-level parking at the heart of the city.",
    rating: 4.5,
    amenities: { hasEV: false, hasCCTV: true, isCovered: true, hasWheelchair: true },
    walkingDistance: 10
  },
  {
    id: "3",
    name: "Kasturchand Park Metro Parking",
    address: "Near KP Ground, Civil Lines, Nagpur",
    lat: 21.1525,
    lng: 79.0840,
    totalSlots: 300,
    availableSlots: 120,
    pricePerHour: 30,
    status: "available",
    operatingHours: "06:00 - 23:00",
    description: "Spacious parking integrated with Nagpur Metro.",
    rating: 4.7,
    amenities: { hasEV: true, hasCCTV: true, isCovered: false, hasWheelchair: true },
    walkingDistance: 4,
    isCommunityMember: true
  },
  {
    id: "4",
    name: "Nagpur Railway Station Parking",
    address: "Railway Station Rd, Mominpura, Nagpur",
    lat: 21.1520,
    lng: 79.0900,
    totalSlots: 250,
    availableSlots: 0,
    pricePerHour: 30,
    status: "full",
    operatingHours: "24/7",
    description: "Main parking for railway passengers and visitors.",
    rating: 3.9,
    amenities: { hasEV: true, hasCCTV: true, isCovered: false, hasWheelchair: true },
    walkingDistance: 9
  },
  {
    id: "5",
    name: "Itwari Railway Parking",
    address: "Itwari, Nagpur, Maharashtra",
    lat: 21.1580,
    lng: 79.1080,
    totalSlots: 100,
    availableSlots: 40,
    pricePerHour: 20,
    status: "available",
    operatingHours: "24/7",
    description: "Convenient parking for the Itwari commercial hub.",
    rating: 3.6,
    amenities: { hasEV: false, hasCCTV: true, isCovered: false, hasWheelchair: true },
    walkingDistance: 1,
    isCommunityMember: true
  },
  {
    id: "6",
    name: "Santra Market Parking",
    address: "Near Railway Station, Nagpur",
    lat: 21.1510,
    lng: 79.0980,
    totalSlots: 120,
    availableSlots: 10,
    pricePerHour: 25,
    status: "limited",
    operatingHours: "04:00 - 20:00",
    description: "Busy parking area near the famous orange market.",
    rating: 3.7,
    amenities: { hasEV: true, hasCCTV: true, isCovered: true, hasWheelchair: false },
    walkingDistance: 9
  },
  {
    id: "7",
    name: "Transport Nagar Parking",
    address: "Pardi, Nagpur, Maharashtra",
    lat: 21.1400,
    lng: 79.1300,
    totalSlots: 400,
    availableSlots: 150,
    pricePerHour: 15,
    status: "available",
    operatingHours: "24/7",
    description: "Large scale parking for heavy vehicles and logistics.",
    rating: 4.0,
    amenities: { hasEV: false, hasCCTV: true, isCovered: true, hasWheelchair: true },
    walkingDistance: 8
  },
  {
    id: "8",
    name: "VNIT Campus Parking",
    address: "South Ambazari Road, Nagpur",
    lat: 21.1250,
    lng: 79.0500,
    totalSlots: 150,
    availableSlots: 80,
    pricePerHour: 10,
    status: "available",
    operatingHours: "08:00 - 21:00",
    description: "Secure parking within the VNIT campus area.",
    rating: 4.6,
    amenities: { hasEV: false, hasCCTV: true, isCovered: false, hasWheelchair: false },
    walkingDistance: 1
  },
  {
    id: "9",
    name: "Kelabag Parking (Mahal)",
    address: "Mahal, Nagpur, Maharashtra",
    lat: 21.1450,
    lng: 79.1050,
    totalSlots: 80,
    availableSlots: 5,
    pricePerHour: 35,
    status: "limited",
    operatingHours: "09:00 - 21:00",
    description: "Essential parking for the historic Mahal market area.",
    rating: 3.8,
    amenities: { hasEV: true, hasCCTV: true, isCovered: true, hasWheelchair: false },
    walkingDistance: 1
  },
  {
    id: "10",
    name: "Empress Mills Parking",
    address: "Near Gandhi Sagar Lake, Nagpur",
    lat: 21.1480,
    lng: 79.0950,
    totalSlots: 200,
    availableSlots: 45,
    pricePerHour: 40,
    status: "available",
    operatingHours: "24/7",
    description: "Spacious parking near the Empress City development.",
    rating: 4.3,
    amenities: { hasEV: true, hasCCTV: true, isCovered: true, hasWheelchair: true },
    walkingDistance: 7
  },
  {
    id: "11",
    name: "Ambey Parking Lot (Central Avenue)",
    address: "Central Avenue, Nagpur",
    lat: 21.1500,
    lng: 79.1100,
    totalSlots: 100,
    availableSlots: 0,
    pricePerHour: 45,
    status: "full",
    operatingHours: "09:00 - 22:00",
    description: "Busy commercial parking on Central Avenue.",
    rating: 4.1,
    amenities: { hasEV: true, hasCCTV: false, isCovered: true, hasWheelchair: true },
    walkingDistance: 2
  },
  {
    id: "12",
    name: "Dwarka Darpan Parking (Lakadganj)",
    address: "Lakadganj, Nagpur, Maharashtra",
    lat: 21.1550,
    lng: 79.1200,
    totalSlots: 120,
    availableSlots: 30,
    pricePerHour: 30,
    status: "available",
    operatingHours: "09:00 - 21:00",
    description: "Reliable parking for the Lakadganj industrial area.",
    rating: 4.0,
    amenities: { hasEV: true, hasCCTV: true, isCovered: false, hasWheelchair: false },
    walkingDistance: 10
  },
  {
    id: "13",
    name: "VR Mall Parking",
    address: "Medical Square, Nagpur",
    lat: 21.1150,
    lng: 79.0750,
    totalSlots: 600,
    availableSlots: 200,
    pricePerHour: 50,
    status: "available",
    operatingHours: "10:00 - 23:00",
    description: "Premium mall parking with state-of-the-art facilities.",
    rating: 4.9,
    amenities: { hasEV: true, hasCCTV: true, isCovered: true, hasWheelchair: false },
    walkingDistance: 8
  },
  {
    id: "14",
    name: "Empress Mall Parking",
    address: "Near Cotton Market, Nagpur",
    lat: 21.1470,
    lng: 79.0940,
    totalSlots: 500,
    availableSlots: 150,
    pricePerHour: 50,
    status: "available",
    operatingHours: "10:00 - 23:00",
    description: "Large underground parking for Empress Mall visitors.",
    rating: 4.4,
    amenities: { hasEV: true, hasCCTV: true, isCovered: true, hasWheelchair: true },
    walkingDistance: 2
  },
  {
    id: "15",
    name: "Eternity Mall Parking",
    address: "Variety Square, Nagpur",
    lat: 21.1430,
    lng: 79.0850,
    totalSlots: 300,
    availableSlots: 20,
    pricePerHour: 50,
    status: "limited",
    operatingHours: "10:00 - 23:00",
    description: "Central mall parking, often busy during peak hours.",
    rating: 4.2,
    amenities: { hasEV: false, hasCCTV: true, isCovered: false, hasWheelchair: true },
    walkingDistance: 7
  },
  {
    id: "16",
    name: "Trillium Mall Parking",
    address: "Rambagh, Nagpur, Maharashtra",
    lat: 21.1100,
    lng: 79.0700,
    totalSlots: 700,
    availableSlots: 350,
    pricePerHour: 50,
    status: "available",
    operatingHours: "10:00 - 23:00",
    description: "Massive parking capacity for Trillium Mall visitors.",
    rating: 4.8,
    amenities: { hasEV: true, hasCCTV: true, isCovered: false, hasWheelchair: true },
    walkingDistance: 6
  }
];

let bookings = [];

// Real-time Simulation Loop
setInterval(() => {
  parkingSpots = parkingSpots.map(spot => {
    // Randomly fluctuate available slots by +/- 1 or 2
    const change = Math.floor(Math.random() * 5) - 2; // -2 to 2
    let newAvailable = Math.max(0, Math.min(spot.totalSlots, spot.availableSlots + change));
    
    let status: 'available' | 'limited' | 'full' = 'available';
    if (newAvailable === 0) status = 'full';
    else if (newAvailable < 10) status = 'limited';

    return { ...spot, availableSlots: newAvailable, status };
  });
  console.log("Parking availability updated via simulation.");
}, 15000); // Update every 15 seconds

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Middleware to verify JWT
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // Auth Routes
  app.post("/api/auth/signup", async (req, res) => {
    const { email, password, displayName } = req.body;
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      password: hashedPassword,
      displayName,
      role: email === "omsatange5788@gmail.com" ? "admin" : "user",
      savedLocations: []
    };

    users.push(newUser);
    const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET);
    res.status(201).json({ token, user: { id: newUser.id, email: newUser.email, displayName: newUser.displayName, role: newUser.role } });
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role } });
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) return res.sendStatus(404);
    res.json({ id: user.id, email: user.email, displayName: user.displayName, role: user.role, savedLocations: user.savedLocations });
  });

  // Parking Routes
  app.get("/api/parking", (req, res) => {
    res.json(parkingSpots);
  });

  // Booking Routes
  app.post("/api/bookings", authenticateToken, (req: any, res) => {
    const { spotId, spotName, startTime, endTime, totalPrice } = req.body;
    
    const spotIndex = parkingSpots.findIndex(s => s.id === spotId);
    if (spotIndex === -1) return res.status(404).json({ error: "Spot not found" });
    if (parkingSpots[spotIndex].availableSlots <= 0) return res.status(400).json({ error: "No slots available" });

    const newBooking = {
      id: Math.random().toString(36).substr(2, 9),
      userId: req.user.id,
      spotId,
      spotName,
      startTime,
      endTime,
      totalPrice,
      status: 'active'
    };

    bookings.push(newBooking);
    parkingSpots[spotIndex].availableSlots -= 1;
    
    res.status(201).json(newBooking);
  });

  app.get("/api/user/bookings", authenticateToken, (req: any, res) => {
    const userBookings = bookings.filter(b => b.userId === req.user.id);
    res.json(userBookings);
  });

  // Saved Locations
  app.post("/api/user/saved-locations", authenticateToken, (req: any, res) => {
    const { spotId } = req.body;
    const userIndex = users.findIndex(u => u.id === req.user.id);
    if (userIndex === -1) return res.sendStatus(404);

    if (!users[userIndex].savedLocations.includes(spotId)) {
      users[userIndex].savedLocations.push(spotId);
    }
    res.json(users[userIndex].savedLocations);
  });

  // AI Prediction Route
  app.post("/api/predict", async (req, res) => {
    const { spotName, totalSlots, availableSlots } = req.body;
    const currentHour = new Date().getHours();
    const occupancyRate = Math.round(((totalSlots - availableSlots) / totalSlots) * 100);
    
    const prompt = `
      Analyze parking for "${spotName}" in Nagpur.
      Context:
      - Total Slots: ${totalSlots}
      - Available Now: ${availableSlots}
      - Current Occupancy: ${occupancyRate}%
      - Current Time: ${new Date().toLocaleTimeString()}
      
      Respond ONLY with a JSON object in this format:
      {
        "trend": "A short sentence about availability trends (e.g., 'Demand is increasing as the morning rush begins.')",
        "suggestion": "A smart suggestion (e.g., 'Best time to park here is before 5 PM')",
        "status": "one of: 'success', 'warning', 'danger'",
        "insight_icon": "one of: '⚠️', '✅', '📊'",
        "density_label": "e.g., 'High Density' or 'Low Density'"
      }
    `;

    try {
      // Try OpenRouter first if key is available
      if (process.env.OPENROUTER_API_KEY) {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "google/gemini-2.0-flash-001",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" }
          })
        });
        const data = await response.json();
        const aiResult = JSON.parse(data.choices[0].message.content);
        return res.json({ prediction: aiResult });
      }

      // Fallback to Gemini if configured
      if (process.env.GEMINI_API_KEY) {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: prompt,
          config: { responseMimeType: "application/json" }
        });
        const aiResult = JSON.parse(response.text);
        return res.json({ prediction: aiResult });
      }

      // Fallback logic if no API key
      let fallback = {
        trend: occupancyRate > 80 ? "High demand area detected. Density is peaking." : "Moderate demand. Availability is stable.",
        suggestion: occupancyRate > 80 ? "High demand area – try nearby alternative" : "Best time to park here is before 5 PM",
        status: occupancyRate > 80 ? "danger" : occupancyRate > 50 ? "warning" : "success",
        insight_icon: occupancyRate > 80 ? "⚠️" : occupancyRate > 50 ? "📊" : "✅",
        density_label: occupancyRate > 80 ? "High Density" : "Normal Density"
      };
      res.json({ prediction: fallback });
    } catch (error) {
      console.error("AI Prediction failed:", error);
      res.status(500).json({ error: "Failed to generate prediction" });
    }
  });

  // Nagpur Data Endpoint (structured parking data)
  app.get("/api/nagpur-data", (req, res) => {
    try {
      const dataPath = path.join(process.cwd(), 'nagpur.json');
      const rawData = fs.readFileSync(dataPath, 'utf-8');
      const data = JSON.parse(rawData);
      res.json(data);
    } catch (error) {
      console.error("Failed to load nagpur.json:", error);
      res.status(500).json({ error: "Failed to load location data" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
