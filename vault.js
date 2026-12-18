const { scryptAsync } = require("@noble/hashes/scrypt");
const nacl = require("tweetnacl");
const {
  encodeBase64: b64,
  decodeBase64: bytes,
  decodeUTF8: utf,
  encodeUTF8: text,
} = require("tweetnacl-util");
const derive = (password, salt) =>
  scryptAsync(utf(password), salt, {
    N: 32768,
    r: 8,
    p: 1,
    dkLen: 32,
    asyncTick: 12,
  });
exports.seal = async (data, password, random) => {
  if (password.length < 10) throw Error("password");
  const salt = random(16),
    nonce = random(24);
  const key = await derive(password, salt);
  const ciphertext = nacl.secretbox(utf(JSON.stringify(data)), nonce, key);
  key.fill(0);
  return { hesab: 1, salt: b64(salt), iv: b64(nonce), data: b64(ciphertext) };
};
exports.unseal = async (envelope, password) => {
  if (!envelope.hesab) return envelope;
  const key = await derive(password, bytes(envelope.salt));
  const clear = nacl.secretbox.open(
    bytes(envelope.data),
    bytes(envelope.iv),
    key,
  );
  key.fill(0);
  if (!clear) throw Error("password");
  return JSON.parse(text(clear));
};
