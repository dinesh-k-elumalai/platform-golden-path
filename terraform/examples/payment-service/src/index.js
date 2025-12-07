const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const prometheusMiddleware = require('express-prometheus-middleware');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(helmet()); // Security headers
app.use(cors()); // CORS support
app.use(express.json());
app.use(morgan('combined')); // Request logging

// Prometheus metrics
app.use(prometheusMiddleware({
  metricsPath: '/metrics',
  collectDefaultMetrics: true,
  requestDurationBuckets: [0.1, 0.5, 1, 1.5, 2, 3, 5, 10],
}));

// Health check endpoint (required for ECS health checks)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: process.env.SERVICE_NAME || 'payment-service',
    environment: process.env.ENVIRONMENT || 'unknown',
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Readiness check
app.get('/ready', (req, res) => {
  // Add checks for database connectivity, external services, etc.
  const isReady = true; // Replace with actual readiness logic
  
  if (isReady) {
    res.status(200).json({ status: 'ready' });
  } else {
    res.status(503).json({ status: 'not ready' });
  }
});

// API Routes
app.get('/api/v1/payments', async (req, res) => {
  try {
    // Example payment listing
    const payments = [
      { id: '1', amount: 100.50, status: 'completed', timestamp: new Date() },
      { id: '2', amount: 250.00, status: 'pending', timestamp: new Date() }
    ];
    
    res.json({
      success: true,
      data: payments,
      count: payments.length
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

app.post('/api/v1/payments', async (req, res) => {
  try {
    const { amount, currency, description } = req.body;
    
    // Validation
    if (!amount || !currency) {
      return res.status(400).json({
        success: false,
        error: 'Amount and currency are required'
      });
    }
    
    // Process payment (mock)
    const payment = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      currency,
      description,
      status: 'completed',
      timestamp: new Date()
    };
    
    console.log('Payment processed:', payment);
    
    res.status(201).json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process payment'
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`Payment service listening on port ${PORT}`);
  console.log(`Environment: ${process.env.ENVIRONMENT || 'development'}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Metrics: http://localhost:${PORT}/metrics`);
});

module.exports = app;
