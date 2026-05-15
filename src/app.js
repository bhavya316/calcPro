const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const adminAuthRoutes = require('./routes/adminAuthRoutes');
const subscriptionPlanRoutes = require('./routes/subscriptionPlanRoutes');
const userRoutes = require('./routes/userRoutes');
const mobileRoutes = require('./routes/mobileRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/mobile', mobileRoutes);
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin/subscription-plans', subscriptionPlanRoutes);
app.use('/api/admin/users', userRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
