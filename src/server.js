require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

const port = Number(process.env.PORT) || 5000;
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('MONGODB_URI mühit dəyişəni təyin edilməyib.');
  process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET təyin edilməyib və ya çox qısadır (ən azı 32 simvol).');
  process.exit(1);
}

mongoose.connect(mongoUri)
  .then(() => {
    app.listen(port, () => {
      console.log(`Backend http://localhost:${port} ünvanında işləyir.`);
    });
  })
  .catch((err) => {
    console.error('MongoDB-yə qoşulmaq mümkün olmadı:', err.message);
    process.exit(1);
  });