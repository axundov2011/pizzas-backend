const { publicUser } = require('./authController');

function luhnValid(number) {
  let sum = 0;
  for (let i = 0; i < number.length; i += 1) {
    let digit = Number(number[number.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

function detectBrand(number) {
  if (/^4\d{15}$/.test(number)) return 'visa';
  if (/^(5[1-5]\d{14}|2(2[2-9]\d|[3-6]\d\d|7[01]\d|720)\d{12})$/.test(number)) return 'mastercard';
  return null;
}

// Tam kart nömrəsi və CVV yalnız yoxlanılır; heç vaxt saxlanılmır və ya loglanmır.
async function saveCard(req, res) {
  const { cardNumber, holderName, expiry, cvv } = req.body || {};

  if ([cardNumber, holderName, expiry, cvv].some((value) => typeof value !== 'string')) {
    return res.status(400).json({ message: 'Kart məlumatları mətn olaraq göndərilməlidir.' });
  }

  const number = cardNumber.replace(/[\s-]/g, '');
  const brand = detectBrand(number);
  if (!brand || !luhnValid(number)) {
    return res.status(400).json({ message: 'Kart nömrəsi yanlışdır. Yalnız Visa və Mastercard qəbul edilir.' });
  }

  const holder = holderName.trim().replace(/\s+/g, ' ');
  if (holder.length < 3 || holder.length > 60 || !/^[\p{L} .'-]+$/u.test(holder)) {
    return res.status(400).json({ message: 'Kart sahibinin adı düzgün deyil.' });
  }

  const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(expiry.trim());
  if (!match) {
    return res.status(400).json({ message: 'Bitmə tarixi MM/YY formatında olmalıdır.' });
  }
  const expMonth = Number(match[1]);
  const expYear = 2000 + Number(match[2]);
  const now = new Date();
  if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
    return res.status(400).json({ message: 'Kartın müddəti bitib.' });
  }
  if (expYear > now.getFullYear() + 20) {
    return res.status(400).json({ message: 'Bitmə tarixi düzgün deyil.' });
  }

  if (!/^\d{3}$/.test(cvv)) {
    return res.status(400).json({ message: 'CVV 3 rəqəm olmalıdır.' });
  }

  req.user.card = { brand, last4: number.slice(-4), expMonth, expYear, holderName: holder };
  await req.user.save();

  return res.json({ user: publicUser(req.user) });
}

async function removeCard(req, res) {
  req.user.card = undefined;
  await req.user.save();
  return res.json({ user: publicUser(req.user) });
}

module.exports = { saveCard, removeCard };
