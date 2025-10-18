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
 * Deploy AVAX Native Token Bridge
 * 
 * This script deploys the ICTT bridge for AVAX native token:
 * - NativeTokenHome on Fuji C-Chain (locks/unlocks native AVAX)
 * - ERC20TokenRemote on Condor Chain (mints/burns bridged AVAX)
 * 
 * Flow: Native AVAX (Fuji) → Bridged AVAX (Condor)
 */
async function main() {
  console.log("\n🌉 Starting AVAX Native Token Bridge Deployment...\n");

  // ===========================================================================
  // STEP 1: Deploy NativeTokenHome on Fuji C-Chain
  // ===========================================================================
  console.log("📄 Step 1: Deploying NativeTokenHome on Fuji C-Chain...\n");

  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const fujiWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, fujiProvider);

  console.log(`Deployer address: ${fujiWallet.address}`);
  const fujiBalance = await fujiProvider.getBalance(fujiWallet.address);
  console.log(`Balance on Fuji: ${hre.ethers.formatEther(fujiBalance)} AVAX\n`);

  if (fujiBalance === 0n) {
    throw new Error("Deployer has no AVAX on Fuji C-Chain. Please fund the account first.");
  }

  // Deploy WrappedNativeToken first
  console.log("Deploying WrappedNativeToken for AVAX...\n");
  const WrappedNativeToken = await hre.ethers.getContractFactory("WrappedNativeToken", fujiWallet);
  
  const wrappedToken = await deployWithGasEstimation(
    WrappedNativeToken,
    ["AVAX"],
    hre,
    "WrappedNativeToken (Fuji)"
  );
  
  const wrappedTokenAddress = await wrappedToken.getAddress();
  
  updateDeployment("avaxWrappedToken", wrappedTokenAddress, "fuji", {
    type: "WrappedNativeToken",
    symbol: "AVAX.b"
  });

  // Deploy NativeTokenHome
  const NativeTokenHome = await hre.ethers.getContractFactory("NativeTokenHome", fujiWallet);
  
  const nativeTokenHome = await deployWithGasEstimation(
    NativeTokenHome,
    [
      NETWORKS.fuji.teleporterRegistry,
      fujiWallet.address,
      1, // minTeleporterVersion
      wrappedTokenAddress
    ],
    hre,
    "NativeTokenHome (Fuji)"
  );
  
  const nativeTokenHomeAddress = await nativeTokenHome.getAddress();
  
  updateDeployment("avaxNativeHome", nativeTokenHomeAddress, "fuji", {
    type: "NativeTokenHome",
    wrappedTokenAddress: wrappedTokenAddress,
    teleporterRegistry: NETWORKS.fuji.teleporterRegistry
  });

  // ===========================================================================
  // STEP 2: Deploy ERC20TokenRemote on Condor Chain
  // ===========================================================================
  console.log("📄 Step 2: Deploying ERC20TokenRemote on Condor Chain...\n");

  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const condorWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, condorProvider);

  console.log(`Deployer address: ${condorWallet.address}`);
  const condorBalance = await condorProvider.getBalance(condorWallet.address);
  console.log(`Balance on Condor: ${hre.ethers.formatEther(condorBalance)} Native Token\n`);

  const TokenRemote = await hre.ethers.getContractFactory("ERC20TokenRemote", condorWallet);
  
  const settings = {
    teleporterRegistryAddress: NETWORKS.condor.teleporterRegistry,
    teleporterManager: condorWallet.address,
    minTeleporterVersion: 1,
    tokenHomeBlockchainID: cb58ToHex(NETWORKS.fuji.blockchainId),
    tokenHomeAddress: nativeTokenHomeAddress,
    tokenHomeDecimals: 18
  };
  
  const tokenRemote = await deployWithGasEstimation(
    TokenRemote,
    [
      settings,
      "Bridged AVAX",
      "AVAX.b",
      18
    ],
    hre,
    "ERC20TokenRemote (Condor)"
  );
  
  const tokenRemoteAddress = await tokenRemote.getAddress();
  
  updateDeployment("avaxWrappedRemote", tokenRemoteAddress, "condor", {
    homeChain: "fuji",
    homeAddress: nativeTokenHomeAddress,
    name: "Bridged AVAX",
    symbol: "AVAX.b",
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
  console.log("   Note: This requires Teleporter to relay the message from Condor to Fuji");
  console.log("   The registration will complete when the message is delivered");

  console.log("\n✅ AVAX Native Bridge deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   WrappedNativeToken (Fuji): ${wrappedTokenAddress}`);
  console.log(`   NativeTokenHome (Fuji): ${nativeTokenHomeAddress}`);
  console.log(`   ERC20TokenRemote (Condor): ${tokenRemoteAddress}`);
  console.log("\n💡 Next Steps:");
  console.log("   1. You can now bridge native AVAX to Condor as Bridged AVAX");
  console.log("   2. Consider deploying the return path (script 6) for bidirectional bridging\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

