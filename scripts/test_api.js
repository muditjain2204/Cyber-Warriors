const fs = require('fs');
const path = require('path');

// Helper to make HTTP requests (since fetch might not be available in older Node)
// Actually Node 18+ has fetch. Assuming modern Node.
// Fallback to http if needed, but let's try fetch first.

async function testVerification() {
    try {
        console.log("Reading proof and public signals...");
        const proofPath = path.join(__dirname, '../proof.json');
        const publicPath = path.join(__dirname, '../public.json');

        if (!fs.existsSync(proofPath) || !fs.existsSync(publicPath)) {
            console.error("Error: proof.json or public.json not found. Run generateProof.js first.");
            process.exit(1);
        }

        const proof = JSON.parse(fs.readFileSync(proofPath, 'utf8'));
        const publicSignals = JSON.parse(fs.readFileSync(publicPath, 'utf8'));

        console.log("Sending proof to backend (http://localhost:3001/api/verify)...");

        const response = await fetch('http://localhost:3001/api/verify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                proof,
                publicSignals
            })
        });

        const result = await response.json();
        console.log("Response:", JSON.stringify(result, null, 2));

    } catch (error) {
        console.error("Error testing API:", error);
    }
}

testVerification();
