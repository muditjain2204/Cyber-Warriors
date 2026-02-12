
const rpcs = [
    "https://polygon-amoy.g.alchemy.com/v2/kbLeagHVnG6H_Y5UqZIff",
    "https://rpc-amoy.polygon.technology/",
    "https://rpc.ankr.com/polygon_amoy",
    "https://amoy.polygon.rpc.thirdweb.com"
];

async function testRPC(url) {
    console.log(`Testing: ${url}`);
    try {
        const start = Date.now();
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", method: "eth_chainId", params: [], id: 1 }),
        });
        const duration = Date.now() - start;

        if (response.ok) {
            const data = await response.json();
            console.log(`✅ Success! Chain ID: ${data.result} (${parseInt(data.result, 16)}) - Time: ${duration}ms`);
            return true;
        } else {
            console.log(`❌ Failed: ${response.status}`);
            return false;
        }
    } catch (error) {
        console.log(`❌ Error: ${error.message}`);
        return false;
    }
}

async function main() {
    for (const url of rpcs) {
        await testRPC(url);
        console.log("---");
    }
}

main();
