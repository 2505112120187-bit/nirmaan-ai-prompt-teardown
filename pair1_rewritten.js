function feeWithGst(fee) {
    if (typeof fee !== "string" || !/^\d+(\.\d+)?$/.test(fee)) {
        throw new Error("Invalid fee: enter a non-negative decimal string");
    }

    const [whole, decimal = ""] = fee.split(".");
    const scale = 10n ** BigInt(decimal.length);

    const amount = BigInt(whole + decimal) * 118n;
    const paise = (amount + scale / 2n) / scale;

    return `${paise / 100n}.${String(paise % 100n).padStart(2, "0")}`;
}

const tests = ["499", "1249.75", "1.005", "100", "0"];

for (const fee of tests) {
    console.log(`${fee} => ${feeWithGst(fee)}`);
}

try {
    console.log(feeWithGst("-100"));
} catch (error) {
    console.log("Invalid input test:", error.message);
}