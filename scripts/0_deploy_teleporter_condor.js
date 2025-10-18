const hre = require("hardhat");
const { updateDeployment } = require("./utils/config");

/**
 * Deploy Teleporter on Any Chain
 * 
 * CRITICAL PREREQUISITE: This must be deployed before any ICTT bridges can work.
 * 
 * Teleporter is the cross-chain messaging system that ICTT depends on.
 * While Teleporter is already deployed on Fuji C-Chain, custom chains need
 * their own instances.
 * 
 * This script deploys:
 * 1. TeleporterMessenger - Main contract for cross-chain messages
 * 2. TeleporterRegistry - Registry for messenger versions
 * 
 * IMPORTANT: You need the official Teleporter contracts from:
 * https://github.com/ava-labs/teleporter
 * 
 * Usage:
 *   npx hardhat run scripts/0_deploy_teleporter_condor.js --network condor
 *   npx hardhat run scripts/0_deploy_teleporter_condor.js --network dispatch
 *   npx hardhat run scripts/0_deploy_teleporter_condor.js --network echo
 */
async function main() {
  const networkName = hre.network.name;
  console.log("\n" + "=".repeat(80));
  console.log(`🚀 Starting Teleporter Deployment on ${networkName.toUpperCase()}`);
  console.log("=".repeat(80) + "\n");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deployer address: ${deployer.address}`);
  
  // Check balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Deployer balance: ${hre.ethers.formatEther(balance)} tokens`);

  if (balance === 0n) {
    throw new Error(`Deployer has no tokens on ${networkName}. Please fund the account first.`);
  }

  console.log("\n🔥🔥🔥 ULTRA MAXIMUM GAS MODE 🔥🔥🔥");
  console.log("   Gas limit: 15,000,000 (100% of block limit)");
  console.log("   Gas price: 10x base price for INSTANT PRIORITY");
  console.log("   Estimated cost per contract: ~3.75 tokens");
  console.log("   Total estimated cost: ~7.5 tokens\n");

  // Verify network connectivity
  console.log("Verifying network connectivity...");
  try {
    const blockNumber = await hre.ethers.provider.getBlockNumber();
    console.log(`✓ Connected to ${networkName} - Current block: ${blockNumber}`);
    
    const network = await hre.ethers.provider.getNetwork();
    console.log(`✓ Chain ID: ${network.chainId}\n`);
  } catch (error) {
    console.error(`\n❌ Network connectivity error:`);
    console.error(`   RPC: ${hre.network.config.url}`);
    console.error(`   Error: ${error.message}\n`);
    throw new Error("Cannot connect to network. Check RPC endpoint.");
  }

  // ============================================================================
  // STEP 1: Deploy TeleporterMessenger
  // ============================================================================
  console.log("=".repeat(80));
  console.log("STEP 1/2: TeleporterMessenger Deployment");
  console.log("=".repeat(80));

  const TeleporterMessenger = await hre.ethers.getContractFactory("TeleporterMessenger");
  
  // Get gas price and calculate gas limit
  const feeData = await hre.ethers.provider.getFeeData();
  let gasPrice = feeData.gasPrice;
  if (!gasPrice || gasPrice === 0n) {
    gasPrice = hre.ethers.parseUnits("25", "gwei");
  }
  
  // Increase gas price by 900% (10x) for ULTRA FAST confirmation
  gasPrice = gasPrice * 1000n / 100n;
  
  // Use MAXIMUM block gas limit (15M on Condor)
  const blockGasLimit = 15000000n;
  const maxGasLimit = blockGasLimit; // Use 100% of block limit
  
  // Calculate actual cost based on gas limit
  const estimatedCost = maxGasLimit * gasPrice;
  
  console.log(`\n   🔥🔥🔥 ULTRA MAXIMUM GAS MODE - 10X GAS PRICE 🔥🔥🔥`);
  console.log(`   ⛽ Gas price: ${hre.ethers.formatUnits(gasPrice, "gwei")} gwei (10x base for instant confirmation)`);
  console.log(`   📊 Gas limit: ${maxGasLimit.toString()} (100% of block limit)`);
  console.log(`   💰 Estimated cost: ${hre.ethers.formatEther(estimatedCost)} tokens\n`);
  
  console.log(`   → Sending deployment transaction...`);
  console.log(`   → This may take 10-30 seconds...`);
  
  let teleporterMessenger;
  let messengerDeployTx;
  let deployAttempts = 0;
  const maxDeployAttempts = 3;
  
  while (deployAttempts < maxDeployAttempts) {
    deployAttempts++;
    
    try {
      console.log(`   → Attempt ${deployAttempts}/${maxDeployAttempts}...`);
      
      // Add timeout to the deploy call itself
      teleporterMessenger = await Promise.race([
        TeleporterMessenger.deploy({
          gasLimit: maxGasLimit,
          gasPrice: gasPrice,
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Deploy transaction timeout after 60 seconds')), 60000)
        )
      ]);
      
      console.log(`   ✓ Deploy transaction created`);
      
      messengerDeployTx = teleporterMessenger.deploymentTransaction();
      console.log(`   ✓ Transaction sent: ${messengerDeployTx.hash}`);
      
      // Verify transaction was actually sent to RPC
      console.log(`   → Verifying transaction in RPC...`);
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s
      
      const txCheck = await hre.ethers.provider.getTransaction(messengerDeployTx.hash);
      if (txCheck) {
        console.log(`   ✓ Transaction confirmed in RPC mempool`);
        console.log(`   → Waiting for mining...`);
        break; // Success, exit retry loop
      } else {
        console.log(`   ⚠️  Transaction not found in RPC - retrying...`);
        if (deployAttempts >= maxDeployAttempts) {
          throw new Error('Transaction not registered in RPC after multiple attempts');
        }
        continue; // Retry
      }
      
    } catch (error) {
      if (error.message.includes('timeout')) {
        console.log(`\n   ⚠️  Deploy call timeout on attempt ${deployAttempts}`);
        if (deployAttempts >= maxDeployAttempts) {
          console.log(`      RPC node may be experiencing issues.`);
          console.log(`      Try checking: ${hre.network.config.url}\n`);
          throw error;
        }
        console.log(`      Retrying...\n`);
        await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3s before retry
        continue;
      }
      throw error;
    }
  }
  
  const startTime1 = Date.now();
  let warningShown1 = false;
  let progressInterval1 = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime1) / 1000);
    console.log(`   ⏳ Still waiting for TeleporterMessenger... (${elapsed}s elapsed)`);
    console.log(`      TX: ${messengerDeployTx.hash}`);
    
    if (elapsed > 30 && !warningShown1) {
      console.log(`\n   💡 Taking longer than expected. This is normal for large contracts.`);
      console.log(`      The contract is likely being mined in the next block.`);
      console.log(`      You can verify the transaction status on a block explorer.\n`);
      warningShown1 = true;
    }
  }, 5000); // Log every 5 seconds for more visibility
  
  try {
    await Promise.race([
      messengerDeployTx.wait(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Deployment timeout after 90 seconds')), 90000)
      )
    ]);
    clearInterval(progressInterval1);
    console.log(`   ✅ TeleporterMessenger deployed successfully!\n`);
  } catch (error) {
    clearInterval(progressInterval1);
    if (error.message.includes('timeout')) {
      console.log(`\n   ⚠️  Mining timeout (90s). Transaction may still be pending.`);
      console.log(`      TX: ${messengerDeployTx.hash}`);
      console.log(`\n   💡 The transaction was sent but not mined within 90 seconds.`);
      console.log(`      Possible causes:`);
      console.log(`      - Network congestion (blocks not being produced)`);
      console.log(`      - Transaction dropped from mempool`);
      console.log(`      - RPC node synchronization issues\n`);
    }
    throw error;
  }
  
  const messengerAddress = await teleporterMessenger.getAddress();
  
  // Verify messenger deployment
  console.log("   → Verifying deployment...");
  const nonce = await teleporterMessenger.messageNonce();
  console.log(`   ✓ Initial message nonce: ${nonce.toString()}`);
  
  // Initialize and get the blockchain ID
  const blockchainID = await teleporterMessenger.initializeBlockchainID();
  console.log(`   ✓ Blockchain ID initialized: ${blockchainID}\n`);
  
  // Save messenger deployment
  updateDeployment("teleporterMessenger", messengerAddress, networkName, {
    initialNonce: nonce.toString(),
    blockchainId: blockchainID
  });

  // ============================================================================
  // STEP 2: Deploy TeleporterRegistry
  // ============================================================================
  console.log("=".repeat(80));
  console.log("STEP 2/2: TeleporterRegistry Deployment");
  console.log("=".repeat(80));

  if (!messengerAddress) {
    throw new Error("TeleporterMessenger address is required for TeleporterRegistry deployment");
  }

  const TeleporterRegistry = await hre.ethers.getContractFactory("TeleporterRegistry");
  
  const registryConstructorArgs = [
    [
      {
        version: 1,
        protocolAddress: messengerAddress
      }
    ]
  ];

  // Use maximum gas limit
  const estimatedCost2 = maxGasLimit * gasPrice;
  
  console.log(`\n   🔥🔥🔥 ULTRA MAXIMUM GAS MODE - 10X GAS PRICE 🔥🔥🔥`);
  console.log(`   ⛽ Gas price: ${hre.ethers.formatUnits(gasPrice, "gwei")} gwei (10x base for instant confirmation)`);
  console.log(`   📊 Gas limit: ${maxGasLimit.toString()} (100% of block limit)`);
  console.log(`   💰 Estimated cost: ${hre.ethers.formatEther(estimatedCost2)} tokens\n`);
  
  console.log(`   → Sending deployment transaction...`);
  console.log(`   → This may take 10-30 seconds...`);
  
  let teleporterRegistry;
  let registryDeployTx;
  let deployAttempts2 = 0;
  const maxDeployAttempts2 = 3;
  
  while (deployAttempts2 < maxDeployAttempts2) {
    deployAttempts2++;
    
    try {
      console.log(`   → Attempt ${deployAttempts2}/${maxDeployAttempts2}...`);
      
      // Add timeout to the deploy call itself
      teleporterRegistry = await Promise.race([
        TeleporterRegistry.deploy(...registryConstructorArgs, {
          gasLimit: maxGasLimit,
          gasPrice: gasPrice,
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Deploy transaction timeout after 60 seconds')), 60000)
        )
      ]);
      
      console.log(`   ✓ Deploy transaction created`);
      
      registryDeployTx = teleporterRegistry.deploymentTransaction();
      console.log(`   ✓ Transaction sent: ${registryDeployTx.hash}`);
      
      // Verify transaction was actually sent to RPC
      console.log(`   → Verifying transaction in RPC...`);
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s
      
      const txCheck = await hre.ethers.provider.getTransaction(registryDeployTx.hash);
      if (txCheck) {
        console.log(`   ✓ Transaction confirmed in RPC mempool`);
        console.log(`   → Waiting for mining...`);
        break; // Success, exit retry loop
      } else {
        console.log(`   ⚠️  Transaction not found in RPC - retrying...`);
        if (deployAttempts2 >= maxDeployAttempts2) {
          throw new Error('Transaction not registered in RPC after multiple attempts');
        }
        continue; // Retry
      }
      
    } catch (error) {
      if (error.message.includes('timeout')) {
        console.log(`\n   ⚠️  Deploy call timeout on attempt ${deployAttempts2}`);
        if (deployAttempts2 >= maxDeployAttempts2) {
          console.log(`      RPC node may be experiencing issues.`);
          console.log(`      Try checking: ${hre.network.config.url}\n`);
          throw error;
        }
        console.log(`      Retrying...\n`);
        await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3s before retry
        continue;
      }
      throw error;
    }
  }
  
  const startTime2 = Date.now();
  let warningShown2 = false;
  let progressInterval2 = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime2) / 1000);
    console.log(`   ⏳ Still waiting for TeleporterRegistry... (${elapsed}s elapsed)`);
    console.log(`      TX: ${registryDeployTx.hash}`);
    
    if (elapsed > 30 && !warningShown2) {
      console.log(`\n   💡 Taking longer than expected. This is normal for large contracts.`);
      console.log(`      The contract is likely being mined in the next block.`);
      console.log(`      You can verify the transaction status on a block explorer.\n`);
      warningShown2 = true;
    }
  }, 5000); // Log every 5 seconds for more visibility
  
  try {
    await Promise.race([
      registryDeployTx.wait(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Deployment timeout after 90 seconds')), 90000)
      )
    ]);
    clearInterval(progressInterval2);
    console.log(`   ✅ TeleporterRegistry deployed successfully!\n`);
  } catch (error) {
    clearInterval(progressInterval2);
    if (error.message.includes('timeout')) {
      console.log(`\n   ⚠️  Mining timeout (90s). Transaction may still be pending.`);
      console.log(`      TX: ${registryDeployTx.hash}`);
      console.log(`\n   💡 The transaction was sent but not mined within 90 seconds.`);
      console.log(`      Possible causes:`);
      console.log(`      - Network congestion (blocks not being produced)`);
      console.log(`      - Transaction dropped from mempool`);
      console.log(`      - RPC node synchronization issues\n`);
    }
    throw error;
  }
  
  const registryAddress = await teleporterRegistry.getAddress();
  
  // Verify registry deployment
  console.log("   → Verifying deployment...");
  const latestVersion = await teleporterRegistry.latestVersion();
  console.log(`   ✓ Latest version: ${latestVersion.toString()}`);
  
  const versionAddress = await teleporterRegistry.getAddressFromVersion(1);
  console.log(`   ✓ Version 1 address: ${versionAddress}`);
  
  if (versionAddress.toLowerCase() !== messengerAddress.toLowerCase()) {
    throw new Error("Registry verification failed: messenger address mismatch");
  }
  console.log(`   ✓ Registry verification passed!\n`);
  
  // Save registry deployment
  updateDeployment("teleporterRegistry", registryAddress, networkName, {
    latestVersion: latestVersion.toString(),
    messengerAddress: messengerAddress
  });
  
  // ============================================================================
  // DEPLOYMENT SUMMARY
  // ============================================================================
  console.log("\n" + "=".repeat(80));
  console.log("🎉 Teleporter Deployment Completed Successfully!");
  console.log("=".repeat(80));
  console.log("\n📝 DEPLOYED ADDRESSES:\n");
  console.log(`Network:              ${networkName.toUpperCase()}`);
  console.log(`TeleporterMessenger:  ${messengerAddress}`);
  console.log(`TeleporterRegistry:   ${registryAddress}`);
  console.log(`Blockchain ID:        ${blockchainID}\n`);
  
  console.log("=".repeat(80));
  console.log("💡 NEXT STEPS");
  console.log("=".repeat(80));
  console.log("\n1. Update scripts/utils/config.js:");
  console.log(`   NETWORKS.${networkName}.teleporterMessenger = "${messengerAddress}"`);
  console.log(`   NETWORKS.${networkName}.teleporterRegistry = "${registryAddress}"`);
  
  console.log("\n2. Addresses have been saved to deployments.json");
  
  console.log("\n3. Continue with ICTT bridge deployment:");
  if (networkName === "condor" || networkName === "fuji") {
    console.log("   npm run deploy:usdc-bridge");
  } else if (networkName === "dispatch") {
    console.log("   npm run deploy:usdc-dispatch");
  } else if (networkName === "echo") {
    console.log("   npm run deploy:usdc-echo");
  }
  
  console.log("\n📖 See docs/TELEPORTER_DEPLOYMENT.md for detailed instructions\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

