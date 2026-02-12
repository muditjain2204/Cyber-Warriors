import hre from "hardhat";

async function main() {
    console.log("HRE Keys:", Object.keys(hre));

    if (hre.network) {
        console.log("HRE.network Keys:", Object.keys(hre.network));
        if (hre.network.provider) {
            console.log("HRE.network.provider exists");
        }
    }

    if (hre.ethers) {
        console.log("HRE.ethers exists!");
    } else {
        console.log("HRE.ethers is undefined.");
    }

    // Try to see if we can find it in config?
    if (hre.config) {
        console.log("HRE.config plugins:", hre.config.plugins);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
