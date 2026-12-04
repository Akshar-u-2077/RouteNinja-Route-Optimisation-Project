require('dotenv').config();

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const accountRoutes = require('./routes/accountRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const savedRoutes = require('./routes/savedRoutes');
const routeHistoryRoutes = require('./routes/routeHistoryRoutes');
const userRoutes = require('./routes/userRoutes');
const workspaceRoutes = require('./routes/workspaceRoutes');
const routeSelectionRoutes = require('./routes/routeSelectionRoutes');
const preferencesRoutes = require('./routes/preferencesRoutes');
const geospatialRoutes = require('./routes/geospatialRoutes');
const optimizationRoutes = require('./routes/optimizationRoutes');
const intelligenceRoutes = require('./routes/intelligenceRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'RouteNinja gateway'
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/account', accountRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/vehicles', vehicleRoutes);
app.use('/api/v1/saved-routes', savedRoutes);
app.use('/api/v1/route-history', routeHistoryRoutes);
app.use('/api/v1/preferences', preferencesRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/workspace/routes', routeSelectionRoutes);
app.use('/api/v1/workspace', workspaceRoutes);
app.use('/api/v1/geospatial', geospatialRoutes);
app.use('/api/v1/optimization', optimizationRoutes);
app.use('/api/v1/intelligence', intelligenceRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found'
  });
});

app.listen(PORT, () => {
  console.log(`RouteNinja gateway running on port ${PORT}`);
});