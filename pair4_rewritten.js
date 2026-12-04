// Synthetic test data only
const formData = {
    name: " Test Customer ",
    pan: " abcde1234f "
};

const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

// Test original PAN
console.log(
    "Original PAN valid:",
    panRegex.test(formData.pan)
);

// Test lowercase normalisation
const lowerPan = formData.pan.trim().toLowerCase();

console.log(
    "Lowercase PAN valid:",
    panRegex.test(lowerPan)
);

// Correct only the PAN field
const correctedData = {
    name: formData.name.trim(),
    pan: formData.pan.trim().toUpperCase()
};

console.log("Corrected name:", correctedData.name);
console.log("Corrected PAN:", correctedData.pan);

console.log(
    "Corrected PAN valid:",
    panRegex.test(correctedData.pan)
);