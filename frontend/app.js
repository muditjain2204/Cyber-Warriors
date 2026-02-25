const registerForm = document.getElementById('registerForm');
const proofForm = document.getElementById('proofForm');
const loading = document.getElementById('loading');
const step2 = document.getElementById('step2');

// --- Configuration ---
const KYC_REGISTRY_ADDRESS = "0x04519BD6243D64F57476505Ef965F55C5Ea09587"; // Amoy Testnet (Cyber Warriors)
// Check if /abi/KYCRegistry.json is served correctly. 
// If not, we might need to hardcode ABI or ensure backend serves it.
const ABI_URL = "/abi/KYCRegistry.json";

let provider;
let signer;
let kycContract;

async function initWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            provider = new ethers.BrowserProvider(window.ethereum);
            signer = await provider.getSigner();

            const network = await provider.getNetwork();
            if (network.chainId !== 80002n) { // Polygon Amoy Testnet
                alert("Please switch to Polygon Amoy Testnet (Chain ID 80002)");
            }

            // Load Contract
            const res = await fetch(ABI_URL);
            const artifact = await res.json();
            kycContract = new ethers.Contract(KYC_REGISTRY_ADDRESS, artifact.abi, signer);

            console.log("Wallet connected:", await signer.getAddress());
            document.getElementById('walletStatus').textContent = "✅ Wallet Connected";
            document.getElementById('walletStatus').onclick = null; // Disable click once connected
        } catch (err) {
            console.error(err);
            alert("Failed to connect wallet: " + err.message);
        }
    } else {
        console.error("MetaMask not found immediately.");
        alert("MetaMask not detected. If you have it installed, please refresh the page or check your browser extensions.");
    }
}

// Check for wallet on load, but don't auto-connect (user privacy)
window.addEventListener('load', () => {
    if (typeof window.ethereum !== 'undefined') {
        console.log("MetaMask is installed!");
    } else {
        console.log("MetaMask not detected yet.");
        // Sometimes extensions take a moment to inject
        setTimeout(() => {
            if (typeof window.ethereum !== 'undefined') {
                console.log("MetaMask detected after delay.");
            }
        }, 1000);
    }
});

// --- Register ---
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const age = parseInt(document.getElementById('age').value);
    const nationality = document.getElementById('nationality').value;

    try {
        const res = await fetch('/api/issuer/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, age, nationality })
        });
        const data = await res.json();

        if (res.ok) {
            document.getElementById('registerResult').classList.remove('hidden');
            document.getElementById('userSecret').textContent = data.secret;
            document.getElementById('userIdHash').textContent = data.identityHash;

            // Auto-fill step 2 for convenience
            document.getElementById('inputSecret').value = data.secret;
            document.getElementById('inputIdentityHash').value = data.identityHash;

            document.getElementById('moveToProve').onclick = () => {
                step2.classList.remove('hidden');
                step2.scrollIntoView({ behavior: 'smooth' });
                // Prompt to connect wallet if not already
                if (!signer) {
                    initWallet();
                }
            };
        } else {
            alert('Error: ' + data.error);
        }
    } catch (err) {
        console.error(err);
        alert('Registration failed');
    }
});

