const crypto = require("crypto");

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

const testValue = "ABCDE1234F";

const first = encrypt(testValue);
const second = encrypt(testValue);

console.log("Unique IV:", !first.iv.equals(second.iv));
console.log("Unique ciphertext:", !first.encrypted.equals(second.encrypted));
console.log("Decryption:", decrypt(first));

try {
    const tampered = {
        ...first,
        encrypted: Buffer.from(first.encrypted)
    };

    tampered.encrypted[0] ^= 1;
    decrypt(tampered);

    console.log("Tampering detection: FAILED");
} catch {
    console.log("Tampering detection: PASSED");
}