const hre = require("hardhat");
const {
  NETWORKS,
  getDeployment,
  waitForTransaction,
  cb58ToHex,
} = require("./utils/config");

/**
 * Transfer Native CONDOR from Condor to Fuji C-Chain
 * 
 * This script demonstrates how to transfer native CONDOR tokens from Condor Chain
 * to Fuji C-Chain using the ICTT bridge.
 * 
 * Usage:
 *   AMOUNT=1 RECIPIENT=0x... npx hardhat run scripts/transfer_condor_to_fuji.js --network condor
 */

async function main() {
  console.log("\n🌉 Transfer Native CONDOR: Condor → Fuji\n");

  // Get contract addresses
  const nativeHomeAddress = getDeployment("condorNativeHome", "condor");
  const tokenRemoteAddress = getDeployment("condorWrappedRemote", "fuji");

  if (!nativeHomeAddress || !tokenRemoteAddress) {
    throw new Error(
      "Bridge contracts not deployed. Please run deployment scripts first.\n" +
      "Missing contracts:\n" +
      (!nativeHomeAddress ? "  - NativeTokenHome on Condor\n" : "") +
      (!tokenRemoteAddress ? "  - TokenRemote on Fuji\n" : "")
    );
  }

  console.log("Contract Addresses:");
  console.log(`  NativeTokenHome (Condor): ${nativeHomeAddress}`);
  console.log(`  TokenRemote (Fuji): ${tokenRemoteAddress}\n`);

  // Get signer
  const [signer] = await hre.ethers.getSigners();
  console.log(`Sender: ${signer.address}`);

  // Get amount and recipient from environment
  const amountHuman = process.env.AMOUNT || "0.1";
  const recipient = process.env.RECIPIENT || signer.address;
  const amount = hre.ethers.parseEther(amountHuman);

  console.log(`Recipient (on Fuji): ${recipient}`);
  console.log(`Amount: ${amountHuman} CONDOR\n`);

  // Check balance
  const balance = await hre.ethers.provider.getBalance(signer.address);
  console.log(`Your Native CONDOR balance: ${hre.ethers.formatEther(balance)} CONDOR`);

  if (balance < amount) {
    throw new Error(
      `Insufficient balance. You need ${amountHuman} CONDOR but have ${hre.ethers.formatEther(balance)} CONDOR.`
    );
  }

  // Get NativeTokenHome contract
  const nativeTokenHome = await hre.ethers.getContractAt("NativeTokenHome", nativeHomeAddress);

  console.log("\n🌉 Sending native CONDOR through bridge...");

  // Additional fee for cross-chain message (0.01 CONDOR)
  const messageFee = hre.ethers.parseEther("0.01");
  const totalValue = amount + messageFee;

  console.log(`  Amount to bridge: ${amountHuman} CONDOR`);
  console.log(`  Cross-chain message fee: ${hre.ethers.formatEther(messageFee)} CONDOR`);
  console.log(`  Total: ${hre.ethers.formatEther(totalValue)} CONDOR\n`);

  const transferTx = await nativeTokenHome.send(
    {
      destinationBlockchainID: cb58ToHex(NETWORKS.fuji.blockchainId),
      destinationTokenTransferrerAddress: tokenRemoteAddress,
      recipient: recipient,
      primaryFeeTokenAddress: hre.ethers.ZeroAddress,
      primaryFee: 0,
      secondaryFee: 0,
      requiredGasLimit: 250000,
      multiHopFallback: hre.ethers.ZeroAddress
    },
    { value: totalValue }
  );

  await waitForTransaction(transferTx, "Cross-chain transfer");

  console.log("\n✅ Transfer initiated successfully!");
  console.log("\n⏳ The tokens should arrive on Fuji C-Chain in a few minutes.");
  console.log("💡 You can check the bridged token balance on Fuji at:");
  console.log(`   Token: ${tokenRemoteAddress}`);
  console.log(`   Recipient: ${recipient}\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Transfer failed:", error);
    process.exit(1);
  });

