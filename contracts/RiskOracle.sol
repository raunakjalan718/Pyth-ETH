// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@pythnetwork/pyth-sdk-solidity/IPyth.sol";

contract RiskOracle {
    IPyth internal pyth;
    
    // ETH/USD Feed on Sepolia
    bytes32 constant ETH_USD_PRICE_ID = 0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace;
    // BTC/USD Feed on Sepolia
    bytes32 constant BTC_USD_PRICE_ID = 0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43;

    constructor(address _pythAddress) {
        pyth = IPyth(_pythAddress);
    }

    function getCompositeRiskScore(bytes[] calldata priceUpdateData) public payable returns (uint256) {
        uint256 fee = pyth.getUpdateFee(priceUpdateData);
        pyth.updatePriceFeeds{value: fee}(priceUpdateData);

        PythStructs.Price memory ethPrice = pyth.getPriceUnsafe(ETH_USD_PRICE_ID);
        PythStructs.Price memory btcPrice = pyth.getPriceUnsafe(BTC_USD_PRICE_ID);

        // --- Advanced Risk Logic ---
        // 1. Price Factor (Inverse of ETH price, as before)
        uint256 ethPriceValue = _getUintPrice(ethPrice);
        uint256 priceFactor = (3000 * 10**8 * 1000) / (ethPriceValue > 0 ? ethPriceValue : 1);

        // 2. Volatility Factor (Relative price difference between ETH and BTC)
        // A wider gap might indicate higher volatility in the altcoin market.
        uint256 btcPriceValue = _getUintPrice(btcPrice);
        uint256 priceRatio = (ethPriceValue * 1000) / (btcPriceValue > 0 ? btcPriceValue : 1); // e.g., ETH is 5% of BTC price -> ratio is 50
        uint256 volatilityFactor = 1000 + (priceRatio > 50 ? (priceRatio - 50) * 10 : (50 - priceRatio) * 10);

        // 3. Composite Score (Weighted average)
        // 70% weight on price, 30% on volatility
        uint256 compositeScore = (priceFactor * 70 + volatilityFactor * 30) / 100;
        
        return compositeScore;
    }

    function _getUintPrice(PythStructs.Price memory price) internal pure returns (uint256) {
        if (price.price < 0) {
            return 0;
        }
        return uint256(int256(price.price));
    }
}