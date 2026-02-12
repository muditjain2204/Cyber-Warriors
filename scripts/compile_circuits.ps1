# Compile ZK Circuit and Generate Keys
# Run from project root

$CircuitName = "kyc"
$BuildDir = "build"
$PtauFile = "powersOfTau28_hez_final_12.ptau"

# Ensure build directory exists
if (-not (Test-Path $BuildDir)) {
    New-Item -ItemType Directory -Path $BuildDir | Out-Null
}

Write-Host "1. Compiling Circuit..."
# Use -l flag to point to backend node_modules where circomlib is installed
./circom.exe circuits/$CircuitName.circom --r1cs --wasm --sym --output $BuildDir -l backend/node_modules

if (-not (Test-Path "$BuildDir/$CircuitName.r1cs")) {
    Write-Host "Error: Compilation failed." -ForegroundColor Red
    exit 1
}

Write-Host "2. Checking Powers of Tau..."
if (-not (Test-Path $PtauFile)) {
    Write-Host "Generating Powers of Tau (local)..."
    # Generate Phase 1
    npx snarkjs powersoftau new bn128 12 pot12_0000.ptau -v
    npx snarkjs powersoftau contribute pot12_0000.ptau pot12_0001.ptau --name="FirstContribution" -v -e="random text"
    npx snarkjs powersoftau prepare phase2 pot12_0001.ptau $PtauFile -v
    # Clean up intermediate
    Remove-Item pot12_0000.ptau, pot12_0001.ptau
}

Write-Host "3. Groth16 Setup..."
# Generate zkey (Phase 2)
npx snarkjs groth16 setup $BuildDir/$CircuitName.r1cs $PtauFile $BuildDir/"$CircuitName"_0000.zkey

# Contribute to phase 2 ceremony
Write-Host "4. Contributing to Phase 2..."
# Automatic contribution with random entropy
npx snarkjs zkey contribute $BuildDir/"$CircuitName"_0000.zkey $BuildDir/"$CircuitName"_final.zkey --name="FirstContribution" -v -e="random text"

Write-Host "5. Exporting Verification Key..."
npx snarkjs zkey export verificationkey $BuildDir/"$CircuitName"_final.zkey $BuildDir/verification_key.json

Write-Host "Done! Artifacts in $BuildDir/" -ForegroundColor Green
