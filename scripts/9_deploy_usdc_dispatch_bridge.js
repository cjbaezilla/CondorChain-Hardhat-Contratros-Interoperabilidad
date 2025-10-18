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
 * Deploy MockUSDC → Dispatch Bridge
 * 
 * This script deploys the ICTT bridge for MockUSDC to Dispatch:
 * - Uses existing ERC20TokenHome on Fuji C-Chain
 * - Deploys ERC20TokenRemote on Dispatch (mints/burns bridged mUSDC)
 * 
 * Flow: MockUSDC (Fuji) → Bridged mUSDC (Dispatch)
 */
async function main() {
  console.log("\n🌉 Starting MockUSDC → Dispatch Bridge Deployment...\n");

  // Check if MockUSDC and TokenHome exist on Fuji
  const mockUSDCAddress = getDeployment("mockUSDC", "fuji");
  const usdcHomeAddress = getDeployment("usdcHome", "fuji");
  
  if (!mockUSDCAddress) {
    throw new Error(
      "MockUSDC not found on Fuji. Please deploy it first:\n" +
      "npm run deploy:usdc"
    );
  }

  if (!usdcHomeAddress) {
    throw new Error(
      "USDC TokenHome not found on Fuji. Please deploy it first:\n" +
      "npm run deploy:usdc-bridge"
    );
  }

  console.log(`✅ Found MockUSDC on Fuji: ${mockUSDCAddress}`);
  console.log(`✅ Found TokenHome on Fuji: ${usdcHomeAddress}\n`);

  // ===========================================================================
  // STEP 1: Deploy ERC20TokenRemote on Dispatch
  // ===========================================================================
  console.log("📄 Step 1: Deploying ERC20TokenRemote on Dispatch...\n");

  const dispatchProvider = new hre.ethers.JsonRpcProvider(NETWORKS.dispatch.rpcUrl);
  const dispatchWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, dispatchProvider);

  console.log(`Deployer address: ${dispatchWallet.address}`);
  const dispatchBalance = await dispatchProvider.getBalance(dispatchWallet.address);
  console.log(`Balance on Dispatch: ${hre.ethers.formatEther(dispatchBalance)} Native Token\n`);

  if (dispatchBalance === 0n) {
    throw new Error("Deployer has no native tokens on Dispatch. Please fund the account first.");
  }

  const TokenRemote = await hre.ethers.getContractFactory("ERC20TokenRemote", dispatchWallet);
  
  const settings = {
    teleporterRegistryAddress: NETWORKS.dispatch.teleporterRegistry,
    teleporterManager: dispatchWallet.address,
    minTeleporterVersion: 1,
    tokenHomeBlockchainID: cb58ToHex(NETWORKS.fuji.blockchainId),
    tokenHomeAddress: usdcHomeAddress,
    tokenHomeDecimals: 6
  };
  
  const tokenRemote = await TokenRemote.deploy(
    settings,
    "Bridged Mock USDC",
    "mUSDC.b",
    6 // Same decimals as MockUSDC
  );
  
  await tokenRemote.waitForDeployment();
  const tokenRemoteAddress = await tokenRemote.getAddress();
  
  await displayDeployment("ERC20TokenRemote (Dispatch)", tokenRemoteAddress, tokenRemote);
  
  updateDeployment("usdcRemoteDispatch", tokenRemoteAddress, "dispatch", {
    homeChain: "fuji",
    homeAddress: usdcHomeAddress,
    tokenAddress: mockUSDCAddress,
    name: "Bridged Mock USDC",
    symbol: "mUSDC.b",
    decimals: "6"
  });

  // ===========================================================================
  // STEP 2: Register Remote Token with Fuji TokenHome
  // ===========================================================================
  console.log("📄 Step 2: Register Remote Token with Fuji TokenHome...\n");
  
  // The registration is done by calling registerWithHome() on the TokenRemote
  // which sends a Teleporter message to the TokenHome on Fuji
  const feeInfo = {
    feeTokenAddress: hre.ethers.ZeroAddress,
    amount: 0
  };
  
  const tx = await tokenRemote.registerWithHome(feeInfo);
  await waitForTransaction(tx, "Registering remote token on Dispatch");
  
  console.log("⏳ Cross-chain registration initiated via Teleporter");

  console.log("\n✅ MockUSDC → Dispatch Bridge deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   ERC20TokenHome (Fuji): ${usdcHomeAddress}`);
  console.log(`   ERC20TokenRemote (Dispatch): ${tokenRemoteAddress}`);
  console.log("\n💡 Next Steps:");
  console.log("   1. You can now bridge MockUSDC from Fuji to Dispatch");
  console.log("   2. Verify Dispatch network configuration in scripts/utils/config.js\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

