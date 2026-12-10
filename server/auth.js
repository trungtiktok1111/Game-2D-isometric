// Băm mật khẩu bằng scrypt (có muối riêng từng tài khoản); so sánh thời gian không đổi.
const crypto = require('crypto');
const hash = (pw, salt) => crypto.scryptSync(String(pw), salt, 32, { N: 16384, r: 8, p: 1 });
function hashPassword(pw) { const salt = crypto.randomBytes(16); return { salt: salt.toString('hex'), hash: hash(pw, salt).toString('hex') }; }
function verifyPassword(pw, rec) {
  const salt = rec ? Buffer.from(rec.salt, 'hex') : Buffer.alloc(16), want = rec ? Buffer.from(rec.hash, 'hex') : Buffer.alloc(32), got = hash(pw, salt); // tài khoản không tồn tại vẫn tốn cùng thời gian
  return !!rec && crypto.timingSafeEqual(got, want);
}
const newToken = () => crypto.randomBytes(24).toString('hex');
module.exports = { hashPassword, verifyPassword, newToken };
