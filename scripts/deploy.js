const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // Addresses for Sepolia Testnet
  const pythContractAddress = "0x4305fb66699c3b2702d4d05cf36551390a4c7b26";
  const usdcTokenAddress = "0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8";

  // 1. Deploy INSURE Governance Token
  const InsuranceToken = await hre.ethers.getContractFactory("InsuranceToken");
  const insuranceToken = await InsuranceToken.deploy();
  await insuranceToken.waitForDeployment();
  console.log(`INSURE Token deployed to: ${insuranceToken.target}`);

  // 2. Deploy Upgraded RiskOracle
  const RiskOracle = await hre.ethers.getContractFactory("RiskOracle");
  const riskOracle = await RiskOracle.deploy(pythContractAddress);
  await riskOracle.waitForDeployment();
  console.log(`Upgraded RiskOracle deployed to: ${riskOracle.target}`);

  // 3. Deploy an initial InsuranceVault for USDC
  console.log("\nDeploying a USDC Insurance Vault...");
  const InsuranceVault = await hre.ethers.getContractFactory("InsuranceVault");
  const usdcVault = await InsuranceVault.deploy(riskOracle.target, usdcTokenAddress);
  await usdcVault.waitForDeployment();
  console.log(`USDC InsuranceVault deployed to: ${usdcVault.target}`);

  console.log("\nDeployment complete!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});