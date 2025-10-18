const hre = require("hardhat");
const {
  NETWORKS,
  getDeployment,
  updateDeployment,
  displayDeployment,
  waitForTransaction,
  waitForTransactionWithTimeout,
  deployWithGasEstimation,
  toTokenUnits,
  cb58ToHex,
} = require("./utils/config");

/**
 * Deploy USDC Bridge (ERC20TokenHome and ERC20TokenRemote)
 * 
 * This script deploys the ICTT bridge contracts for MockUSDC:
 * - ERC20TokenHome on Fuji C-Chain (locks/unlocks MockUSDC)
 * - ERC20TokenRemote on Condor Chain (mints/burns bridged MockUSDC)
 * 
 * Note: This is a placeholder implementation. The actual deployment requires
 * the official Avalanche ICTT contracts which need to be obtained from:
 * https://github.com/ava-labs/avalanche-interchain-token-transfer
 */
async function main() {
  console.log("\n🌉 Starting USDC Bridge Deployment...\n");

  // Get MockUSDC address from previous deployment
  const mockUSDCAddress = getDeployment("mockUSDC", "fuji");
  
  if (!mockUSDCAddress) {
    throw new Error("MockUSDC not found. Please deploy MockUSDC first using: npm run deploy:usdc");
  }

  console.log(`MockUSDC Token Address: ${mockUSDCAddress}\n`);

  // ===========================================================================
  // STEP 1: Deploy ERC20TokenHome on Fuji C-Chain
  // ===========================================================================
  console.log("📄 Step 1: Deploying ERC20TokenHome on Fuji C-Chain...\n");

  // Switch to Fuji network
  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const fujiWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, fujiProvider);

  console.log(`Deployer address: ${fujiWallet.address}`);
  const fujiBalance = await fujiProvider.getBalance(fujiWallet.address);
  console.log(`Balance on Fuji: ${hre.ethers.formatEther(fujiBalance)} AVAX\n`);

  const TokenHome = await hre.ethers.getContractFactory("ERC20TokenHome", fujiWallet);
  
  const tokenHome = await deployWithGasEstimation(
    TokenHome,
    [
      NETWORKS.fuji.teleporterRegistry,
      fujiWallet.address,
      1, // minTeleporterVersion
      mockUSDCAddress,
      6 // decimals (MockUSDC has 6 decimals)
    ],
    hre,
    "ERC20TokenHome (Fuji)"
  );
  
  const tokenHomeAddress = await tokenHome.getAddress();
  
  updateDeployment("usdcHome", tokenHomeAddress, "fuji", {
    tokenAddress: mockUSDCAddress,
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
  
  // Convertir blockchainID de CB58 a bytes32 (hex)
  const fujiBlockchainIDHex = cb58ToHex(NETWORKS.fuji.blockchainId);
  
  console.log(`Fuji BlockchainID (CB58): ${NETWORKS.fuji.blockchainId}`);
  console.log(`Fuji BlockchainID (Hex): ${fujiBlockchainIDHex}\n`);
  
  const settings = {
    teleporterRegistryAddress: NETWORKS.condor.teleporterRegistry,
    teleporterManager: condorWallet.address,
    minTeleporterVersion: 1,
    tokenHomeBlockchainID: fujiBlockchainIDHex,
    tokenHomeAddress: tokenHomeAddress,
    tokenHomeDecimals: 6
  };
  
  const tokenRemote = await deployWithGasEstimation(
    TokenRemote,
    [
      settings,
      "Bridged Mock USDC",
      "mUSDC.b",
      6
    ],
    hre,
    "ERC20TokenRemote (Condor)"
  );
  
  const tokenRemoteAddress = await tokenRemote.getAddress();
  
  updateDeployment("usdcRemote", tokenRemoteAddress, "condor", {
    homeChain: "fuji",
    homeAddress: tokenHomeAddress,
    name: "Bridged Mock USDC",
    symbol: "mUSDC.b",
    decimals: "6"
  });

  // ===========================================================================
  // STEP 3: Token Remote Registration
  // ===========================================================================
  console.log("📄 Step 3: TokenRemote Registration Status\n");
  console.log("   ⚠️  IMPORTANT: The TokenRemote needs to register with TokenHome");
  console.log("   ⚠️  This requires Teleporter to be functioning between both chains\n");
  console.log("   📋 Next Steps (manual):");
  console.log("   1. Ensure Teleporter is properly configured on both chains");
  console.log("   2. The TokenRemote will attempt to register when first used");
  console.log("   3. Add collateral to TokenHome using check_collateral.js script");
  console.log("   4. You can then transfer tokens between chains\n");

  console.log("\n✅ USDC Bridge contracts deployed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log(`   MockUSDC (Fuji): ${mockUSDCAddress}`);
  console.log(`   TokenHome (Fuji): ${tokenHomeAddress}`);
  console.log(`   TokenRemote (Condor): ${tokenRemoteAddress}`);
  console.log("\n💡 Important Notes:");
  console.log("   - Contracts are deployed but NOT yet operational");
  console.log("   - TokenRemote needs to register with TokenHome via Teleporter");
  console.log("   - After registration, add collateral to enable transfers");
  console.log("\n📚 See docs/USAGE.md for detailed setup instructions\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

