var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// vendor/reedance/main/crypto/index.ts
var index_exports = {};
__export(index_exports, {
  EMBEDDED_PACK_KEY_HEX: () => EMBEDDED_PACK_KEY_HEX,
  EMBEDDED_SIGNING_PUBLIC_KEY_HEX: () => EMBEDDED_SIGNING_PUBLIC_KEY_HEX,
  EMBEDDED_SIGNING_SEED_HEX: () => EMBEDDED_SIGNING_SEED_HEX,
  MANIFEST_DOMAIN: () => MANIFEST_DOMAIN,
  MANIFEST_MAX_ENVELOPE: () => MANIFEST_MAX_ENVELOPE,
  MANIFEST_MAX_PAYLOAD: () => MANIFEST_MAX_PAYLOAD,
  MAX_DEFLATE_LEVEL: () => MAX_DEFLATE_LEVEL,
  PACK_KEY_ID: () => PACK_KEY_ID,
  PACK_MAGIC: () => PACK_MAGIC,
  PACK_MAX_PLAINTEXT: () => PACK_MAX_PLAINTEXT,
  PACK_NONCE_BYTES: () => PACK_NONCE_BYTES,
  PACK_TAG_BYTES: () => PACK_TAG_BYTES,
  SIGNING_KEY_ID: () => SIGNING_KEY_ID,
  ZIP_MAX_ENTRIES: () => ZIP_MAX_ENTRIES,
  ZIP_MAX_PLAINTEXT: () => ZIP_MAX_PLAINTEXT,
  ZIP_MAX_TOTAL: () => ZIP_MAX_TOTAL,
  buildZip: () => buildZip,
  decodePack: () => decodePack,
  decryptPack: () => decryptPack,
  ed25519PrivateKeyFromSeed: () => ed25519PrivateKeyFromSeed,
  ed25519PublicKeyRaw: () => ed25519PublicKeyRaw,
  ed25519SeedFromPrivateKey: () => ed25519SeedFromPrivateKey,
  embeddedPackKey: () => embeddedPackKey,
  embeddedSigningPublicKey: () => embeddedSigningPublicKey,
  embeddedSigningSeed: () => embeddedSigningSeed,
  encryptPack: () => encryptPack,
  fromBase64Url: () => fromBase64Url,
  generateSigningKeyPair: () => generateSigningKeyPair,
  packFileName: () => packFileName,
  parsePackHeader: () => parsePackHeader,
  readZipStrict: () => readZipStrict,
  sha256Hex: () => sha256Hex,
  signManifest: () => signManifest,
  signingMessage: () => signingMessage,
  toBase64Url: () => toBase64Url,
  verifyManifest: () => verifyManifest
});
module.exports = __toCommonJS(index_exports);

