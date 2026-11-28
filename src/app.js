const express = require('express');
const path = require('path');
const cors = require('cors');
const pizzaRoutes = require('./routes/pizzas');
const categoryRoutes = require('./routes/categories');
const orderRoutes = require('./routes/orders');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');

const allowedOrigins = [process.env.CLIENT_URL, 'http://localhost:3000'].filter(Boolean);

const app = express();


app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use('/img', express.static(path.join(__dirname, '..', 'public', 'img')));

app.use('/api/pizzas', pizzaRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint tapılmadı.' });
});

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError' || err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: err.message });
  }

  console.error(err);
  return res.status(500).json({ message: 'Server xətası baş verdi.' });
});

module.exports = app;
