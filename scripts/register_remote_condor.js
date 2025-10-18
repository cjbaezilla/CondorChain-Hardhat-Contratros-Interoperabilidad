const hre = require("hardhat");
const {
  NETWORKS,
  getDeployment,
  waitForTransaction,
} = require("./utils/config");

/**
 * Register TokenRemote (Fuji) with NativeTokenHome (Condor)
 * 
 * This script completes the registration process by calling registerWithHome()
 * on the TokenRemote contract. This sends a Teleporter message to the TokenHome.
 * 
 * Note: The AWM Relayer must be running to deliver the cross-chain message.
 * 
 * Usage:
 *   npx hardhat run scripts/register_remote_condor.js --network fuji
 */

async function main() {
  console.log("\n📝 Registering TokenRemote with NativeTokenHome...\n");

  // Get contract addresses
  const nativeHomeAddress = getDeployment("condorNativeHome", "condor");
  const tokenRemoteAddress = getDeployment("condorWrappedRemote", "fuji");

  if (!nativeHomeAddress || !tokenRemoteAddress) {
    throw new Error(
      "Bridge contracts not deployed. Please run deployment scripts first."
    );
  }

  console.log("Contract Addresses:");
  console.log(`  NativeTokenHome (Condor): ${nativeHomeAddress}`);
  console.log(`  TokenRemote (Fuji): ${tokenRemoteAddress}\n`);

  // Connect to Fuji
  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const fujiWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, fujiProvider);

  console.log(`Deployer address: ${fujiWallet.address}`);
  const fujiBalance = await fujiProvider.getBalance(fujiWallet.address);
  console.log(`Balance on Fuji: ${hre.ethers.formatEther(fujiBalance)} AVAX\n`);

  // Get TokenRemote contract
  const tokenRemote = await hre.ethers.getContractAt("ERC20TokenRemote", tokenRemoteAddress, fujiWallet);

  // Register with home
  console.log("📤 Calling registerWithHome()...");
  
  const feeInfo = {
    feeTokenAddress: hre.ethers.ZeroAddress,
    amount: 0
  };

  const registerTx = await tokenRemote.registerWithHome(feeInfo);
  await waitForTransaction(registerTx, "Registration transaction");

  console.log("\n✅ Registration message sent!");
  console.log("\n⏳ Waiting for cross-chain registration to complete...");
  console.log("   Note: This requires the AWM Relayer to deliver the message from Fuji to Condor.");
  console.log("   The registration will complete when the message is delivered.");
  console.log("\n💡 You can check the registration status with:");
  console.log("   npx hardhat run scripts/check_registration.js --network condor\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Registration failed:", error);
    process.exit(1);
  });

