const hre = require("hardhat");
const {
  NETWORKS,
  getDeployment,
  cb58ToHex,
} = require("./utils/config");

/**
 * Check if TokenRemote is registered with TokenHome
 */

async function main() {
  console.log("\n🔍 Checking Bridge Registration Status...\n");

  // Get contract addresses
  const nativeHomeAddress = getDeployment("condorNativeHome", "condor");
  const tokenRemoteAddress = getDeployment("condorWrappedRemote", "fuji");

  console.log("Contract Addresses:");
  console.log(`  NativeTokenHome (Condor): ${nativeHomeAddress}`);
  console.log(`  TokenRemote (Fuji): ${tokenRemoteAddress}\n`);

  // Connect to Condor
  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const condorWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, condorProvider);

  // Get NativeTokenHome contract
  const nativeTokenHome = await hre.ethers.getContractAt("NativeTokenHome", nativeHomeAddress, condorWallet);

  // Check if remote is registered
  const fujiBlockchainId = cb58ToHex(NETWORKS.fuji.blockchainId);
  
  try {
    const remoteSettings = await nativeTokenHome.getRemoteTokenTransferrerSettings(
      fujiBlockchainId,
      tokenRemoteAddress
    );
    
    console.log("Registration Status:");
    console.log(`  Registered: ${remoteSettings.registered}`);
    console.log(`  Collateral Needed: ${hre.ethers.formatEther(remoteSettings.collateralNeeded)} CONDOR`);
    console.log(`  Token Multiplier: ${remoteSettings.tokenMultiplier}`);
    console.log(`  Multiply On Remote: ${remoteSettings.multiplyOnRemote}\n`);

    if (!remoteSettings.registered) {
      console.log("⚠️  TokenRemote is NOT registered with TokenHome!");
      console.log("💡 You need to complete the registration process.");
      console.log("   This should have been done during deployment (Step 3 of script 3).\n");
    } else if (remoteSettings.collateralNeeded > 0n) {
      console.log("⚠️  TokenRemote is registered but needs collateral!");
      console.log(`   Required: ${hre.ethers.formatEther(remoteSettings.collateralNeeded)} CONDOR`);
      console.log("💡 You need to add collateral before transfers can work.\n");
    } else {
      console.log("✅ TokenRemote is properly registered and fully collateralized!\n");
    }
  } catch (error) {
    console.error("❌ Error checking registration:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Check failed:", error);
    process.exit(1);
  });

