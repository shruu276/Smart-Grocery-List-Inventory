const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();

// Middlewares
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Route Files
const authRoutes = require('./routes/authRoutes');
const householdRoutes = require('./routes/householdRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const listRoutes = require('./routes/listRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const suggestRoutes = require('./routes/suggestRoutes');
const ingestRoutes = require('./routes/ingestRoutes');

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/households', householdRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/list', listRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/suggest', suggestRoutes);
app.use('/api/import', ingestRoutes);

// Health Check API
app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Server is healthy and running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Simulate daily job at startup and then every 2 minutes
const runSimulatedWorker = async () => {
  try {
    const Item = require('./models/Item');
    const InventoryLot = require('./models/InventoryLot');

    console.log('[Background Worker] Checking for low stock and expiring items...');
    const items = await Item.find({});
    let lowStockCount = 0;
    let expiredCount = 0;
    const now = new Date();

    for (const item of items) {
      const lots = await InventoryLot.find({ item: item._id });
      const currentStock = lots.reduce((acc, l) => acc + Math.max(0, l.qty - l.consumedQty), 0);
      const threshold = item.minStockLevel || 1;

      if (currentStock < threshold) {
        lowStockCount++;
      }

      const activeExpiring = lots.filter(
        (l) => l.expiryAt && (l.qty - l.consumedQty > 0) && new Date(l.expiryAt) < now
      );
      expiredCount += activeExpiring.length;
    }

    console.log(
      `[Background Worker Status] Audit complete. Found ${lowStockCount} low-stock items and ${expiredCount} expired inventory lots.`
    );
  } catch (err) {
    console.error(`[Background Worker Error] ${err.message}`);
  }
};

// Start simulated background worker
setInterval(runSimulatedWorker, 120000); // every 2 minutes
setTimeout(runSimulatedWorker, 5000); // 5 seconds after startup

const PORT = process.env.PORT || 3001;
const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
