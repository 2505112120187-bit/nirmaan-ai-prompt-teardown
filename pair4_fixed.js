// Synthetic test data only
const formData = {
    name: " Test Customer ",
    pan: " abcde1234f "
};

function normalizeKycData(data) {
    return {
        name: data.name.trim(),
        pan: data.pan.trim().toUpperCase()
    };
}

const correctedData = normalizeKycData(formData);

const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

console.log("Corrected name:", correctedData.name);
console.log("Corrected PAN:", correctedData.pan);
console.log("PAN valid:", panRegex.test(correctedData.pan));