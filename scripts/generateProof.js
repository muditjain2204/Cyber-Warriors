const snarkjs = require("snarkjs");
const fs = require("fs");
const path = require("path");

async function generateProof(secret, identityHash) {
    try {
        const input = {
            secret: secret,
            identityHash: identityHash
        };

        const wasmPath = path.join(__dirname, "../build/kyc_js/kyc.wasm");
        const zkeyPath = path.join(__dirname, "../build/kyc_final.zkey");

        if (!fs.existsSync(wasmPath) || !fs.existsSync(zkeyPath)) {
            console.error("Error: Circuit artifacts not found. Run compile_circuits.ps1 first.");
            process.exit(1);
        }

        console.log("Generating proof...");
        const { proof, publicSignals } = await snarkjs.groth16.fullProve(input, wasmPath, zkeyPath);

        console.log("Proof: ", JSON.stringify(proof, null, 1));
        console.log("Public Signals: ", JSON.stringify(publicSignals, null, 1));

        fs.writeFileSync("proof.json", JSON.stringify(proof, null, 1));
        fs.writeFileSync("public.json", JSON.stringify(publicSignals, null, 1));

        console.log("Saved proof.json and public.json");

    } catch (error) {
        console.error("Proof generation failed:", error);
    }
}

// Example input
const secret = "123456";
const identityHash = "789012";

generateProof(secret, identityHash);
