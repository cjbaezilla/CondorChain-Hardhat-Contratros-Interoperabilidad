const hre = require("hardhat");
const { NETWORKS, getDeployment } = require("./utils/config");

/**
 * Check Collateral Status
 * 
 * This script verifies the collateral status for ERC20TokenHome contracts.
 * It compares the collateral held in the TokenHome contract with the total
 * supply of bridged tokens in circulation.
 * 
 * A healthy bridge should maintain: collateral >= bridged_supply * 1.5
 */
async function main() {
  console.log("\n💰 Checking Collateral Status...\n");

  // Get deployment addresses
  const mockUSDCAddress = getDeployment("mockUSDC", "fuji");
  const tokenHomeAddress = getDeployment("usdcHome", "fuji");
  const tokenRemoteAddress = getDeployment("usdcRemote", "condor");

  if (!mockUSDCAddress || !tokenHomeAddress || !tokenRemoteAddress) {
    console.log("⚠️  Warning: Some contracts not deployed yet\n");
    console.log("Available deployments:");
    if (mockUSDCAddress) console.log(`  ✓ MockUSDC: ${mockUSDCAddress}`);
    if (tokenHomeAddress) console.log(`  ✓ TokenHome: ${tokenHomeAddress}`);
    if (tokenRemoteAddress) console.log(`  ✓ TokenRemote: ${tokenRemoteAddress}`);
    console.log("\nDeploy missing contracts first.\n");
    return;
  }

  console.log("Contract Addresses:");
  console.log(`  MockUSDC (Fuji): ${mockUSDCAddress}`);
  console.log(`  TokenHome (Fuji): ${tokenHomeAddress}`);
  console.log(`  TokenRemote (Condor): ${tokenRemoteAddress}\n`);

  // Connect to Fuji - Check collateral
  console.log("📊 Checking collateral on Fuji C-Chain...");
  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress, fujiProvider);
  
  const collateral = await mockUSDC.balanceOf(tokenHomeAddress);
  const collateralFormatted = hre.ethers.formatUnits(collateral, 6);
  console.log(`  Collateral: ${collateralFormatted} mUSDC\n`);

  // Connect to Condor - Check bridged supply
  console.log("📊 Checking bridged supply on Condor Chain...");
  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  
  try {
    const tokenRemote = await hre.ethers.getContractAt("ERC20TokenRemote", tokenRemoteAddress, condorProvider);
    const wrappedSupply = await tokenRemote.totalSupply();
    const wrappedFormatted = hre.ethers.formatUnits(wrappedSupply, 6);
    console.log(`  Bridged Supply: ${wrappedFormatted} mUSDC.b\n`);

    // Calculate ratio
    const collateralNum = Number(hre.ethers.formatUnits(collateral, 6));
    const wrappedNum = Number(hre.ethers.formatUnits(wrappedSupply, 6));
    
    console.log("═".repeat(60));
    console.log("📈 COLLATERAL ANALYSIS");
    console.log("═".repeat(60));
    
    if (wrappedNum === 0) {
      console.log("\n✅ Status: HEALTHY");
      console.log("   No bridged tokens in circulation yet");
      console.log(`   Available collateral: ${collateralFormatted} mUSDC`);
    } else {
      const ratio = collateralNum / wrappedNum;
      console.log(`\nCollateral Ratio: ${ratio.toFixed(2)}x`);
      console.log(`Recommended Minimum: 1.5x`);
      
      if (collateralNum < wrappedNum) {
        console.log("\n🚨 CRITICAL: Insufficient collateral!");
        console.log("   Collateral is LESS than bridged supply");
        console.log("   Users may not be able to bridge tokens back!");
        console.log(`   Missing: ${(wrappedNum - collateralNum).toFixed(2)} mUSDC`);
      } else if (ratio < 1.5) {
        console.log("\n⚠️  WARNING: Low collateral ratio");
        console.log("   Consider adding more collateral");
        console.log(`   Recommended: ${(wrappedNum * 1.5).toFixed(2)} mUSDC`);
        console.log(`   Current: ${collateralFormatted} mUSDC`);
        console.log(`   Add: ${(wrappedNum * 1.5 - collateralNum).toFixed(2)} mUSDC`);
      } else {
        console.log("\n✅ Status: HEALTHY");
        console.log("   Collateral is sufficient for current bridged supply");
      }
    }
    
    console.log("\n" + "═".repeat(60) + "\n");

  } catch (error) {
    console.log("\n⚠️  Could not check bridged supply on Condor:");
    console.log(`   ${error.message}`);
    console.log("\n   The TokenRemote contract may not be deployed yet,");
    console.log("   or Condor Chain may be unreachable.\n");
  }

  // Additional info
  console.log("💡 To add collateral:");
  console.log("   1. Mint more MockUSDC: npm run mint:usdc");
  console.log("   2. Transfer to TokenHome or use addCollateral function");
  console.log("   3. See docs/FUNDING.md for detailed instructions\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Error:", error);
    process.exit(1);
  });

