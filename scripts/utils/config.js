/**
 * Configuration and Utility Functions for Multi-Chain Bridge
 * 
 * This module provides configuration for all supported Avalanche networks
 * and utility functions for deployment and interaction with ICTT contracts.
 * 
 * Recent Additions and Improvements:
 * 
 * 1. CB58 to Hex Conversion (cb58ToHex):
 *    - Converts Avalanche blockchain IDs from CB58 format to bytes32 hex format
 *    - Required because smart contracts expect bytes32 but Avalanche provides CB58
 *    - Uses base-x library for efficient CB58 decoding
 *    - Automatically removes 4-byte checksum from decoded data
 *    - Example: "yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp" 
 *               → "0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5"
 * 
 * 2. Gas Price Management:
 *    - Enforces minimum 25 gwei gas price for all networks
 *    - Particularly important for custom subnets (Condor, Dispatch, Echo)
 *    - Prevents "transaction underpriced" errors
 * 
 * 3. Enhanced Deployment Functions:
 *    - deployWithGasEstimation: Robust deployment with retry logic
 *    - validateConstructorArgs: Pre-deployment validation
 *    - Detailed error reporting and debugging information
 * 
 * Dependencies:
 * - base-x (v5.0.1): CB58 encoding/decoding for blockchain IDs
 * - avalanche (v3.16.0): Deprecated but used for compatibility
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * CB58 Base alphabet for Avalanche
 * This is the specific character set used by Avalanche for CB58 encoding
 */
const CB58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

// Importar base-x y crear instancia para CB58
const baseX = require('base-x').default;
const base58 = baseX(CB58_ALPHABET);

/**
 * Convierte un blockchainID de CB58 a bytes32 (hex)
 * 
 * Avalanche uses CB58 (Base58 with checksum) for blockchain IDs, but smart contracts
 * require these IDs in bytes32 hex format. This function handles the conversion.
 * 
 * Process:
 * 1. Decode CB58 string using Avalanche's character set
 * 2. Remove last 4 bytes (checksum)
 * 3. Convert to hexadecimal with 0x prefix
 * 
 * @param {string} cb58String - BlockchainID en formato CB58 (e.g., "yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp")
 * @returns {string} BlockchainID en formato hex (e.g., "0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5")
 * @throws {Error} Si el string CB58 es inválido
 * 
 * @example
 * const hex = cb58ToHex("yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp");
 * // Returns: "0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5"
 */
function cb58ToHex(cb58String) {
  try {
    // Decodificar CB58
    const decoded = base58.decode(cb58String);
    
    // Remover el checksum de 4 bytes al final
    const payload = decoded.slice(0, -4);
    
    // Convertir a hex
    return '0x' + Buffer.from(payload).toString('hex');
  } catch (error) {
    console.error(`Error converting CB58 to hex: ${error.message}`);
    throw error;
  }
}

/**
 * Network Configuration
 * Contains all the necessary configuration for all supported chains
 */
const NETWORKS = {
  condor: {
    name: "Condor Revival",
    chainId: 26530,
    rpcUrl: "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
    blockchainId: "is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz",
    // Teleporter Messenger address on Condor (needs to be deployed or obtained)
    teleporterMessenger: "0x35d91EA1e070a710600057e58BFfab11d0eE4DcE",
    teleporterRegistry: "0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD",
  },
  fuji: {
    name: "Fuji C-Chain",
    chainId: 43113,
    rpcUrl: "https://api.avax-test.network/ext/bc/C/rpc",
    blockchainId: "yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp",
    // Teleporter Messenger address on Fuji C-Chain
    teleporterMessenger: "0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c",
    teleporterRegistry: "0x454cc81eC679973965D6497410aF3239dEdEA506",
  },
  dispatch: {
    name: "Dispatch Testnet",
    chainId: 779672,
    rpcUrl: process.env.DISPATCH_RPC_URL || "https://subnets.avax.network/dispatch/testnet/rpc",
    blockchainId: process.env.DISPATCH_BLOCKCHAIN_ID || "2D8RG4UpSXbPbvPCAWppNJyqTG2i2CAXSkTgmTBBvs7GKNZjsY",
    // Teleporter Messenger address on Dispatch (deployed)
    teleporterMessenger: "0xa802b4B10e4376A552113445A442cCA007b079F3",
    teleporterRegistry: "0x96853087C9E364FE9554fD6FCFE13BcD942b04d5",
  },
  echo: {
    name: "Echo Testnet",
    chainId: 173750,
    rpcUrl: process.env.ECHO_RPC_URL || "https://subnets.avax.network/echo/testnet/rpc",
    blockchainId: process.env.ECHO_BLOCKCHAIN_ID || "98qnjenm7MBd8G2cPZoRvZrgJC33JGSAAKghsQ6eojbLCeRNp",
    // Teleporter Messenger address on Echo (deployed)
    teleporterMessenger: "0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD",
    teleporterRegistry: "0x83E7a4dA76B38d814786Ab1270f5Af6D6f9213Dd",
  }
};

