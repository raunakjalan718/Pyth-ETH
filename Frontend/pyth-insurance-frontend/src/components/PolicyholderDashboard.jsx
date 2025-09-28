import { useState } from 'react';
import { ethers } from 'ethers';
import { fetchPriceUpdateData } from '../utils/pyth';
import { ERC20_ABI, USDC_ADDRESS, PYTH_ABI, PYTH_CONTRACT_ADDRESS } from '../constants';

function PolicyholderDashboard({ insuranceVaultContract, signer }) {
    const [amount, setAmount] = useState('');
    const [days, setDays] = useState('30');
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handlePurchase = async (e) => {
        e.preventDefault();
        if (!insuranceVaultContract || !signer) {
            setMessage("Please connect your wallet first.");
            return;
        }
        setIsLoading(true);
        setMessage("Fetching Pyth price data...");
        
        try {
            const insuredAmount = ethers.parseUnits(amount, 6); // USDC has 6 decimals

            // 1. Fetch the off-chain price data from Pyth Hermes API
            const priceUpdateData = await fetchPriceUpdateData();

            // 2. Instantiate contracts needed for the transaction
            const pythContract = new ethers.Contract(PYTH_CONTRACT_ADDRESS, PYTH_ABI, signer);
            const usdcContract = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, signer);

            // 3. Get the required fee for the Pyth price update on-chain
            setMessage("Calculating update fee...");
            const pythFee = await pythContract.getUpdateFee(priceUpdateData);
            
            // 4. Calculate the premium (we need a view function on the contract for this - for now, we proceed)
            // In a real app, you'd call a `calculatePremium` view function here to show the user first.
            setMessage("Approving USDC transfer...");

            // 5. Approve the vault to spend our USDC for the premium
            // For simplicity, we approve a large amount. In a real app, you'd calculate the exact premium.
            const approveTx = await usdcContract.approve(insuranceVaultContract.target, ethers.MaxUint256);
            await approveTx.wait();
            
            setMessage("Purchasing policy... Please confirm in your wallet.");
            
            // 6. Call the purchasePolicy function
            const purchaseTx = await insuranceVaultContract.purchasePolicy(
                insuredAmount,
                days,
                priceUpdateData,
                pythFee,
                { value: pythFee } // Send the fee along with the transaction
            );

            await purchaseTx.wait();
            setMessage("Policy purchased successfully!");
            setAmount('');

        } catch (error) {
            console.error("Purchase failed:", error);
            setMessage(`Error: ${error.reason || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="dashboard">
            <h2>Buy Insurance Policy</h2>
            <form onSubmit={handlePurchase}>
                <div className="form-group">
                    <label>Amount to Insure (USDC)</label>
                    <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g., 1000" required />
                </div>
                <div className="form-group">
                    <label>Duration (Days)</label>
                    <input type="number" value={days} onChange={(e) => setDays(e.target.value)} placeholder="e.g., 30" required />
                </div>
                <button type="submit" disabled={isLoading}>
                    {isLoading ? "Processing..." : "Purchase Policy"}
                </button>
            </form>
            {message && <p className="message">{message}</p>}
        </div>
    );
}

export default PolicyholderDashboard;