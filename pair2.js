const crypto = require("crypto");

const KEY = "my-secret-key";

const cipher = crypto.createCipher("aes-256-cbc", KEY);

let encrypted = cipher.update("ABCDE1234F", "utf8", "hex");
encrypted += cipher.final("hex");

console.log("Encrypted PAN:", encrypted);