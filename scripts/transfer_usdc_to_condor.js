const hre = require("hardhat");
const {
  NETWORKS,
  getDeployment,
  waitForTransaction,
  toTokenUnits,
  fromTokenUnits,
  cb58ToHex,
} = require("./utils/config");

/**
 * Transfer Mock USDC from Fuji to Condor
 * 
 * This script demonstrates how to transfer Mock USDC tokens from Fuji C-Chain
 * to Condor Chain using the ICTT bridge.
 * 
 * Usage:
 *   AMOUNT=100 RECIPIENT=0x... npx hardhat run scripts/transfer_usdc_to_condor.js --network fuji
 */

async function main() {
  console.log("\n🌉 Transfer Mock USDC: Fuji → Condor\n");

  // Get contract addresses
  const mockUSDCAddress = getDeployment("mockUSDC", "fuji");
  const tokenHomeAddress = getDeployment("usdcHome", "fuji");
  const tokenRemoteAddress = getDeployment("usdcRemote", "condor");

  if (!mockUSDCAddress || !tokenHomeAddress || !tokenRemoteAddress) {
    throw new Error(
      "Bridge contracts not deployed. Please run deployment scripts first.\n" +
      "Missing contracts:\n" +
      (!mockUSDCAddress ? "  - MockUSDC on Fuji\n" : "") +
      (!tokenHomeAddress ? "  - USDC Home on Fuji\n" : "") +
      (!tokenRemoteAddress ? "  - USDC Remote on Condor\n" : "")
    );
  }

  console.log("Contract Addresses:");
  console.log(`  MockUSDC (Fuji): ${mockUSDCAddress}`);
  console.log(`  TokenHome (Fuji): ${tokenHomeAddress}`);
  console.log(`  TokenRemote (Condor): ${tokenRemoteAddress}\n`);

  // Get signer
  const [signer] = await hre.ethers.getSigners();
  console.log(`Sender: ${signer.address}`);

  // Get amount and recipient from environment
  const amountHuman = process.env.AMOUNT || "100";
  const recipient = process.env.RECIPIENT || signer.address;
  const amount = toTokenUnits(amountHuman, 6);

  console.log(`Recipient: ${recipient}`);
  console.log(`Amount: ${amountHuman} mUSDC\n`);

  // Get MockUSDC contract
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress);

  // Check balance
  const balance = await mockUSDC.balanceOf(signer.address);
  console.log(`Your MockUSDC balance: ${fromTokenUnits(balance, 6)} mUSDC`);

  if (balance < amount) {
    console.log(`\n⚠️  Insufficient balance. Minting ${amountHuman} mUSDC...`);
    const mintTx = await mockUSDC.mint(signer.address, amount);
    await waitForTransaction(mintTx, "Minting MockUSDC");
  }

  console.log("\n⚠️  IMPORTANT: This transfer requires the ICTT bridge to be fully deployed.");
  console.log("📚 Please refer to docs/DEPLOYMENT.md for complete deployment instructions.\n");

  // Placeholder for bridge transfer
  /*
  // Step 1: Approve TokenHome to spend MockUSDC
  console.log("📝 Step 1: Approving TokenHome...");
  const tokenHome = await hre.ethers.getContractAt("ERC20TokenHome", tokenHomeAddress);
  
  const approveTx = await mockUSDC.approve(tokenHomeAddress, amount);
  await waitForTransaction(approveTx, "Approving TokenHome");

  // Step 2: Send tokens through bridge
  console.log("\n🌉 Step 2: Sending tokens through bridge...");
  
  const transferTx = await tokenHome.send(
    {
      destinationBlockchainID: cb58ToHex(NETWORKS.condor.blockchainId),
      destinationTokenTransferrerAddress: tokenRemoteAddress,
      recipient: recipient,
      amount: amount,
      primaryFee: 0,
      secondaryFee: 0,
      requiredGasLimit: 250000,
      multiHopFallback: recipient
    },
    { value: hre.ethers.parseEther("0.01") } // Fee for cross-chain message
  );

  await waitForTransaction(transferTx, "Cross-chain transfer");

  console.log("\n✅ Transfer initiated successfully!");
  console.log("\n⏳ The tokens should arrive on Condor Chain in a few minutes.");
  console.log("💡 You can check the bridged token balance on Condor at:");
  console.log(`   Token: ${tokenRemoteAddress}`);
  console.log(`   Recipient: ${recipient}\n`);
  */

  console.log("💡 To complete this transfer:");
  console.log("   1. Ensure ICTT contracts are deployed (see docs/DEPLOYMENT.md)");
  console.log("   2. Uncomment the transfer code in this script");
  console.log("   3. Re-run this script\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Transfer failed:", error);
    process.exit(1);
  });

