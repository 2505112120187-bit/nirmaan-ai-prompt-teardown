// Synthetic test data only
const formData = {
    name: "Test Customer",
    pan: "ABCDE1234F"
};

// Hypothesis 1: Client lowercases every field
const clientData = {};

for (const [key, value] of Object.entries(formData)) {
    clientData[key] = value.toLowerCase();
}

// Hypothesis 2: Server accepts uppercase PAN format only
const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

console.log("Original PAN:", formData.pan);
console.log("PAN after client normalisation:", clientData.pan);

console.log(
    "Original PAN passes server regex:",
    panRegex.test(formData.pan)
);

console.log(
    "Lowercase PAN passes server regex:",
    panRegex.test(clientData.pan)
);

// Test correction: uppercase PAN before validation
const correctedPan = clientData.pan.toUpperCase();

console.log("Corrected PAN:", correctedPan);
console.log(
    "Corrected PAN passes server regex:",
    panRegex.test(correctedPan)
);
