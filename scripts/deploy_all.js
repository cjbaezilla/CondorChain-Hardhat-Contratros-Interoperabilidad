const { execSync } = require('child_process');
const { loadDeployments } = require('./utils/config');

/**
 * Master Deployment Script
 * 
 * This script executes all deployment scripts in the correct order:
 * 1. Deploy MockUSDC on Fuji
 * 2. Deploy USDC Bridge (Home on Fuji, Remote on Condor)
 * 3. Deploy Condor Native Bridge (Home on Condor, Remote on Fuji)
 * 4. Deploy AVAX Native Bridge (Home on Fuji, Remote on Condor)
 * 5. Deploy Condor Bridged Bridge (return path)
 * 6. Deploy AVAX Bridged Bridge (return path)
 */

const SCRIPTS = [
  {
    name: "MockUSDC Deployment",
    script: "scripts/1_deploy_mock_usdc.js",
    network: "fuji",
    required: true,
    multiChain: false
  },
  {
    name: "USDC Bridge Deployment (Fuji ↔ Condor)",
    script: "scripts/2_deploy_usdc_bridge.js",
    network: null, // Multi-network
    required: true,
    multiChain: false
  },
  {
    name: "Condor Native Bridge Deployment (Condor ↔ Fuji)",
    script: "scripts/3_deploy_condor_native_bridge.js",
    network: null, // Multi-network
    required: true,
    multiChain: false
  },
  {
    name: "AVAX Native Bridge Deployment (Fuji ↔ Condor)",
    script: "scripts/4_deploy_avax_native_bridge.js",
    network: null, // Multi-network
    required: false,
    multiChain: false
  },
  {
    name: "Condor Bridged Return Bridge",
    script: "scripts/5_deploy_condor_wrapped_bridge.js",
    network: null, // Multi-network
    required: false,
    multiChain: false
  },
  {
    name: "AVAX Bridged Return Bridge",
    script: "scripts/6_deploy_avax_wrapped_bridge.js",
    network: null, // Multi-network
    required: false,
    multiChain: false
  },
  {
    name: "CONDOR → Dispatch Bridge",
    script: "scripts/7_deploy_condor_dispatch_bridge.js",
    network: null, // Multi-network
    required: false,
    multiChain: true
  },
  {
    name: "CONDOR → Echo Bridge",
    script: "scripts/8_deploy_condor_echo_bridge.js",
    network: null, // Multi-network
    required: false,
    multiChain: true
  },
  {
    name: "MockUSDC → Dispatch Bridge",
    script: "scripts/9_deploy_usdc_dispatch_bridge.js",
    network: null, // Multi-network
    required: false,
    multiChain: true
  },
  {
    name: "MockUSDC → Echo Bridge",
    script: "scripts/10_deploy_usdc_echo_bridge.js",
    network: null, // Multi-network
    required: false,
    multiChain: true
  }
];

function runScript(scriptPath, network) {
  try {
    const networkFlag = network ? `--network ${network}` : '';
    const command = `npx hardhat run ${scriptPath} ${networkFlag}`.trim();
    
    console.log(`\n${'='.repeat(80)}`);
    console.log(`Executing: ${command}`);
    console.log(`${'='.repeat(80)}\n`);
    
    execSync(command, { stdio: 'inherit' });
    return true;
  } catch (error) {
    console.error(`\n❌ Error executing ${scriptPath}:`, error.message);
    return false;
  }
}

