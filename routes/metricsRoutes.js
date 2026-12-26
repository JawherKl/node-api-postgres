const express = require('express');
const router = express.Router();
const metricsController = require('../controllers/metricsController');
const authenticateToken = require('../middleware/auth');
const authorizeOwnerOrAdmin = require('../middleware/authorizeOwnerOrAdmin');

// Metrics endpoint
router.get('/', authenticateToken, metricsController.getMetrics);
router.post('/', authenticateToken, metricsController.createMetric);
router.get(
  '/user/:userId',
  authenticateToken,
  authorizeOwnerOrAdmin('userId'),
  metricsController.getMetricsByUser
);
router.put('/:id', authenticateToken, metricsController.updateMetric);
router.delete('/:id', authenticateToken, metricsController.deleteMetric);

module.exports = router;
