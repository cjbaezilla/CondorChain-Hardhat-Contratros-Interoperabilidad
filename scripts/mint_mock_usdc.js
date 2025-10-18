const hre = require("hardhat");
const { getDeployment, waitForTransaction, toTokenUnits } = require("./utils/config");

/**
 * Mint Mock USDC Tokens
 * 
 * This script allows anyone to mint Mock USDC tokens on Fuji C-Chain.
 * Useful for testing the ICTT bridge.
 * 
 * Usage:
 *   RECIPIENT=0x... AMOUNT=1000 npx hardhat run scripts/mint_mock_usdc.js --network fuji
 */

async function main() {
  console.log("\n💰 Minting Mock USDC on Fuji C-Chain...\n");

  // Get MockUSDC address
  const mockUSDCAddress = getDeployment("mockUSDC", "fuji");
  
  if (!mockUSDCAddress) {
    throw new Error("MockUSDC not deployed. Please run: npm run deploy:usdc");
  }

  console.log(`MockUSDC Address: ${mockUSDCAddress}\n`);

  // Get signer
  const [signer] = await hre.ethers.getSigners();
  console.log(`Minter address: ${signer.address}`);
  
  const balance = await hre.ethers.provider.getBalance(signer.address);
  console.log(`Balance: ${hre.ethers.formatEther(balance)} AVAX\n`);

  // Get recipient and amount from environment or use defaults
  const recipient = process.env.RECIPIENT || signer.address;
  const amountHuman = process.env.AMOUNT || "1000";
  const amount = toTokenUnits(amountHuman, 6); // 6 decimals for USDC

  console.log(`Recipient: ${recipient}`);
  console.log(`Amount: ${amountHuman} mUSDC (${amount.toString()} base units)\n`);

  // Get contract instance
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress);

  // Check current balance
  const currentBalance = await mockUSDC.balanceOf(recipient);
  console.log(`Current balance: ${hre.ethers.formatUnits(currentBalance, 6)} mUSDC`);

  // Mint tokens
  console.log("\n🔨 Minting tokens...");
  const tx = await mockUSDC.mint(recipient, amount);
  await waitForTransaction(tx, "Minting Mock USDC");

  // Check new balance
  const newBalance = await mockUSDC.balanceOf(recipient);
  console.log(`\n✅ Minting successful!`);
  console.log(`New balance: ${hre.ethers.formatUnits(newBalance, 6)} mUSDC`);
  console.log(`Total supply: ${hre.ethers.formatUnits(await mockUSDC.totalSupply(), 6)} mUSDC\n`);

  console.log("💡 Next Steps:");
  console.log("   • Transfer tokens to Condor using: npm run transfer:usdc-to-condor");
  console.log("   • Check your balance using Hardhat console or scripts\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Minting failed:", error);
    process.exit(1);
  });