// vendor/reedance/main/crypto/pack.ts
var import_node_crypto = __toESM(require("node:crypto"));
var PACK_MAGIC = Buffer.from("RDPACK1\0", "ascii");
var PACK_TAG_BYTES = 16;
var PACK_NONCE_BYTES = 12;
var PACK_MAX_PLAINTEXT = 256 * 1024 * 1024;
function parsePackHeader(file) {
  if (file.length < PACK_MAGIC.length + 1 + 1 + PACK_NONCE_BYTES + 8 + PACK_TAG_BYTES) {
    throw new Error("pack is truncated");
  }
  if (!file.subarray(0, PACK_MAGIC.length).equals(PACK_MAGIC)) {
    throw new Error("pack magic is not RDPACK1");
  }
  const keyIdLength = file.readUInt8(8);
  if (keyIdLength < 1 || keyIdLength > 32) throw new Error("pack keyId length is invalid");
  if (file.length < 9 + keyIdLength + PACK_NONCE_BYTES + 8 + PACK_TAG_BYTES) {
    throw new Error("pack header is truncated");
  }
  const keyId = file.subarray(9, 9 + keyIdLength).toString("ascii");
  if (!/^enc-[a-z0-9-]+$/.test(keyId)) throw new Error("pack keyId is not a valid encryption key id");
  const nonce = file.subarray(9 + keyIdLength, 9 + keyIdLength + PACK_NONCE_BYTES);
  const plaintextLength = Number(file.readBigUInt64BE(9 + keyIdLength + PACK_NONCE_BYTES));
  if (!Number.isSafeInteger(plaintextLength) || plaintextLength <= 0 || plaintextLength > PACK_MAX_PLAINTEXT) {
    throw new Error("pack plaintext length is out of range");
  }
  const headerLength = 9 + keyIdLength + PACK_NONCE_BYTES + 8;
  return { keyId, nonce: Buffer.from(nonce), plaintextLength, headerLength };
}
function decodePack(file) {
  const header = parsePackHeader(file);
  const expectedLength = header.headerLength + header.plaintextLength + PACK_TAG_BYTES;
  if (file.length !== expectedLength) {
    throw new Error(`pack length mismatch: expected ${expectedLength}, got ${file.length}`);
  }
  return {
    ...header,
    header: file.subarray(0, header.headerLength),
    ciphertext: file.subarray(header.headerLength, header.headerLength + header.plaintextLength),
    tag: file.subarray(header.headerLength + header.plaintextLength)
  };
}
function encryptPack(zipPlaintext, keyId, key, nonce) {
  if (!/^enc-[a-z0-9-]+$/.test(keyId) || keyId.length < 5 || keyId.length > 32) {
    throw new Error("encryptionKeyId must match ^enc-[a-z0-9-]+$ and be 5..32 chars");
  }
  if (key.length !== 32) throw new Error("AES-256-GCM requires a 32 byte key");
  if (zipPlaintext.length === 0 || zipPlaintext.length > PACK_MAX_PLAINTEXT) {
    throw new Error("ZIP plaintext length is out of range");
  }
  const nonceBytes = nonce ?? import_node_crypto.default.randomBytes(PACK_NONCE_BYTES);
  if (nonceBytes.length !== PACK_NONCE_BYTES) throw new Error("nonce must be 12 bytes");
  const header = Buffer.alloc(9 + keyId.length + PACK_NONCE_BYTES + 8);
  PACK_MAGIC.copy(header, 0);
  header.writeUInt8(keyId.length, 8);
  header.write(keyId, 9, "ascii");
  nonceBytes.copy(header, 9 + keyId.length);
  header.writeBigUInt64BE(BigInt(zipPlaintext.length), 9 + keyId.length + PACK_NONCE_BYTES);
  const cipher = import_node_crypto.default.createCipheriv("aes-256-gcm", key, nonceBytes, { authTagLength: PACK_TAG_BYTES });
  cipher.setAAD(header);
  const ciphertext = Buffer.concat([cipher.update(zipPlaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([header, ciphertext, tag]);
}
function decryptPack(file, key) {
  const decoded = decodePack(file);
  if (key.length !== 32) throw new Error("AES-256-GCM requires a 32 byte key");
  const decipher = import_node_crypto.default.createDecipheriv("aes-256-gcm", key, decoded.nonce, { authTagLength: PACK_TAG_BYTES });
  decipher.setAAD(decoded.header);
  decipher.setAuthTag(decoded.tag);
  const plaintext = Buffer.concat([decipher.update(decoded.ciphertext), decipher.final()]);
  return { plaintext, header: decoded.header, keyId: decoded.keyId, nonce: decoded.nonce };
}
function packFileName(versionCode, sha256) {
  if (!Number.isInteger(versionCode) || versionCode < 1 || versionCode > 2147483647) {
    throw new Error("contentVersionCode out of range");
  }
  if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error("sha256 must be lowercase hex");
  return `v${String(versionCode).padStart(6, "0")}-${sha256}.rdpack`;
}
function sha256Hex(data) {
  return import_node_crypto.default.createHash("sha256").update(data).digest("hex");
}
function toBase64Url(data) {
  return data.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64Url(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("value is not unpadded base64url");
  if (value.length % 4 === 1) throw new Error("value has an invalid base64url length");
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  return Buffer.from(padded, "base64");
}

// vendor/reedance/main/crypto/sign.ts
var import_node_crypto2 = __toESM(require("node:crypto"));
var MANIFEST_DOMAIN = Buffer.from("REEDANCE-MANIFEST-V1\n", "utf8");
var MANIFEST_MAX_PAYLOAD = 16 * 1024;
var MANIFEST_MAX_ENVELOPE = 32 * 1024;
var ED25519_PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");
function ed25519PrivateKeyFromSeed(seed) {
  if (seed.length !== 32) throw new Error("Ed25519 seed must be exactly 32 bytes");
  return import_node_crypto2.default.createPrivateKey({
    key: Buffer.concat([ED25519_PKCS8_PREFIX, seed]),
    format: "der",
    type: "pkcs8"
  });
}
function ed25519SeedFromPrivateKey(privateKeyPem) {
  const key = import_node_crypto2.default.createPrivateKey({ key: privateKeyPem });
  const der = key.export({ format: "der", type: "pkcs8" });
  return Buffer.from(der.subarray(der.length - 32));
}
function ed25519PublicKeyRaw(privateKey) {
  const publicKey = import_node_crypto2.default.createPublicKey(privateKey);
  const der = publicKey.export({ format: "der", type: "spki" });
  return Buffer.from(der.subarray(der.length - 32));
}
function generateSigningKeyPair() {
  const { privateKey } = import_node_crypto2.default.generateKeyPairSync("ed25519");
  const der = privateKey.export({ format: "der", type: "pkcs8" });
  const seed = Buffer.from(der.subarray(der.length - 32));
  const key = ed25519PrivateKeyFromSeed(seed);
  return { seed, publicRaw: ed25519PublicKeyRaw(key) };
}
function signingMessage(signatureKeyId, payloadBytes) {
  return Buffer.concat([MANIFEST_DOMAIN, Buffer.from(signatureKeyId, "utf8"), Buffer.from("\n", "utf8"), payloadBytes]);
}
function signManifest(payloadBytes, signatureKeyId, privateKey) {
  if (payloadBytes.length === 0 || payloadBytes.length > MANIFEST_MAX_PAYLOAD) {
    throw new Error("manifest payload is out of the 16 KiB contract limit");
  }
  if (!/^sig-[a-z0-9-]+$/.test(signatureKeyId) || signatureKeyId.length < 5 || signatureKeyId.length > 32) {
    throw new Error("signatureKeyId must match ^sig-[a-z0-9-]+$ and be 5..32 chars");
  }
  const signature = import_node_crypto2.default.sign(null, signingMessage(signatureKeyId, payloadBytes), privateKey);
  if (signature.length !== 64) throw new Error("Ed25519 signature must be 64 bytes");
  return {
    signatureKeyId,
    payload: toBase64Url(payloadBytes),
    signature: toBase64Url(signature)
  };
}
function verifyManifest(envelope, publicKeyRaw) {
  try {
    if (!envelope || typeof envelope !== "object") return { ok: false, reason: "envelope is not an object" };
    const keys = Object.keys(envelope).sort().join(",");
    if (keys !== "payload,signature,signatureKeyId") {
      return { ok: false, reason: "envelope must contain exactly signatureKeyId, payload, signature" };
    }
    if (publicKeyRaw.length !== 32) return { ok: false, reason: "pinned public key must be 32 raw bytes" };
    const payloadBytes = fromBase64Url(envelope.payload);
    if (payloadBytes.length > MANIFEST_MAX_PAYLOAD) return { ok: false, reason: "payload exceeds 16 KiB" };
    const signature = fromBase64Url(envelope.signature);
    if (signature.length !== 64) return { ok: false, reason: "signature must be 64 bytes" };
    const publicKey = import_node_crypto2.default.createPublicKey({
      key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), publicKeyRaw]),
      format: "der",
      type: "spki"
    });
    const ok = import_node_crypto2.default.verify(
      null,
      signingMessage(envelope.signatureKeyId, payloadBytes),
      publicKey,
      signature
    );
    if (!ok) return { ok: false, reason: "Ed25519 signature does not match the payload" };
    const payload = JSON.parse(payloadBytes.toString("utf8"));
    return { ok: true, payloadBytes, payload };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

// vendor/reedance/main/crypto/zip.ts
var import_fflate = require("fflate");
var ZIP_MAX_ENTRIES = 4;
var ZIP_MAX_TOTAL = 252 * 1024 * 1024;
var ZIP_MAX_PLAINTEXT = 256 * 1024 * 1024;
var MAX_DEFLATE_LEVEL = 9;
var SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;
function validateProfile(entries, profile) {
  const names = entries.map((entry) => entry.name);
  if (profile === "reetalk") {
    if (entries.length < 2 || entries.length > 3) {
      throw new Error(`a ReeTalk ZIP must contain 2..3 entries (dialogue.json + audio + optional cover), found ${entries.length}`);
    }
    if (!names.includes("dialogue.json")) throw new Error("ReeTalk ZIP has no dialogue.json");
    if (names.includes("lesson.json")) throw new Error("a ReeTalk ZIP must not contain lesson.json");
    if (names.some((name) => name.startsWith("story."))) throw new Error("a ReeTalk ZIP must not contain story audio");
    if (!names.some((name) => name.startsWith("audio."))) throw new Error("a ReeTalk ZIP has no audio entry");
    if (names.filter((name) => name.startsWith("audio.")).length !== 1) throw new Error("a ReeTalk ZIP must contain exactly one audio entry");
    if (names.filter((name) => name.startsWith("cover.")).length > 1) throw new Error("a ReeTalk ZIP may contain at most one cover");
    if (entries.length === 3 && !names.some((name) => name.startsWith("cover."))) throw new Error("the third ReeTalk ZIP entry must be the cover");
    return;
  }
  if (entries.length < 2 || entries.length > ZIP_MAX_ENTRIES) {
    throw new Error(`ZIP must contain 2..${ZIP_MAX_ENTRIES} entries (lesson + audio + optional cover + optional story audio)`);
  }
  if (!names.includes("lesson.json")) throw new Error("ZIP has no lesson.json");
}
function buildZip(entries, profile = "lesson") {
  validateProfile(entries, profile);
  const seen = /* @__PURE__ */ new Set();
  const zippable = {};
  let total = 0;
  for (const entry of entries) {
    if (!SAFE_NAME.test(entry.name)) throw new Error(`unsafe ZIP entry name: ${entry.name}`);
    const lowered = entry.name.toLowerCase();
    if (seen.has(lowered)) throw new Error(`duplicate ZIP entry: ${entry.name}`);
    seen.add(lowered);
    if (entry.data.length === 0) throw new Error(`ZIP entry ${entry.name} is empty`);
    total += entry.data.length;
    zippable[entry.name] = [new Uint8Array(entry.data), { level: entry.compress ? MAX_DEFLATE_LEVEL : 0 }];
  }
  if (total > ZIP_MAX_PLAINTEXT) throw new Error("ZIP plaintext exceeds the 256 MiB contract limit");
  const out = (0, import_fflate.zipSync)(zippable, { mtime: /* @__PURE__ */ new Date("2020-01-01T00:00:00Z") });
  if (out.length > ZIP_MAX_PLAINTEXT) throw new Error("ZIP output exceeds the 256 MiB contract limit");
  return Buffer.from(out);
}
function readZipStrict(data, maxTotal = ZIP_MAX_TOTAL, profile = "lesson") {
  if (data.length > ZIP_MAX_PLAINTEXT) throw new Error("ZIP is larger than 256 MiB");
  const files = {};
  let total = 0;
  const entries = [];
  const unzipped = (0, import_fflate.unzipSync)(new Uint8Array(data), {
    filter: (file) => {
      const name = file.name;
      if (!SAFE_NAME.test(name)) throw new Error(`unsafe ZIP entry name: ${name}`);
      if (name.includes("/") || name.includes("\\") || name.includes("..")) {
        throw new Error(`ZIP entry must live at the archive root: ${name}`);
      }
      if (file.originalSize > maxTotal) throw new Error(`ZIP entry ${name} is too large`);
      const compressed = Math.max(file.size, 1);
      const ratio = file.originalSize / compressed;
      const isJson = name.endsWith(".json");
      if (!isJson && ratio > 1e3) throw new Error(`suspicious compression ratio for ${name}`);
      return true;
    }
  });
  for (const [name, bytes] of Object.entries(unzipped)) {
    total += bytes.length;
    if (total > maxTotal) throw new Error("extracted ZIP content exceeds the contract limit");
    files[name] = Buffer.from(bytes);
    entries.push({ name, size: bytes.length });
  }
  if (profile === "reetalk") {
    if (entries.length < 2 || entries.length > 3) {
      throw new Error(`a ReeTalk ZIP must contain 2..3 entries (cover optional), found ${entries.length}`);
    }
    if (!files["dialogue.json"]) throw new Error("ZIP has no dialogue.json");
    if (files["lesson.json"]) throw new Error("a ReeTalk ZIP must not contain lesson.json");
    const names = entries.map((entry) => entry.name);
    if (names.filter((name) => name.startsWith("audio.")).length !== 1) throw new Error("a ReeTalk ZIP must contain exactly one audio entry");
    if (names.some((name) => name.startsWith("story."))) throw new Error("a ReeTalk ZIP must not contain story audio");
    if (names.filter((name) => name.startsWith("cover.")).length !== entries.length - 2) throw new Error("the only optional ReeTalk ZIP entry is the cover");
    return { entries, files };
  }
  if (entries.length < 2 || entries.length > ZIP_MAX_ENTRIES) {
    throw new Error(`ZIP must contain 2..${ZIP_MAX_ENTRIES} entries, found ${entries.length}`);
  }
  if (!files["lesson.json"]) throw new Error("ZIP has no lesson.json");
  return { entries, files };
}

// vendor/reedance/main/crypto/appkey.ts
var PACK_KEY_ID = "enc-main";
var SIGNING_KEY_ID = "sig-studio-embedded";
var EMBEDDED_PACK_KEY_HEX = "54a096a2fab980c58aae27f6b92e2716ea5c55ad8de1644c37fc4717ed0f2000";
var EMBEDDED_SIGNING_SEED_HEX = "ab3c2e1b621c98e4332415775a66b514970617c33d06d1e94dc5f2dd7e77ae5f";
var EMBEDDED_SIGNING_PUBLIC_KEY_HEX = "a5ee7bee7a114353c169baf6a50ae3ceb25002418a71632ecf2b012e84ebd4e3";
function embeddedPackKey() {
  const key = Buffer.from(EMBEDDED_PACK_KEY_HEX, "hex");
  if (key.length !== 32) throw new Error("embedded pack key is corrupt");
  return key;
}
function embeddedSigningSeed() {
  const seed = Buffer.from(EMBEDDED_SIGNING_SEED_HEX, "hex");
  if (seed.length !== 32) throw new Error("embedded signing seed is corrupt");
  return seed;
}
function embeddedSigningPublicKey() {
  const raw = Buffer.from(EMBEDDED_SIGNING_PUBLIC_KEY_HEX, "hex");
  if (raw.length !== 32) throw new Error("embedded signing public key is corrupt");
  return raw;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  EMBEDDED_PACK_KEY_HEX,
  EMBEDDED_SIGNING_PUBLIC_KEY_HEX,
  EMBEDDED_SIGNING_SEED_HEX,
  MANIFEST_DOMAIN,
  MANIFEST_MAX_ENVELOPE,
  MANIFEST_MAX_PAYLOAD,
  MAX_DEFLATE_LEVEL,
  PACK_KEY_ID,
  PACK_MAGIC,
  PACK_MAX_PLAINTEXT,
  PACK_NONCE_BYTES,
  PACK_TAG_BYTES,
  SIGNING_KEY_ID,
  ZIP_MAX_ENTRIES,
  ZIP_MAX_PLAINTEXT,
  ZIP_MAX_TOTAL,
  buildZip,
  decodePack,
  decryptPack,
  ed25519PrivateKeyFromSeed,
  ed25519PublicKeyRaw,
  ed25519SeedFromPrivateKey,
  embeddedPackKey,
  embeddedSigningPublicKey,
  embeddedSigningSeed,
  encryptPack,
  fromBase64Url,
  generateSigningKeyPair,
  packFileName,
  parsePackHeader,
  readZipStrict,
  sha256Hex,
  signManifest,
  signingMessage,
  toBase64Url,
  verifyManifest
});
