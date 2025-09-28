// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./RiskOracle.sol";

contract InsuranceVault is Ownable {
    using SafeERC20 for IERC20;

    struct Policy {
        address holder;
        uint256 insuredAmount;
        uint256 premiumPaid;
        uint64 startTime;
        uint64 endTime;
        bool isActive;
    }

    RiskOracle public riskOracle;
    IERC20 public asset; // The asset being underwritten (e.g., USDC, WETH)
    
    uint256 public totalUnderwritingCapital;
    uint256 public totalCapitalUsedForPolicies;
    
    uint256 public nextPolicyId;
    mapping(uint256 => Policy) public policies;
    mapping(address => uint256) public underwriterDeposits;
    
    uint256 private constant PREMIUM_BASE_DIVISOR = 10000;

    event CapitalDeposited(address indexed underwriter, uint256 amount);
    event CapitalWithdrawn(address indexed underwriter, uint256 amount);
    event PolicyPurchased(uint256 indexed policyId, address indexed holder, uint256 amount, uint256 premium);
    event ClaimPaid(uint256 indexed policyId, address indexed holder, uint256 payout);

    constructor(address _riskOracleAddress, address _assetAddress) Ownable(msg.sender) {
        riskOracle = RiskOracle(_riskOracleAddress);
        asset = IERC20(_assetAddress);
    }

    // --- Functions for Underwriters (LPs) ---
    function deposit(uint256 amount) external {
        require(amount > 0, "Amount must be greater than zero");
        totalUnderwritingCapital += amount;
        underwriterDeposits[msg.sender] += amount;
        asset.safeTransferFrom(msg.sender, address(this), amount);
        emit CapitalDeposited(msg.sender, amount);
    }

    function withdraw(uint256 amount) external {
        require(amount > 0, "Amount must be greater than zero");
        uint256 availableCapital = totalUnderwritingCapital - totalCapitalUsedForPolicies;
        require(availableCapital >= amount, "Withdrawal exceeds available capital");
        
        totalUnderwritingCapital -= amount;
        underwriterDeposits[msg.sender] -= amount;
        asset.safeTransfer(msg.sender, amount);
        emit CapitalWithdrawn(msg.sender, amount);
    }
    
    // --- Function for Policyholders ---
    function purchasePolicy(uint256 insuredAmount, uint256 durationInDays, bytes[] calldata priceUpdateData, uint256 pythFee) external {
        require(insuredAmount > 0, "Cannot insure zero amount");
        require((totalUnderwritingCapital - totalCapitalUsedForPolicies) >= insuredAmount, "Not enough capital in vault");

        uint256 riskScore = riskOracle.getCompositeRiskScore{value: pythFee}(priceUpdateData);
        uint256 premium = _calculatePremium(insuredAmount, riskScore);

        totalCapitalUsedForPolicies += insuredAmount;
        asset.safeTransferFrom(msg.sender, address(this), premium);

        uint256 policyId = nextPolicyId++;
        policies[policyId] = Policy({
            holder: msg.sender,
            insuredAmount: insuredAmount,
            premiumPaid: premium,
            startTime: uint64(block.timestamp),
            endTime: uint64(block.timestamp + (durationInDays * 1 days)),
            isActive: true
        });

        emit PolicyPurchased(policyId, msg.sender, insuredAmount, premium);
    }

    function _calculatePremium(uint256 insuredAmount, uint256 riskScore) internal view returns (uint256) {
        // Utilization Factor: Premium increases as more capital is used
        uint256 utilization = (totalCapitalUsedForPolicies * 1000) / totalUnderwritingCapital; // Scaled to 1000
        uint256 utilizationFactor = 1000 + utilization; // Starts at 1000 (1x), increases with utilization
        
        uint256 basePremium = (insuredAmount * riskScore) / PREMIUM_BASE_DIVISOR;
        return (basePremium * utilizationFactor) / 1000;
    }
    
    // --- Function for Claims (Governance Controlled) ---
    function payClaim(uint256 policyId) external onlyOwner {
        Policy storage policyToPay = policies[policyId];
        require(policyToPay.isActive, "Policy is not active");
        
        policyToPay.isActive = false;
        totalCapitalUsedForPolicies -= policyToPay.insuredAmount; // Free up the capital
        
        // Payout comes from the entire pool of capital
        asset.safeTransfer(policyToPay.holder, policyToPay.insuredAmount);
        emit ClaimPaid(policyId, policyToPay.holder, policyToPay.insuredAmount);
    }
}