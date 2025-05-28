// server.js - Backend API for Vehicle Cost Route Planner MVP
const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Vehicle database with realistic UK commercial vehicle data
const VEHICLE_DATA = {
  'small-van': {
    name: 'Small Van (Transit Connect)',
    mpg: 35,
    fuelType: 'diesel',
    loadingTimeMinutes: 15,
    maxSpeed: 60,
    wearCostPerMile: 0.12
  },
  'large-van': {
    name: 'Large Van (Transit)',
    mpg: 28,
    fuelType: 'diesel',
    loadingTimeMinutes: 20,
    maxSpeed: 60,
    wearCostPerMile: 0.15
  },
  '7.5t-truck': {
    name: '7.5T Truck',
    mpg: 12,
    fuelType: 'diesel',
    loadingTimeMinutes: 30,
    maxSpeed: 50,
    wearCostPerMile: 0.25
  },
  'hgv-rigid': {
    name: 'HGV Rigid',
    mpg: 8,
    fuelType: 'diesel',
    loadingTimeMinutes: 45,
    maxSpeed: 50,
    wearCostPerMile: 0.35
  },
  'hgv-artic': {
    name: 'HGV Articulated',
    mpg: 7,
    fuelType: 'diesel',
    loadingTimeMinutes: 60,
    maxSpeed: 50,
    wearCostPerMile: 0.40
  }
};

// Google Maps API configuration
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const GOOGLE_MAPS_BASE_URL = 'https://maps.googleapis.com/maps/api';

// Helper function to calculate departure time for arrival-based planning
function calculateDepartureTime(arrivalTime, durationMinutes, bufferMinutes = 15) {
  const arrival = new Date(arrivalTime);
  const totalMinutes = durationMinutes + bufferMinutes;
  return new Date(arrival.getTime() - (totalMinutes * 60 * 1000));
}

// Helper function to add loading/unloading time
function addLoadingTime(baseTime, vehicleType, numberOfStops) {
  const vehicle = VEHICLE_DATA[vehicleType];
  const loadingMinutes = vehicle.loadingTimeMinutes * numberOfStops;
  return baseTime + (loadingMinutes * 60); // Convert to seconds
}

