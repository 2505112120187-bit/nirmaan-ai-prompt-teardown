const feeWithGst = (fee) => (fee * 1.18).toFixed(2);

console.log("Test 1:", feeWithGst(499));
console.log("Test 2:", feeWithGst(1249.75));
console.log("Test 3:", feeWithGst(1.005));
