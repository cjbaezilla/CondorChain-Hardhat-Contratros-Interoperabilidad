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
 * Deploy CONDOR → Echo Bridge
 * 
 * This script deploys the ICTT bridge for CONDOR native token to Echo:
 * - Uses existing NativeTokenHome on Condor Chain
 * - Deploys ERC20TokenRemote on Echo (mints/burns bridged CONDOR)
 * 
 * Flow: Native CONDOR (Condor) → Bridged CONDOR (Echo)
 */
async function main() {
  console.log("\n🌉 Starting CONDOR → Echo Bridge Deployment...\n");

  // Check if NativeTokenHome exists on Condor
  const condorNativeHomeAddress = getDeployment("condorNativeHome", "condor");
  
  if (!condorNativeHomeAddress) {
    throw new Error(
      "NativeTokenHome not found on Condor. Please deploy it first using script 3:\n" +
      "npm run deploy:condor-bridge"
    );
  }

  console.log(`✅ Found NativeTokenHome on Condor: ${condorNativeHomeAddress}\n`);

  // ===========================================================================
  // STEP 1: Deploy ERC20TokenRemote on Echo
  // ===========================================================================
  console.log("📄 Step 1: Deploying ERC20TokenRemote on Echo...\n");

  const echoProvider = new hre.ethers.JsonRpcProvider(NETWORKS.echo.rpcUrl);
  const echoWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, echoProvider);

  console.log(`Deployer address: ${echoWallet.address}`);
  const echoBalance = await echoProvider.getBalance(echoWallet.address);
  console.log(`Balance on Echo: ${hre.ethers.formatEther(echoBalance)} Native Token\n`);

  if (echoBalance === 0n) {
    throw new Error("Deployer has no native tokens on Echo. Please fund the account first.");
  }

  const TokenRemote = await hre.ethers.getContractFactory("ERC20TokenRemote", echoWallet);
  
  const settings = {
    teleporterRegistryAddress: NETWORKS.echo.teleporterRegistry,
    teleporterManager: echoWallet.address,
    minTeleporterVersion: 1,
    tokenHomeBlockchainID: cb58ToHex(NETWORKS.condor.blockchainId),
    tokenHomeAddress: condorNativeHomeAddress,
    tokenHomeDecimals: 18
  };
  
  const tokenRemote = await TokenRemote.deploy(
    settings,
    "Bridged Condor",
    "CONDOR.b",
    18
  );
  
  await tokenRemote.waitForDeployment();
  const tokenRemoteAddress = await tokenRemote.getAddress();
  
  await displayDeployment("ERC20TokenRemote (Echo)", tokenRemoteAddress, tokenRemote);
  
  updateDeployment("condorRemoteEcho", tokenRemoteAddress, "echo", {
    homeChain: "condor",
    homeAddress: condorNativeHomeAddress,
    name: "Bridged Condor",
    symbol: "CONDOR.b",
    decimals: "18"
  });

  // ===========================================================================
  // STEP 2: Register Remote Token with Condor NativeTokenHome
  // ===========================================================================
  console.log("📄 Step 2: Register Remote Token with Condor NativeTokenHome...\n");
  
  // The registration is done by calling registerWithHome() on the TokenRemote
  // which sends a Teleporter message to the TokenHome on Condor
  const feeInfo = {
    feeTokenAddress: hre.ethers.ZeroAddress,
    amount: 0
  };
  
  const tx = await tokenRemote.registerWithHome(feeInfo);
  await waitForTransaction(tx, "Registering remote token on Echo");
  
  console.log("⏳ Cross-chain registration initiated via Teleporter");

  console.log("\n✅ CONDOR → Echo Bridge deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   NativeTokenHome (Condor): ${condorNativeHomeAddress}`);
  console.log(`   ERC20TokenRemote (Echo): ${tokenRemoteAddress}`);
  console.log("\n💡 Next Steps:");
  console.log("   1. You can now bridge native CONDOR tokens to Echo as Bridged CONDOR");
  console.log("   2. Verify Echo network configuration in scripts/utils/config.js\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