// Route calculation endpoint
app.post('/api/calculate-route', async (req, res) => {
  try {
    const {
      startLocation,
      deliveryStops,
      returnToBase,
      vehicleType,
      fuelPrice,
      driverRate,
      departureTime,
      arrivalTime,
      customLoadingTime,
      planningMode // 'depart_at' or 'arrive_by'
    } = req.body;

    // Validation
    if (!GOOGLE_MAPS_API_KEY) {
      return res.status(500).json({ 
        error: 'Google Maps API key not configured' 
      });
    }

    if (!startLocation || !deliveryStops || deliveryStops.length === 0) {
      return res.status(400).json({ 
        error: 'Start location and at least one delivery stop required' 
      });
    }

    // Build waypoints for Google Maps
    const waypoints = [...deliveryStops];
    if (returnToBase) {
      waypoints.push(startLocation);
    }

    // Prepare time parameter for Google Maps
    let timeParam = {};
    const now = Math.floor(Date.now() / 1000);

    if (planningMode === 'depart_at' && departureTime) {
      timeParam.departure_time = Math.floor(new Date(departureTime).getTime() / 1000);
    } else if (planningMode === 'arrive_by' && arrivalTime) {
      timeParam.arrival_time = Math.floor(new Date(arrivalTime).getTime() / 1000);
    } else {
      timeParam.departure_time = now;
    }

    // Call Google Maps Directions API
    const directionsUrl = `${GOOGLE_MAPS_BASE_URL}/directions/json`;
    const directionsParams = {
      origin: startLocation,
      destination: waypoints[waypoints.length - 1],
      waypoints: waypoints.slice(0, -1).join('|'),
      mode: 'driving',
      units: 'imperial',
      region: 'uk',
      key: GOOGLE_MAPS_API_KEY,
      traffic_model: 'best_guess',
      ...timeParam
    };

    console.log('Calling Google Maps API with params:', directionsParams);

    const directionsResponse = await axios.get(directionsUrl, {
      params: directionsParams
    });

    if (directionsResponse.data.status !== 'OK') {
      return res.status(400).json({
        error: `Google Maps API error: ${directionsResponse.data.status}`,
        details: directionsResponse.data.error_message
      });
    }

    const route = directionsResponse.data.routes[0];
    const legs = route.legs;

    // Calculate total distance and duration
    let totalDistanceMiles = 0;
    let totalDurationSeconds = 0;

    legs.forEach(leg => {
      totalDistanceMiles += leg.distance.value * 0.000621371; // Convert meters to miles
      totalDurationSeconds += leg.duration_in_traffic ? 
        leg.duration_in_traffic.value : leg.duration.value;
    });

    totalDistanceMiles = Math.round(totalDistanceMiles * 10) / 10; // Round to 1 decimal

    // Get vehicle data
    const vehicle = VEHICLE_DATA[vehicleType];
    if (!vehicle) {
      return res.status(400).json({ error: 'Invalid vehicle type' });
    }

    // Add loading/unloading time
    const loadingTimeMinutes = customLoadingTime || 
      (vehicle.loadingTimeMinutes * deliveryStops.length);
    const totalTimeMinutes = Math.round(totalDurationSeconds / 60) + loadingTimeMinutes;

    // Calculate costs
    const fuelGallons = totalDistanceMiles / vehicle.mpg;
    const fuelLitres = fuelGallons * 4.546; // UK imperial gallon to litres
    const fuelCost = fuelLitres * fuelPrice;
    
    const driverCost = (totalTimeMinutes / 60) * driverRate;
    const wearCost = totalDistanceMiles * vehicle.wearCostPerMile;
    const totalCost = fuelCost + driverCost + wearCost;

    // Calculate recommended pricing
    const recommendedPrice = totalCost * 1.35; // 35% markup
    const costPerMile = totalCost / totalDistanceMiles;

    // Calculate departure/arrival times
    let calculatedDepartureTime, calculatedArrivalTime;
    
    if (planningMode === 'arrive_by' && arrivalTime) {
      calculatedDepartureTime = new Date(
        new Date(arrivalTime).getTime() - (totalTimeMinutes * 60 * 1000)
      );
      calculatedArrivalTime = new Date(arrivalTime);
    } else {
      const depTime = departureTime ? new Date(departureTime) : new Date();
      calculatedDepartureTime = depTime;
      calculatedArrivalTime = new Date(
        depTime.getTime() + (totalTimeMinutes * 60 * 1000)
      );
    }

    // Business insights
    const insights = [
      `Cost per mile: £${costPerMile.toFixed(2)}`,
      `Recommended customer charge: £${recommendedPrice.toFixed(2)} (35% profit margin)`,
      `Fuel efficiency: ${(totalDistanceMiles / fuelLitres).toFixed(1)} miles per litre`,
      totalTimeMinutes > 480 ? 'Consider driver break requirements (>8 hours)' : null
    ].filter(Boolean);

    // Route summary for each leg
    const routeSummary = legs.map((leg, index) => ({
      from: index === 0 ? startLocation : deliveryStops[index - 1],
      to: index < deliveryStops.length ? deliveryStops[index] : 
          (returnToBase ? startLocation : deliveryStops[index - 1]),
      distance: Math.round(leg.distance.value * 0.000621371 * 10) / 10,
      duration: Math.round(leg.duration.value / 60),
      trafficDuration: leg.duration_in_traffic ? 
        Math.round(leg.duration_in_traffic.value / 60) : null
    }));

    const result = {
      success: true,
      route: {
        totalDistanceMiles,
        totalTimeMinutes,
        drivingTimeMinutes: Math.round(totalDurationSeconds / 60),
        loadingTimeMinutes,
        calculatedDepartureTime: calculatedDepartureTime.toISOString(),
        calculatedArrivalTime: calculatedArrivalTime.toISOString(),
        routeSummary
      },
      costs: {
        fuelCost: Math.round(fuelCost * 100) / 100,
        driverCost: Math.round(driverCost * 100) / 100,
        wearCost: Math.round(wearCost * 100) / 100,
        totalCost: Math.round(totalCost * 100) / 100,
        costPerMile: Math.round(costPerMile * 100) / 100,
        recommendedPrice: Math.round(recommendedPrice * 100) / 100
      },
      vehicle: {
        ...vehicle,
        fuelUsed: Math.round(fuelLitres * 10) / 10
      },
      insights,
      googleMapsUrl: `https://www.google.com/maps/dir/${encodeURIComponent(startLocation)}/${waypoints.map(w => encodeURIComponent(w)).join('/')}`
    };

    res.json(result);

  } catch (error) {
    console.error('Route calculation error:', error);
    res.status(500).json({
      error: 'Failed to calculate route',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    apiKeyConfigured: !!GOOGLE_MAPS_API_KEY
  });
});

// Get vehicle types endpoint
app.get('/api/vehicles', (req, res) => {
  res.json(VEHICLE_DATA);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Google Maps API configured: ${!!GOOGLE_MAPS_API_KEY}`);
});

module.exports = app;
