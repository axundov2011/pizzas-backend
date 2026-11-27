const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

async function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ code: 'AUTH_REQUIRED', message: 'Davam etmək üçün qeydiyyatdan keçin və ya daxil olun.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ code: 'AUTH_REQUIRED', message: 'Sessiya etibarsızdır və ya müddəti bitib.' });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return res.status(401).json({ code: 'AUTH_REQUIRED', message: 'İstifadəçi tapılmadı.' });
  }

  req.user = user;
  return next();
}

module.exports = { signToken, requireAuth };