// --- Prove & Verify ---
proofForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const secret = document.getElementById('inputSecret').value;
    const identityHash = document.getElementById('inputIdentityHash').value;

    if (!signer || !kycContract) {
        await initWallet();
        if (!signer) return;
    }

    loading.classList.remove('hidden');
    document.getElementById('verificationResult').classList.add('hidden');

    try {
        // 1. Generate Proof (Client Side)
        const start = Date.now();
        console.log("Generating proof...");
        const { proof, publicSignals } = await snarkjs.groth16.fullProve(
            { secret, identityHash },
            "/artifacts/kyc_js/kyc.wasm",
            "/artifacts/kyc_final.zkey"
        );
        const timeTaken = ((Date.now() - start) / 1000).toFixed(2);
        console.log(`Proof generated in ${timeTaken}s`);

        // 2. Submit to Blockchain (On-Chain Verification)
        console.log("Submitting to blockchain...");

        // Prepare calldata for Solidity
        // snarkjs returns proof.pi_a, pi_b, pi_c
        // Solidity wrapper might expect different format depending on snarkjs version templates
        // The generated Verifier.sol takes (a, b, c, input)
        // a = [pi_a[0], pi_a[1]]
        // b = [[pi_b[0][1], pi_b[0][0]], [pi_b[1][1], pi_b[1][0]]] (Note the swap!)
        // c = [pi_c[0], pi_c[1]]
        // input = publicSignals

        // Helper to format proof
        const calldata = await snarkjs.groth16.exportSolidityCallData(proof, publicSignals);
        // calldata is a string "0x..., 0x..., ..." 
        // We need to parse it or pass arguments manually.
        // Ethers expects arrays.

        // Let's parse the string into arrays if possible, or construct manually.
        // Manual construction is safer with Ethers.

        const pA = [proof.pi_a[0], proof.pi_a[1]];
        const pB = [[proof.pi_b[0][1], proof.pi_b[0][0]], [proof.pi_b[1][1], proof.pi_b[1][0]]];
        const pC = [proof.pi_c[0], proof.pi_c[1]];
        const pub = publicSignals;

        const tx = await kycContract.registerIdentity(pA, pB, pC, pub);
        console.log("Transaction sent:", tx.hash);

        const receipt = await tx.wait();
        console.log("Transaction confirmed:", receipt);

        loading.classList.add('hidden');
        const resBox = document.getElementById('verificationResult');
        resBox.classList.remove('hidden');

        const title = document.getElementById('verifyTitle');
        const msg = document.getElementById('verifyMessage');

        title.textContent = "✅ Verified On-Chain!";
        title.style.color = "#4ade80";
        msg.innerHTML = `Transaction Hash: <a href="#" onclick="alert('${tx.hash}')">${tx.hash.slice(0, 10)}...</a><br>You are now a verified identity.`;

        document.getElementById('proofDetails').textContent = `Proof generated in ${timeTaken}s\nCommitment: ${publicSignals[0].slice(0, 20)}...`;

    } catch (err) {
        console.error(err);
        loading.classList.add('hidden');
        alert('Verification failed: ' + (err.reason || err.message));
    }
});

// --- Service Provider Demo ---
const serviceSection = document.getElementById('step3');
const checkStatusBtn = document.getElementById('checkStatusBtn');
const serviceResult = document.getElementById('serviceResult');
const serviceStatusTitle = document.getElementById('serviceStatusTitle');
const serviceStatusMessage = document.getElementById('serviceStatusMessage');

if (document.getElementById('moveToService')) {
    document.getElementById('moveToService').onclick = () => {
        serviceSection.classList.remove('hidden');
        serviceSection.scrollIntoView({ behavior: 'smooth' });
    };
}

checkStatusBtn.addEventListener('click', async () => {
    if (!signer || !kycContract) {
        await initWallet();
        if (!signer) return;
    }

    try {
        const userAddress = await signer.getAddress();
        console.log("Checking status for:", userAddress);

        // Call Smart Contract
        const isVerified = await kycContract.isVerified(userAddress);
        console.log("Is Verified?", isVerified);

        serviceResult.classList.remove('hidden');
        if (isVerified) {
            serviceStatusTitle.textContent = "✅ Access Granted";
            serviceStatusTitle.style.color = "#4ade80";
            serviceStatusMessage.textContent = "The blockchain confirms you are a verified individual. Welcome to CryptoBank!";
        } else {
            serviceStatusTitle.textContent = "❌ Access Denied";
            serviceStatusTitle.style.color = "#ef4444";
            serviceStatusMessage.textContent = "Your wallet address is NOT verified in the registry.";
        }

    } catch (err) {
        console.error(err);
        alert("Failed to check status: " + err.message);
    }
});

// Add wallet status element dynamically
const walletStatus = document.createElement('div');
walletStatus.id = 'walletStatus';
walletStatus.style.position = 'fixed';
walletStatus.style.top = '10px';
walletStatus.style.right = '10px';
walletStatus.style.background = '#333';
walletStatus.style.padding = '8px 16px';
walletStatus.style.borderRadius = '20px';
walletStatus.style.fontSize = '14px';
walletStatus.textContent = '🔌 Connect Wallet';
walletStatus.style.cursor = 'pointer';
walletStatus.onclick = initWallet;
document.body.appendChild(walletStatus);

// --- Fix Connection Logic ---
const fixBtn = document.getElementById('fixConnectionBtn');
if (fixBtn) {
    fixBtn.onclick = async () => {
        if (typeof window.ethereum === 'undefined') {
            alert("MetaMask not found!");
            return;
        }
        try {
            await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [{
                    chainId: '0x13882', // 80002
                    chainName: 'Polygon Amoy (Alchemy)',
                    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
                    rpcUrls: ['https://polygon-amoy.g.alchemy.com/v2/kbLeagHVnG6H_Y5UqZIff'],
                    blockExplorerUrls: ['https://amoy.polygonscan.com/']
                }]
            });
            alert("✅ Switched to high-speed connection! Page will refresh.");
            window.location.reload();
        } catch (err) {
            console.error(err);
            alert("Failed to switch: " + err.message);
        }
    };
}

