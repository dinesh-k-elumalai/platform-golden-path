const request = require('supertest');
const app = require('../src/index');

describe('Payment Service API', () => {
  describe('GET /health', () => {
    it('should return 200 and health status', async () => {
      const response = await request(app).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('service');
    });
  });

  describe('GET /ready', () => {
    it('should return 200 when service is ready', async () => {
      const response = await request(app).get('/ready');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ready');
    });
  });

  describe('GET /api/v1/payments', () => {
    it('should return list of payments', async () => {
      const response = await request(app).get('/api/v1/payments');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('count');
    });
  });

  describe('POST /api/v1/payments', () => {
    it('should create a new payment', async () => {
      const paymentData = {
        amount: 150.75,
        currency: 'USD',
        description: 'Test payment'
      };

      const response = await request(app)
        .post('/api/v1/payments')
        .send(paymentData);
      
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('amount', paymentData.amount);
      expect(response.body.data).toHaveProperty('currency', paymentData.currency);
      expect(response.body.data).toHaveProperty('status');
      expect(response.body.data).toHaveProperty('id');
    });

    it('should return 400 when amount is missing', async () => {
      const paymentData = {
        currency: 'USD',
        description: 'Test payment'
      };

      const response = await request(app)
        .post('/api/v1/payments')
        .send(paymentData);
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when currency is missing', async () => {
      const paymentData = {
        amount: 150.75,
        description: 'Test payment'
      };

      const response = await request(app)
        .post('/api/v1/payments')
        .send(paymentData);
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for non-existent routes', async () => {
      const response = await request(app).get('/non-existent-route');
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error', 'Route not found');
    });
  });

  describe('GET /metrics', () => {
    it('should return Prometheus metrics', async () => {
      const response = await request(app).get('/metrics');
      
      expect(response.status).toBe(200);
      expect(response.text).toContain('# HELP');
      expect(response.text).toContain('# TYPE');
    });
  });
});
