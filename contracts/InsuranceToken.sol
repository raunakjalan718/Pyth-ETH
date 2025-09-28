// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/utils/Nonces.sol"; // Import Nonces

// This contract is compatible with OpenZeppelin v5.x
contract InsuranceToken is ERC20, Ownable, ERC20Permit, ERC20Votes {
    
    constructor() 
        ERC20("InsuranceProtocol", "INSURE") 
        Ownable(msg.sender)
        ERC20Permit("InsuranceProtocol")
    {
        // The ERC20Votes constructor does not need arguments in this setup
    }

    // Function to allow the contract owner to create new tokens
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }

    // We must override _update because it's in both ERC20 and ERC20Votes.
    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Votes)
    {
        super._update(from, to, value);
    }

    // We must override nonces because it's in both ERC20Permit and Nonces.
    function nonces(address owner)
        public
        view
        override(ERC20Permit, Nonces)
        returns (uint256)
    {
        return super.nonces(owner);
    }
}