const hre = require("hardhat");
const { updateDeployment, displayDeployment, waitForTransaction } = require("./utils/config");

/**
 * Deploy MockUSDC Token on Fuji C-Chain
 * 
 * This script deploys the MockUSDC contract which serves as the home token
 * for the ICTT bridge. The token has 6 decimals and a public mint function.
 */
async function main() {
  console.log("\n🚀 Starting MockUSDC Deployment on Fuji C-Chain...\n");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deployer address: ${deployer.address}`);
  
  // Check balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Deployer balance: ${hre.ethers.formatEther(balance)} AVAX\n`);

  if (balance === 0n) {
    throw new Error("Deployer has no AVAX. Please fund the account first.");
  }

  // Deploy MockUSDC
  console.log("📄 Deploying MockUSDC contract...");
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy();
  
  await mockUSDC.waitForDeployment();
  const mockUSDCAddress = await mockUSDC.getAddress();

  await displayDeployment("MockUSDC", mockUSDCAddress, mockUSDC);

  // Verify token properties
  const name = await mockUSDC.name();
  const symbol = await mockUSDC.symbol();
  const decimals = await mockUSDC.decimals();
  const totalSupply = await mockUSDC.totalSupply();

  console.log("Token Information:");
  console.log(`  Name: ${name}`);
  console.log(`  Symbol: ${symbol}`);
  console.log(`  Decimals: ${decimals}`);
  console.log(`  Total Supply: ${totalSupply.toString()} (${hre.ethers.formatUnits(totalSupply, decimals)} ${symbol})`);

  // Save deployment info
  updateDeployment("mockUSDC", mockUSDCAddress, "fuji", {
    name,
    symbol,
    decimals: decimals.toString(),
    deploymentBlock: mockUSDC.deploymentTransaction().blockNumber
  });

  console.log("\n✅ MockUSDC deployment completed successfully!");
  console.log("\n💡 Next Steps:");
  console.log("   1. Anyone can mint tokens using: mockUSDC.mint(address, amount)");
  console.log("   2. Run the bridge deployment script: npm run deploy:usdc-bridge");
  console.log(`\n📝 MockUSDC Address: ${mockUSDCAddress}\n`);
}

// Execute deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

