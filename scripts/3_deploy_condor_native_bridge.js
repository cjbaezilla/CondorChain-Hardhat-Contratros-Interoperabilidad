const hre = require("hardhat");
const {
  NETWORKS,
  updateDeployment,
  displayDeployment,
  waitForTransaction,
  waitForTransactionWithTimeout,
  deployWithGasEstimation,
  cb58ToHex,
} = require("./utils/config");

/**
 * Deploy Condor Native Token Bridge
 * 
 * This script deploys the ICTT bridge for Condor native token:
 * - NativeTokenHome on Condor Chain (locks/unlocks native CONDOR)
 * - ERC20TokenRemote on Fuji C-Chain (mints/burns bridged CONDOR)
 * 
 * Flow: Native CONDOR (Condor) → Bridged CONDOR (Fuji)
 */
async function main() {
  console.log("\n🌉 Starting Condor Native Token Bridge Deployment...\n");

  // ===========================================================================
  // STEP 1: Deploy NativeTokenHome on Condor Chain
  // ===========================================================================
  console.log("📄 Step 1: Deploying NativeTokenHome on Condor Chain...\n");

  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const condorWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, condorProvider);

  console.log(`Deployer address: ${condorWallet.address}`);
  const condorBalance = await condorProvider.getBalance(condorWallet.address);
  console.log(`Balance on Condor: ${hre.ethers.formatEther(condorBalance)} Native Token\n`);

  if (condorBalance === 0n) {
    throw new Error("Deployer has no native tokens on Condor Chain. Please fund the account first.");
  }

  // Deploy WrappedNativeToken first
  console.log("Deploying WrappedNativeToken for Condor...\n");
  const WrappedNativeToken = await hre.ethers.getContractFactory("WrappedNativeToken", condorWallet);
  
  const wrappedToken = await deployWithGasEstimation(
    WrappedNativeToken,
    ["CONDOR"],
    hre,
    "WrappedNativeToken (Condor)"
  );
  
  const wrappedTokenAddress = await wrappedToken.getAddress();
  
  updateDeployment("condorWrappedToken", wrappedTokenAddress, "condor", {
    type: "WrappedNativeToken",
    symbol: "CONDOR.b"
  });

  // Deploy NativeTokenHome
  const NativeTokenHome = await hre.ethers.getContractFactory("NativeTokenHome", condorWallet);
  
  const nativeTokenHome = await deployWithGasEstimation(
    NativeTokenHome,
    [
      NETWORKS.condor.teleporterRegistry,
      condorWallet.address,
      1, // minTeleporterVersion
      wrappedTokenAddress
    ],
    hre,
    "NativeTokenHome (Condor)"
  );
  
  const nativeTokenHomeAddress = await nativeTokenHome.getAddress();
  
  updateDeployment("condorNativeHome", nativeTokenHomeAddress, "condor", {
    type: "NativeTokenHome",
    wrappedTokenAddress: wrappedTokenAddress,
    teleporterRegistry: NETWORKS.condor.teleporterRegistry
  });

  // ===========================================================================
  // STEP 2: Deploy ERC20TokenRemote on Fuji C-Chain
  // ===========================================================================
  console.log("📄 Step 2: Deploying ERC20TokenRemote on Fuji C-Chain...\n");

  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const fujiWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, fujiProvider);

  console.log(`Deployer address: ${fujiWallet.address}`);
  const fujiBalance = await fujiProvider.getBalance(fujiWallet.address);
  console.log(`Balance on Fuji: ${hre.ethers.formatEther(fujiBalance)} AVAX\n`);

  const TokenRemote = await hre.ethers.getContractFactory("ERC20TokenRemote", fujiWallet);
  
  const settings = {
    teleporterRegistryAddress: NETWORKS.fuji.teleporterRegistry,
    teleporterManager: fujiWallet.address,
    minTeleporterVersion: 1,
    tokenHomeBlockchainID: cb58ToHex(NETWORKS.condor.blockchainId),
    tokenHomeAddress: nativeTokenHomeAddress,
    tokenHomeDecimals: 18
  };
  
  const tokenRemote = await deployWithGasEstimation(
    TokenRemote,
    [
      settings,
      "Bridged Condor",
      "CONDOR.b",
      18
    ],
    hre,
    "ERC20TokenRemote (Fuji)"
  );
  
  const tokenRemoteAddress = await tokenRemote.getAddress();
  
  updateDeployment("condorWrappedRemote", tokenRemoteAddress, "fuji", {
    homeChain: "condor",
    homeAddress: nativeTokenHomeAddress,
    name: "Bridged Condor",
    symbol: "CONDOR.b",
    decimals: "18"
  });

  // ===========================================================================
  // STEP 3: Register Remote Token with Home Contract
  // ===========================================================================
  console.log("📄 Step 3: Register Remote Token with Home Contract...\n");
  
  // The registration is done by calling registerWithHome() on the TokenRemote
  // which sends a Teleporter message to the TokenHome
  const feeInfo = {
    feeTokenAddress: hre.ethers.ZeroAddress, // Using native token for fee (no fee in this case)
    amount: 0 // No fee for registration
  };
  
  const registerTx = await tokenRemote.registerWithHome(feeInfo);
  await waitForTransactionWithTimeout(registerTx, "Registering remote token with home");
  
  console.log("⏳ Waiting for cross-chain registration to complete...");
  console.log("   Note: This requires Teleporter to relay the message from Fuji to Condor");
  console.log("   The registration will complete when the message is delivered");

  console.log("\n✅ Condor Native Bridge deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   WrappedNativeToken (Condor): ${wrappedTokenAddress}`);
  console.log(`   NativeTokenHome (Condor): ${nativeTokenHomeAddress}`);
  console.log(`   ERC20TokenRemote (Fuji): ${tokenRemoteAddress}`);
  console.log("\n💡 Next Steps:");
  console.log("   1. You can now bridge native CONDOR tokens to Fuji as Bridged CONDOR");
  console.log("   2. Consider deploying the return path (script 5) for bidirectional bridging\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

