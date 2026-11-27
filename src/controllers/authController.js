const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    hasCard: Boolean(user.card),
    card: user.card || null
  };
}

async function register(req, res) {
  const { firstName, lastName, email, phone, password } = req.body || {};

  if ([firstName, lastName, email, phone, password].some((value) => typeof value !== 'string')) {
    return res.status(400).json({ message: 'Ad, soyad, email, telefon və parol mətn olmalıdır.' });
  }
  if (firstName.trim().length < 2 || firstName.trim().length > 50 ||
      lastName.trim().length < 2 || lastName.trim().length > 50) {
    return res.status(400).json({ message: 'Ad və soyad 2-50 simvol olmalıdır.' });
  }
  if (!emailPattern.test(email.trim()) || email.length > 254) {
    return res.status(400).json({ message: 'Email ünvanı düzgün deyil.' });
  }
  const normalizedPhone = phone.replace(/[\s()-]/g, '');
  if (!/^\+?\d{9,15}$/.test(normalizedPhone)) {
    return res.status(400).json({ message: 'Telefon nömrəsi düzgün deyil (məsələn, +994501234567).' });
  }
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ message: 'Parol 8-72 simvol olmalıdır.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return res.status(409).json({ message: 'Bu email ilə istifadəçi artıq mövcuddur.' });
  }

  let user;
  try {
    user = await User.create({
      firstName,
      lastName,
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash: await bcrypt.hash(password, 12)
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Bu email ilə istifadəçi artıq mövcuddur.' });
    }
    throw err;
  }

  return res.status(201).json({ token: signToken(user), user: publicUser(user) });
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email və parol göndərilməlidir.' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const valid = user && await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ message: 'Email və ya parol yanlışdır.' });
  }

  return res.json({ token: signToken(user), user: publicUser(user) });
}

function me(req, res) {
  return res.json({ user: publicUser(req.user) });
}

module.exports = { register, login, me, publicUser };
