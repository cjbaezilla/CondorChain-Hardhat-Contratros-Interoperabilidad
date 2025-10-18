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
 * Transfer Bridged Mock USDC from Condor back to Fuji
 * 
 * This script demonstrates how to transfer bridged Mock USDC tokens from
 * Condor Chain back to Fuji C-Chain using the ICTT bridge.
 * 
 * Usage:
 *   AMOUNT=100 RECIPIENT=0x... npx hardhat run scripts/transfer_usdc_to_fuji.js --network condor
 */

async function main() {
  console.log("\n🌉 Transfer Bridged Mock USDC: Condor → Fuji\n");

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

  // Connect to Condor
  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const condorWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, condorProvider);

  console.log(`Sender: ${condorWallet.address}`);

  // Get amount and recipient from environment
  const amountHuman = process.env.AMOUNT || "100";
  const recipient = process.env.RECIPIENT || condorWallet.address;
  const amount = toTokenUnits(amountHuman, 6);

  console.log(`Recipient (on Fuji): ${recipient}`);
  console.log(`Amount: ${amountHuman} mUSDC.b\n`);

  console.log("\n⚠️  IMPORTANT: This transfer requires the ICTT bridge to be fully deployed.");
  console.log("📚 Please refer to docs/DEPLOYMENT.md for complete deployment instructions.\n");

  // Placeholder for bridge transfer
  /*
  // Get bridged token contract
  const wrappedToken = await hre.ethers.getContractAt(
    "ERC20TokenRemote",
    tokenRemoteAddress,
    condorWallet
  );

  // Check balance
  const balance = await wrappedToken.balanceOf(condorWallet.address);
  console.log(`Your Bridged MockUSDC balance: ${fromTokenUnits(balance, 6)} mUSDC.b`);

  if (balance < amount) {
    throw new Error(
      `Insufficient bridged token balance. You need ${amountHuman} mUSDC.b but have ${fromTokenUnits(balance, 6)} mUSDC.b.\n` +
      "Transfer tokens from Fuji to Condor first using: npm run transfer:usdc-to-condor"
    );
  }

  // Send tokens back through bridge
  console.log("\n🌉 Sending bridged tokens back through bridge...");
  
  const transferTx = await wrappedToken.send(
    {
      destinationBlockchainID: cb58ToHex(NETWORKS.fuji.blockchainId),
      destinationTokenTransferrerAddress: tokenHomeAddress,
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
  console.log("\n⏳ The tokens should be unlocked on Fuji C-Chain in a few minutes.");
  console.log("💡 You can check the MockUSDC balance on Fuji at:");
  console.log(`   Token: ${mockUSDCAddress}`);
  console.log(`   Recipient: ${recipient}\n`);
  */

  console.log("💡 To complete this transfer:");
  console.log("   1. Ensure ICTT contracts are deployed (see docs/DEPLOYMENT.md)");
  console.log("   2. Ensure you have bridged MockUSDC on Condor (transfer from Fuji first)");
  console.log("   3. Uncomment the transfer code in this script");
  console.log("   4. Re-run this script\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Transfer failed:", error);
    process.exit(1);
  });

