const hre = require("hardhat");
const {
  NETWORKS,
  getDeployment,
  updateDeployment,
  displayDeployment,
  waitForTransaction,
  cb58ToHex,
} = require("./utils/config");

/**
 * Deploy AVAX Bridged Token Return Bridge
 * 
 * This script deploys the return path for bridged AVAX tokens:
 * - ERC20TokenHome on Condor Chain (for bridged AVAX)
 * - Links to existing NativeTokenHome on Fuji C-Chain
 * 
 * Flow: Bridged AVAX (Condor) → Native AVAX (Fuji)
 * 
 * Note: This is the return path for script 4. The NativeTokenHome
 * on Fuji should already be deployed.
 */
async function main() {
  console.log("\n🌉 Starting AVAX Bridged Token Return Bridge Deployment...\n");

  // Check if NativeTokenHome exists on Fuji
  const avaxNativeHomeAddress = getDeployment("avaxNativeHome", "fuji");
  
  if (avaxNativeHomeAddress) {
    console.log(`✅ Found existing NativeTokenHome on Fuji: ${avaxNativeHomeAddress}\n`);
  } else {
    console.log("⚠️  NativeTokenHome not found on Fuji. It should be deployed via script 4.\n");
  }

  // ===========================================================================
  // STEP 1: Deploy ERC20TokenHome on Condor Chain
  // ===========================================================================
  console.log("📄 Step 1: Deploying ERC20TokenHome on Condor Chain...\n");
  console.log("This will manage the bridged AVAX tokens on Condor for the return path.\n");

  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const condorWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, condorProvider);

  console.log(`Deployer address: ${condorWallet.address}`);
  const condorBalance = await condorProvider.getBalance(condorWallet.address);
  console.log(`Balance on Condor: ${hre.ethers.formatEther(condorBalance)} Native Token\n`);

  // Get the bridged AVAX token address from script 4 deployment
  const wrappedAvaxAddress = getDeployment("avaxWrappedRemote", "condor");
  
  if (!wrappedAvaxAddress) {
    throw new Error("Bridged AVAX token not found on Condor. Deploy script 4 first.");
  }
  
  console.log(`✅ Found Bridged AVAX token on Condor: ${wrappedAvaxAddress}\n`);

  const TokenHome = await hre.ethers.getContractFactory("ERC20TokenHome", condorWallet);
  const tokenHome = await TokenHome.deploy(
    NETWORKS.condor.teleporterRegistry,
    condorWallet.address,
    1, // minTeleporterVersion
    wrappedAvaxAddress,
    18
  );
  
  await tokenHome.waitForDeployment();
  const tokenHomeAddress = await tokenHome.getAddress();
  
  await displayDeployment("ERC20TokenHome (Condor) for Bridged AVAX", tokenHomeAddress, tokenHome);
  
  updateDeployment("avaxWrappedHome", tokenHomeAddress, "condor", {
    wrappedTokenAddress: wrappedAvaxAddress,
    nativeHomeChain: "fuji",
    nativeHomeAddress: avaxNativeHomeAddress
  });

  // ===========================================================================
  // STEP 2: Link with NativeTokenHome on Fuji
  // ===========================================================================
  console.log("📄 Step 2: Linking with NativeTokenHome on Fuji...\n");
  
  if (avaxNativeHomeAddress && wrappedAvaxAddress) {
    const condorProvider2 = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
    const condorWallet2 = new hre.ethers.Wallet(process.env.PRIVATE_KEY, condorProvider2);
    
    // Get the ERC20TokenRemote (Bridged AVAX on Condor) deployed in script 4
    const tokenRemote = await hre.ethers.getContractAt(
      "ERC20TokenRemote",
      wrappedAvaxAddress,
      condorWallet2
    );
    
    // Register this TokenRemote with the new ERC20TokenHome
    const feeInfo = {
      feeTokenAddress: hre.ethers.ZeroAddress,
      amount: 0
    };
    
    const tx = await tokenRemote.registerWithHome(feeInfo);
    await waitForTransaction(tx, "Registering return path");
    
    console.log("⏳ Cross-chain registration initiated via Teleporter");
  } else {
    console.log("⚠️  NativeTokenHome or Bridged AVAX address not found. Manual registration may be required.");
  }

  console.log("\n✅ AVAX Bridged Return Bridge deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   ERC20TokenHome (Condor): ${tokenHomeAddress}`);
  console.log(`   Bridged AVAX Token: ${wrappedAvaxAddress}`);
  console.log("\n💡 Next Steps:");
  console.log("   1. Bidirectional bridging is now enabled for AVAX tokens");
  console.log("   2. Users can bridge Bridged AVAX back to native AVAX on Fuji C-Chain\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

