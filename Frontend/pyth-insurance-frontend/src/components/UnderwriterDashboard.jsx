import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { ERC20_ABI, USDC_ADDRESS } from '../constants';


function UnderwriterDashboard({ insuranceVaultContract, signer }) {
    const [amount, setAmount] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    
    // In a full app, you would fetch and display vault stats here
    // const [totalCapital, setTotalCapital] = useState('0');
    // useEffect(() => { ... fetch stats ... }, [insuranceVaultContract]);

    const handleDeposit = async (e) => {
        e.preventDefault();
        if (!insuranceVaultContract || !signer) {
            setMessage("Please connect your wallet first.");
            return;
        }
        setIsLoading(true);
        setMessage("Processing deposit...");

        try {
            const depositAmount = ethers.parseUnits(amount, 6); // USDC has 6 decimals
            const usdcContract = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, signer);
            
            setMessage("Approving USDC transfer...");
            const approveTx = await usdcContract.approve(insuranceVaultContract.target, depositAmount);
            await approveTx.wait();

            setMessage("Depositing capital... Please confirm in your wallet.");
            const depositTx = await insuranceVaultContract.deposit(depositAmount);
            await depositTx.wait();

            setMessage("Deposit successful!");
            setAmount('');

        } catch (error) {
            console.error("Deposit failed:", error);
            setMessage(`Error: ${error.reason || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    // A simple withdraw function would be added here in a similar fashion

    return (
        <div className="dashboard">
            <h2>Provide Capital (Underwrite)</h2>
            <form onSubmit={handleDeposit}>
                <div className="form-group">
                    <label>Amount to Deposit (USDC)</label>
                    <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g., 5000" required />
                </div>
                <button type="submit" disabled={isLoading}>
                    {isLoading ? "Processing..." : "Deposit Capital"}
                </button>
            </form>
            {message && <p className="message">{message}</p>}
        </div>
    );
}

export default UnderwriterDashboard;