const crypto = require("crypto");

// Demo key: production mein KMS se securely load karein
const key = crypto.randomBytes(32);

function encrypt(text) {
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        key,
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(text, "utf8"),
        cipher.final()
    ]);

    return {
        iv,
        encrypted,
        tag: cipher.getAuthTag()
    };
}

function decrypt(data) {
    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        key,
        data.iv
    );

    decipher.setAuthTag(data.tag);

    return Buffer.concat([
        decipher.update(data.encrypted),
        decipher.final()
    ]).toString("utf8");
}

// Fictional PAN-like test value only
const testValue = "ABCDE1234F";

const first = encrypt(testValue);
const second = encrypt(testValue);

console.log("Different IVs:", !first.iv.equals(second.iv));
console.log("Different ciphertexts:", !first.encrypted.equals(second.encrypted));
console.log("Decrypted value:", decrypt(first));

// Test tampering detection
try {
    const tampered = {
        ...first,
        encrypted: Buffer.from(first.encrypted)
    };

    tampered.encrypted[0] ^= 1;
    decrypt(tampered);
    console.log("Tampering test: FAILED");
} catch {
    console.log("Tampering test: PASSED - modified data rejected");
}