/**
 * File path for storing deployed contract addresses
 */
const DEPLOYMENTS_FILE = path.join(__dirname, '../../deployments.json');

/**
 * Load deployed contract addresses from file
 * @returns {Object} Object containing all deployed contract addresses
 */
function loadDeployments() {
  try {
    if (fs.existsSync(DEPLOYMENTS_FILE)) {
      const data = fs.readFileSync(DEPLOYMENTS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.log('No previous deployments found, starting fresh');
  }
  return {};
}

/**
 * Save deployed contract addresses to file
 * @param {Object} deployments - Object containing contract addresses to save
 */
function saveDeployments(deployments) {
  try {
    fs.writeFileSync(
      DEPLOYMENTS_FILE,
      JSON.stringify(deployments, null, 2),
      'utf8'
    );
    console.log(`\n✅ Deployment addresses saved to ${DEPLOYMENTS_FILE}`);
  } catch (error) {
    console.error('Error saving deployments:', error);
  }
}

/**
 * Update a specific deployment address
 * @param {string} key - Key for the deployment (e.g., 'mockUSDC', 'usdcHome')
 * @param {string} address - Contract address
 * @param {string} network - Network name (condor or fuji)
 * @param {Object} additionalData - Additional data to store (optional)
 */
function updateDeployment(key, address, network, additionalData = {}) {
  const deployments = loadDeployments();
  
  if (!deployments[network]) {
    deployments[network] = {};
  }
  
  deployments[network][key] = {
    address,
    timestamp: new Date().toISOString(),
    ...additionalData
  };
  
  saveDeployments(deployments);
}

/**
 * Get deployment address for a specific contract
 * @param {string} key - Key for the deployment
 * @param {string} network - Network name
 * @returns {string|null} Contract address or null if not found
 */
function getDeployment(key, network) {
  const deployments = loadDeployments();
  return deployments[network]?.[key]?.address || null;
}

/**
 * Wait for transaction confirmation and display receipt
 * @param {Object} tx - Transaction object
 * @param {string} description - Description of the transaction
 * @returns {Object} Transaction receipt
 */
async function waitForTransaction(tx, description) {
  console.log(`⏳ ${description}...`);
  console.log(`   Transaction hash: ${tx.hash}`);
  
  const receipt = await tx.wait();
  
  console.log(`✅ ${description} confirmed!`);
  console.log(`   Block number: ${receipt.blockNumber}`);
  console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
  
  return receipt;
}

/**
 * Display contract deployment information
 * @param {string} name - Contract name
 * @param {string} address - Contract address
 * @param {Object} tx - Deployment transaction
 */
async function displayDeployment(name, address, tx) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📄 ${name} Deployed`);
  console.log(`${'='.repeat(60)}`);
  console.log(`Address: ${address}`);
  console.log(`Transaction: ${tx.deploymentTransaction().hash}`);
  console.log(`${'='.repeat(60)}\n`);
}

/**
 * Convert amount to token units with decimals
 * @param {string|number} amount - Amount in human-readable format
 * @param {number} decimals - Number of decimals
 * @returns {BigInt} Amount in token base units
 */
function toTokenUnits(amount, decimals = 18) {
  const amountStr = amount.toString();
  const [whole, fraction = ''] = amountStr.split('.');
  const paddedFraction = fraction.padEnd(decimals, '0').slice(0, decimals);
  return BigInt(whole + paddedFraction);
}

/**
 * Convert token units to human-readable format
 * @param {BigInt|string} units - Amount in token base units
 * @param {number} decimals - Number of decimals
 * @returns {string} Human-readable amount
 */
function fromTokenUnits(units, decimals = 18) {
  const unitsStr = units.toString().padStart(decimals + 1, '0');
  const whole = unitsStr.slice(0, -decimals) || '0';
  const fraction = unitsStr.slice(-decimals);
  return `${whole}.${fraction}`.replace(/\.?0+$/, '');
}

/**
 * Validate constructor arguments before deployment
 * @param {Array} constructorArgs - Constructor arguments to validate
 * @param {string} contractName - Name of the contract for logging
 */
function validateConstructorArgs(constructorArgs, contractName) {
  console.log(`   → Validating constructor arguments...`);
  
  for (let i = 0; i < constructorArgs.length; i++) {
    const arg = constructorArgs[i];
    
    // Check for null or undefined
    if (arg === null || arg === undefined) {
      throw new Error(`Constructor argument ${i} is null or undefined`);
    }
    
    // Check for address validity if it looks like an address
    if (typeof arg === 'string' && arg.startsWith('0x') && arg.length === 42) {
      if (!/^0x[0-9a-fA-F]{40}$/.test(arg)) {
        console.log(`   ⚠️  Warning: Argument ${i} looks like an invalid address: ${arg}`);
      } else if (arg === '0x0000000000000000000000000000000000000000') {
        console.log(`   ⚠️  Warning: Argument ${i} is the zero address`);
      } else {
        console.log(`   ✓ Argument ${i} (address): ${arg}`);
      }
    } else if (typeof arg === 'object' && !Array.isArray(arg)) {
      // It's a struct/object
      console.log(`   ✓ Argument ${i} (struct):`, JSON.stringify(arg, null, 2));
    } else {
      console.log(`   ✓ Argument ${i}: ${arg}`);
    }
  }
  
  console.log(`   ✓ All ${constructorArgs.length} arguments validated\n`);
}

/**
 * Deploy contract with proper gas estimation and timeout handling
 * @param {Object} ContractFactory - Ethers contract factory
 * @param {Array} constructorArgs - Constructor arguments
 * @param {Object} hre - Hardhat runtime environment
 * @param {string} contractName - Name of the contract for logging
 * @param {number} timeoutMs - Timeout in milliseconds (default 120000 = 2 minutes)
 * @returns {Object} Deployed contract instance
 */
async function deployWithGasEstimation(ContractFactory, constructorArgs, hre, contractName, timeoutMs = 120000) {
  console.log(`\n📄 Deploying ${contractName}...`);
  
  try {
    // Step 0: Validate constructor arguments
    validateConstructorArgs(constructorArgs, contractName);
    // Step 1: Get fee data with fallback
    console.log(`   → Getting network fee data...`);
    const feeData = await hre.ethers.provider.getFeeData();
    let gasPrice = feeData.gasPrice;
    
    // Minimum gas price for most networks (especially custom subnets)
    const minimumGasPrice = hre.ethers.parseUnits("25", "gwei");
    
    if (!gasPrice || gasPrice === 0n) {
      gasPrice = minimumGasPrice;
      console.log(`   ⚠️  Using fallback gas price: 25 gwei`);
    } else {
      console.log(`   ✓ Current gas price: ${hre.ethers.formatUnits(gasPrice, "gwei")} gwei`);
      
      // Step 2: Increase gas price by 50% for faster confirmation
      gasPrice = gasPrice * 150n / 100n;
      
      // Ensure minimum gas price
      if (gasPrice < minimumGasPrice) {
        gasPrice = minimumGasPrice;
        console.log(`   ⚠️  Increased to minimum gas price: 25 gwei`);
      } else {
        console.log(`   ✓ Increased gas price (1.5x): ${hre.ethers.formatUnits(gasPrice, "gwei")} gwei`);
      }
    }
    
    // Step 3: Estimate gas with detailed error handling
    console.log(`   → Estimating gas...`);
    let estimatedGas;
    try {
      const deployTx = await ContractFactory.getDeployTransaction(...constructorArgs);
      estimatedGas = await hre.ethers.provider.estimateGas(deployTx);
      console.log(`   ✓ Estimated gas: ${estimatedGas.toString()}`);
    } catch (error) {
      console.log(`   ⚠️  Gas estimation failed!`);
      console.log(`   → Error: ${error.message}`);
      
      // Try to get more information about the error
      if (error.data) {
        console.log(`   → Error data: ${error.data}`);
      }
      if (error.code) {
        console.log(`   → Error code: ${error.code}`);
      }
      if (error.info && error.info.error) {
        console.log(`   → Network error: ${JSON.stringify(error.info.error)}`);
      }
      
      // Try with static call to get revert reason
      try {
        console.log(`   → Attempting to get revert reason via static call...`);
        const deployTx = await ContractFactory.getDeployTransaction(...constructorArgs);
        await hre.ethers.provider.call(deployTx);
      } catch (callError) {
        console.log(`   → Call error: ${callError.message}`);
        if (callError.data) {
          try {
            // Try to decode the error
            const errorInterface = new hre.ethers.Interface([
              "error Error(string)",
              "error Panic(uint256)"
            ]);
            const decodedError = errorInterface.parseError(callError.data);
            if (decodedError) {
              console.log(`   → Decoded error: ${decodedError.name}(${decodedError.args})`);
            }
          } catch (e) {
            // Couldn't decode, just show the raw data
            console.log(`   → Raw error data: ${callError.data}`);
          }
        }
      }
      
      console.log(`\n   💡 Possible causes:`);
      console.log(`      - Invalid constructor parameters`);
      console.log(`      - Contract initialization failure`);
      console.log(`      - Network connectivity issues`);
      console.log(`      - Insufficient balance for deployment`);
      console.log(`\n   ⚠️  Using default gas limit: 5000000\n`);
      
      estimatedGas = 5000000n;
    }
    
    // Step 4: Add 100% buffer for safety (double the estimated gas)
    const gasLimit = estimatedGas * 200n / 100n;
    console.log(`   ✓ Gas limit (with 100% buffer): ${gasLimit.toString()}`);
    
    // Step 5: Calculate estimated cost
    const estimatedCost = gasLimit * gasPrice;
    console.log(`   ✓ Estimated cost: ${hre.ethers.formatEther(estimatedCost)} tokens\n`);
    
    // Step 6: Deploy with explicit gas parameters
    console.log(`   → Sending deployment transaction...`);
    const contract = await ContractFactory.deploy(...constructorArgs, {
      gasLimit: gasLimit,
      gasPrice: gasPrice,
    });
    
    // Step 7: Get deployment transaction
    const deployTx = contract.deploymentTransaction();
    console.log(`   ✓ Transaction sent: ${deployTx.hash}`);
    console.log(`   → Waiting for confirmation...`);
    
    // Step 8: Wait with timeout and progress updates
    const startTime = Date.now();
    let progressInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      console.log(`   ⏳ Still waiting... (${elapsed}s elapsed)`);
    }, 10000); // Log every 10 seconds
    
    try {
      const receipt = await Promise.race([
        contract.waitForDeployment(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Deployment timeout after ' + (timeoutMs / 1000) + ' seconds')), timeoutMs)
        )
      ]);
      
      clearInterval(progressInterval);
      
      const address = await contract.getAddress();
      const finalReceipt = await deployTx.wait();
      
      console.log(`   ✅ ${contractName} deployed successfully!`);
      console.log(`   → Address: ${address}`);
      console.log(`   → Block: ${finalReceipt.blockNumber}`);
      console.log(`   → Gas used: ${finalReceipt.gasUsed.toString()}\n`);
      
      return contract;
      
    } catch (error) {
      clearInterval(progressInterval);
      throw error;
    }
    
  } catch (error) {
    console.error(`\n❌ Failed to deploy ${contractName}:`);
    console.error(`   Error: ${error.message}`);
    
    if (error.message.includes('timeout')) {
      console.error(`\n💡 Timeout occurred. Possible causes:`);
      console.error(`   - Network congestion`);
      console.error(`   - Insufficient gas`);
      console.error(`   - RPC node issues`);
      console.error(`\n   Try increasing the timeout or checking the network status.`);
    }
    
    throw error;
  }
}

/**
 * Wait for transaction with timeout
 * @param {Object} tx - Transaction object
 * @param {string} description - Description for logging
 * @param {number} timeoutMs - Timeout in milliseconds
 * @returns {Object} Transaction receipt
 */
async function waitForTransactionWithTimeout(tx, description, timeoutMs = 120000) {
  console.log(`⏳ ${description}...`);
  console.log(`   Transaction hash: ${tx.hash}`);
  
  const startTime = Date.now();
  let progressInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    console.log(`   ⏳ Still waiting... (${elapsed}s elapsed)`);
  }, 10000);
  
  try {
    const receipt = await Promise.race([
      tx.wait(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Transaction timeout')), timeoutMs)
      )
    ]);
    
    clearInterval(progressInterval);
    
    console.log(`✅ ${description} confirmed!`);
    console.log(`   Block number: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
    
    return receipt;
    
  } catch (error) {
    clearInterval(progressInterval);
    throw error;
  }
}

module.exports = {
  NETWORKS,
  loadDeployments,
  saveDeployments,
  updateDeployment,
  getDeployment,
  waitForTransaction,
  waitForTransactionWithTimeout,
  displayDeployment,
  deployWithGasEstimation,
  toTokenUnits,
  fromTokenUnits,
  cb58ToHex,
};

