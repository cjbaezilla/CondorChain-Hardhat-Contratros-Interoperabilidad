const hre = require("hardhat");
const {
  NETWORKS,
  getDeployment,
  updateDeployment,
  displayDeployment,
  waitForTransaction,
  waitForTransactionWithTimeout,
  deployWithGasEstimation,
  cb58ToHex,
} = require("./utils/config");

/**
 * Deploy Condor Bridged Token Return Bridge
 * 
 * This script deploys the return path for bridged CONDOR tokens:
 * - ERC20TokenHome on Fuji C-Chain (for bridged CONDOR)
 * - Links to existing NativeTokenHome on Condor Chain
 * 
 * Flow: Bridged CONDOR (Fuji) → Native CONDOR (Condor)
 * 
 * Note: This is the return path for script 3. The NativeTokenHome
 * on Condor should already be deployed.
 */
async function main() {
  console.log("\n🌉 Starting Condor Bridged Token Return Bridge Deployment...\n");

  // Check if NativeTokenHome exists on Condor
  const condorNativeHomeAddress = getDeployment("condorNativeHome", "condor");
  
  if (condorNativeHomeAddress) {
    console.log(`✅ Found existing NativeTokenHome on Condor: ${condorNativeHomeAddress}\n`);
  } else {
    console.log("⚠️  NativeTokenHome not found on Condor. It should be deployed via script 3.\n");
  }

  // ===========================================================================
  // STEP 1: Deploy ERC20TokenHome on Fuji C-Chain
  // ===========================================================================
  console.log("📄 Step 1: Deploying ERC20TokenHome on Fuji C-Chain...\n");
  console.log("This will manage the bridged CONDOR tokens on Fuji for the return path.\n");

  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const fujiWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, fujiProvider);

  console.log(`Deployer address: ${fujiWallet.address}`);
  const fujiBalance = await fujiProvider.getBalance(fujiWallet.address);
  console.log(`Balance on Fuji: ${hre.ethers.formatEther(fujiBalance)} AVAX\n`);

  // Get the bridged CONDOR token address from script 3 deployment
  const wrappedCondorAddress = getDeployment("condorWrappedRemote", "fuji");
  
  if (!wrappedCondorAddress) {
    throw new Error("Bridged CONDOR token not found on Fuji. Deploy script 3 first.");
  }
  
  console.log(`✅ Found Bridged CONDOR token on Fuji: ${wrappedCondorAddress}\n`);

  const TokenHome = await hre.ethers.getContractFactory("ERC20TokenHome", fujiWallet);
  
  const tokenHome = await deployWithGasEstimation(
    TokenHome,
    [
      NETWORKS.fuji.teleporterRegistry,
      fujiWallet.address,
      1, // minTeleporterVersion
      wrappedCondorAddress,
      18
    ],
    hre,
    "ERC20TokenHome (Fuji) for Bridged CONDOR"
  );
  
  const tokenHomeAddress = await tokenHome.getAddress();
  
  updateDeployment("condorWrappedHome", tokenHomeAddress, "fuji", {
    wrappedTokenAddress: wrappedCondorAddress,
    nativeHomeChain: "condor",
    nativeHomeAddress: condorNativeHomeAddress
  });

  // ===========================================================================
  // STEP 2: Link with NativeTokenHome on Condor
  // ===========================================================================
  console.log("📄 Step 2: Linking with NativeTokenHome on Condor...\n");
  
  if (condorNativeHomeAddress && wrappedCondorAddress) {
    const fujiProvider2 = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
    const fujiWallet2 = new hre.ethers.Wallet(process.env.PRIVATE_KEY, fujiProvider2);
    
    // Get the ERC20TokenRemote (Bridged CONDOR on Fuji) deployed in script 3
    const tokenRemote = await hre.ethers.getContractAt(
      "ERC20TokenRemote",
      wrappedCondorAddress,
      fujiWallet2
    );
    
    // Register this TokenRemote with the new ERC20TokenHome
    const feeInfo = {
      feeTokenAddress: hre.ethers.ZeroAddress,
      amount: 0
    };
    
    const registerTx = await tokenRemote.registerWithHome(feeInfo);
    await waitForTransactionWithTimeout(registerTx, "Registering return path");
    
    console.log("⏳ Cross-chain registration initiated via Teleporter");
  } else {
    console.log("⚠️  NativeTokenHome or Bridged CONDOR address not found. Manual registration may be required.");
  }

  console.log("\n✅ Condor Bridged Return Bridge deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   ERC20TokenHome (Fuji): ${tokenHomeAddress}`);
  console.log(`   Bridged CONDOR Token: ${wrappedCondorAddress}`);
  console.log("\n💡 Next Steps:");
  console.log("   1. Bidirectional bridging is now enabled for CONDOR tokens");
  console.log("   2. Users can bridge Bridged CONDOR back to native CONDOR on Condor chain\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

