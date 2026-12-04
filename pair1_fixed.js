
function feeWithGst(fee) {
    if (!/^\d+(\.\d+)?$/.test(fee)) {
        throw new Error("Invalid fee");
    }

    const [whole, decimal = ""] = fee.split(".");
    const scale = 10n ** BigInt(decimal.length);

    // Calculate GST-inclusive amount in paise
    const amount = BigInt(whole + decimal) * 118n;

    // Round half up to the nearest paise
    const paise = (amount + scale / 2n) / scale;

    return `${paise / 100n}.${String(paise % 100n).padStart(2, "0")}`;
}

const tests = ["499", "1249.75", "1.005", "100", "0"];

for (const fee of tests) {
    console.log(`Fee ${fee} => ${feeWithGst(fee)}`);
}
