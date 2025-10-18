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
 * Deploy MockUSDC → Echo Bridge
 * 
 * This script deploys the ICTT bridge for MockUSDC to Echo:
 * - Uses existing ERC20TokenHome on Fuji C-Chain
 * - Deploys ERC20TokenRemote on Echo (mints/burns bridged mUSDC)
 * 
 * Flow: MockUSDC (Fuji) → Bridged mUSDC (Echo)
 */
async function main() {
  console.log("\n🌉 Starting MockUSDC → Echo Bridge Deployment...\n");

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
  
  await displayDeployment("ERC20TokenRemote (Echo)", tokenRemoteAddress, tokenRemote);
  
  updateDeployment("usdcRemoteEcho", tokenRemoteAddress, "echo", {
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
  await waitForTransaction(tx, "Registering remote token on Echo");
  
  console.log("⏳ Cross-chain registration initiated via Teleporter");

  console.log("\n✅ MockUSDC → Echo Bridge deployment completed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   ERC20TokenHome (Fuji): ${usdcHomeAddress}`);
  console.log(`   ERC20TokenRemote (Echo): ${tokenRemoteAddress}`);
  console.log("\n💡 Next Steps:");
  console.log("   1. You can now bridge MockUSDC from Fuji to Echo");
  console.log("   2. Verify Echo network configuration in scripts/utils/config.js\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