async function main() {
  // Check for multi-chain mode
  const MULTI_CHAIN_MODE = process.env.MULTI_CHAIN === "true";
  
  console.log("\n");
  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                    ICTT BRIDGE MASTER DEPLOYMENT                           ║");
  if (MULTI_CHAIN_MODE) {
    console.log("║              Condor ↔ Fuji ↔ Dispatch ↔ Echo (4 Networks)                 ║");
  } else {
    console.log("║                   Condor Chain ↔ Fuji C-Chain (2 Networks)                ║");
  }
  console.log("╚════════════════════════════════════════════════════════════════════════════╝");
  console.log("\n");

  console.log("⚠️  CRITICAL PREREQUISITE:");
  console.log("   • Teleporter MUST be deployed on all networks first!");
  console.log("   • Required: Condor (always)");
  console.log("   • Required: Fuji (already deployed - official)");
  if (MULTI_CHAIN_MODE) {
    console.log("   • Multi-Chain: Dispatch (deploy if needed)");
    console.log("   • Multi-Chain: Echo (deploy if needed)");
  }
  console.log("   • See docs/TELEPORTER_DEPLOYMENT.md for instructions\n");
  
  console.log("⚠️  IMPORTANT NOTES:");
  if (MULTI_CHAIN_MODE) {
    console.log("   • Multi-Chain Mode: Will deploy bridges to Dispatch and Echo");
    console.log("   • Total bridges: 12 (CONDOR + MockUSDC to 4 networks)");
  } else {
    console.log("   • Basic Mode: Will deploy bridges between Condor and Fuji only");
    console.log("   • Total bridges: 6 (basic setup)");
    console.log("   • To enable multi-chain: set MULTI_CHAIN=true");
  }
  console.log("   • Ensure you have sufficient funds on all networks");
  console.log("   • The process may take several minutes to complete");
  console.log("   • Deployment addresses will be saved to deployments.json");
  console.log("\n");

  console.log("📋 Deployment Plan:");
  
  // Filter scripts based on mode
  const scriptsToRun = MULTI_CHAIN_MODE 
    ? SCRIPTS 
    : SCRIPTS.filter(s => !s.multiChain);
  
  scriptsToRun.forEach((script, index) => {
    const status = script.required ? "Required" : "Optional";
    const network = script.network || "Multi-network";
    const mode = script.multiChain ? "[Multi-Chain]" : "[Basic]";
    console.log(`   ${index + 1}. ${script.name} (${network}) - ${status} ${mode}`);
  });
  console.log("\n");

  const results = [];
  let failedCount = 0;

  for (let i = 0; i < scriptsToRun.length; i++) {
    const script = scriptsToRun[i];
    
    console.log(`\n[${i + 1}/${scriptsToRun.length}] Starting: ${script.name}`);
    
    const success = runScript(script.script, script.network);
    
    results.push({
      name: script.name,
      success,
      multiChain: script.multiChain || false
    });

    if (!success) {
      failedCount++;
      if (script.required) {
        console.error(`\n❌ Required deployment failed: ${script.name}`);
        console.error("Cannot continue with remaining deployments.");
        break;
      } else {
        console.log(`\n⚠️  Optional deployment failed: ${script.name}`);
        console.log("Continuing with remaining deployments...");
      }
    }

    // Small delay between deployments
    if (i < scriptsToRun.length - 1) {
      console.log("\n⏳ Waiting 3 seconds before next deployment...\n");
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }

  // Display final summary
  console.log("\n");
  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                       DEPLOYMENT SUMMARY                                   ║");
  console.log("╚════════════════════════════════════════════════════════════════════════════╝");
  console.log("\n");

  results.forEach((result, index) => {
    const status = result.success ? "✅ SUCCESS" : "❌ FAILED";
    console.log(`${index + 1}. ${result.name}: ${status}`);
  });

  console.log("\n");

  // Load and display all deployments
  const deployments = loadDeployments();
  
  if (Object.keys(deployments).length > 0) {
    console.log("📝 Deployed Contracts:\n");
    
    if (deployments.fuji) {
      console.log("Fuji C-Chain:");
      Object.entries(deployments.fuji).forEach(([key, value]) => {
        console.log(`  • ${key}: ${value.address}`);
      });
      console.log("");
    }
    
    if (deployments.condor) {
      console.log("Condor Chain:");
      Object.entries(deployments.condor).forEach(([key, value]) => {
        console.log(`  • ${key}: ${value.address}`);
      });
      console.log("");
    }
  }

  console.log("\n");

  if (failedCount === 0) {
    console.log("🎉 All deployments completed successfully!");
  } else {
    console.log(`⚠️  Deployment completed with ${failedCount} failure(s).`);
    console.log("Please check the logs above for details.");
  }

  console.log("\n💡 Next Steps:");
  console.log("   1. Review deployment addresses in deployments.json");
  console.log("   2. Update Teleporter addresses if needed");
  console.log("   3. Test token transfers using the transfer scripts");
  console.log("   4. See docs/USAGE.md for usage examples");
  
  if (!MULTI_CHAIN_MODE) {
    console.log("\n💡 Multi-Chain Mode:");
    console.log("   To deploy bridges to Dispatch and Echo:");
    console.log("   MULTI_CHAIN=true npm run deploy:all");
    console.log("   Or run individual scripts:");
    console.log("   npm run deploy:condor-dispatch");
    console.log("   npm run deploy:condor-echo");
    console.log("   npm run deploy:usdc-dispatch");
    console.log("   npm run deploy:usdc-echo");
  }
  
  console.log("\n");
}


main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Master deployment failed:", error);
    process.exit(1);
  });

