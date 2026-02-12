const { buildPoseidon } = require("circomlibjs");

let poseidon = null;

/**
 * Initialize the Poseidon hash function.
 * Must be called once before using poseidonHash().
 */
async function initPoseidon() {
    if (!poseidon) {
        poseidon = await buildPoseidon();
    }
    return poseidon;
}

/**
 * Compute Poseidon hash of inputs.
 * @param {BigInt[]} inputs - Array of BigInt values to hash
 * @returns {string} - Hash as decimal string
 */
function poseidonHash(inputs) {
    if (!poseidon) {
        throw new Error("Poseidon not initialized. Call initPoseidon() first.");
    }
    const hash = poseidon(inputs);
    // poseidon returns a Uint8Array (F element), convert to BigInt string
    return poseidon.F.toString(hash, 10);
}

module.exports = { initPoseidon, poseidonHash };
