/**
 * AgriSmart – Smart Agriculture Management System
 * Main Express.js Application Server
 */
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

// Initialize database
const db = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for parsing request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Express session configuration
app.use(session({
  name: 'agrismart.sid',
  secret: process.env.SESSION_SECRET || 'agrismart_college_project_secure_secret_2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false, // set to true only in HTTPS production
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Mount API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/farms', require('./routes/farms'));
app.use('/api/crops', require('./routes/crops'));
app.use('/api/irrigation', require('./routes/irrigation'));
app.use('/api/fertilizers', require('./routes/fertilizers'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/profile', require('./routes/profile'));

// Weather API endpoint (provides structured agronomic weather data & crop advisories)
app.get('/api/weather', (req, res) => {
  const location = req.query.location || 'Warangal, Telangana';
  
  // Cleanly structured weather data ready for external API integration (e.g., OpenWeatherMap)
  const weatherData = {
    source: 'AgriSmart Agro-Meteorological Simulation Model',
    location: location,
    current: {
      temperature: 28.5,
      temperature_unit: '°C',
      condition: 'Partly Cloudy',
      icon: 'fa-cloud-sun',
      humidity: 62,
      humidity_unit: '%',
      rainfall: 1.8,
      rainfall_unit: 'mm',
      wind_speed: 12.4,
      wind_unit: 'km/h',
      uv_index: 6.2,
      soil_moisture: 'Adequate (42%)'
    },
    forecast: [
      { day: 'Today', temp_max: 31, temp_min: 22, condition: 'Partly Cloudy', icon: 'fa-cloud-sun', rain_prob: 20 },
      { day: 'Tomorrow', temp_max: 30, temp_min: 21, condition: 'Scattered Showers', icon: 'fa-cloud-rain', rain_prob: 65 },
      { day: 'Day 3', temp_max: 29, temp_min: 20, condition: 'Light Rain', icon: 'fa-cloud-showers-heavy', rain_prob: 50 },
      { day: 'Day 4', temp_max: 32, temp_min: 23, condition: 'Sunny & Clear', icon: 'fa-sun', rain_prob: 10 },
      { day: 'Day 5', temp_max: 33, temp_min: 24, condition: 'Clear Sky', icon: 'fa-sun', rain_prob: 5 }
    ],
    farming_tips: [
      {
        category: 'Irrigation Advisory',
        tip: 'Rain expected tomorrow (65% probability). Hold scheduled surface irrigation to save water and prevent root waterlogging.',
        type: 'warning'
      },
      {
        category: 'Fertilizer Application',
        tip: 'Optimum temperature (28°C) for foliar spray and biofertilizer application today before late afternoon.',
        type: 'success'
      },
      {
        category: 'Pest & Disease Alert',
        tip: 'High humidity forecasted this week increases susceptibility to blast in rice and bollworm in cotton. Conduct routine field scout.',
        type: 'info'
      }
    ]
  };

  return res.json({ success: true, weather: weatherData });
});

// Default fallback to index.html for root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({
    success: false,
    message: 'An internal server error occurred. Please try again later.'
  });
});

// Start listening
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🌾 AgriSmart Web Application Running Successfully!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🌱 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`=======================================================`);
});

