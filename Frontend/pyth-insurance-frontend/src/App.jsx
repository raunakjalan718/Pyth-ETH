import { useState } from 'react';
import { ethers } from 'ethers';
import PolicyholderDashboard from './components/PolicyholderDashboard';
import UnderwriterDashboard from './components/UnderwriterDashboard';
import { INSURANCE_VAULT_ABI, INSURANCE_VAULT_ADDRESS } from './constants';
import './App.css';

function App() {
    const [account, setAccount] = useState(null);
    const [signer, setSigner] = useState(null);
    const [insuranceVaultContract, setInsuranceVaultContract] = useState(null);
    const [activeTab, setActiveTab] = useState('policyholder');

    const connectWallet = async () => {
        if (window.ethereum) {
            try {
                const provider = new ethers.BrowserProvider(window.ethereum);
                const accounts = await provider.send("eth_requestAccounts", []);
                const signer = await provider.getSigner();
                
                setAccount(accounts[0]);
                setSigner(signer);

                const vaultContract = new ethers.Contract(INSURANCE_VAULT_ADDRESS, INSURANCE_VAULT_ABI, signer);
                setInsuranceVaultContract(vaultContract);

            } catch (error) {
                console.error("Error connecting to wallet:", error);
            }
        } else {
            alert("Please install MetaMask!");
        }
    };

    return (
        <div className="App">
            <header className="App-header">
                <h1>🛡️ DeFi Insurance Protocol</h1>
                {account ? (
                    <p className="wallet-info">Connected: {`${account.substring(0, 6)}...${account.substring(account.length - 4)}`}</p>
                ) : (
                    <button onClick={connectWallet} className="connect-button">Connect Wallet</button>
                )}
            </header>

            {account && (
                <main>
                    <div className="tabs">
                        <button onClick={() => setActiveTab('policyholder')} className={activeTab === 'policyholder' ? 'active' : ''}>Buy Insurance</button>
                        <button onClick={() => setActiveTab('underwriter')} className={activeTab === 'underwriter' ? 'active' : ''}>Provide Capital</button>
                    </div>

                    {activeTab === 'policyholder' && <PolicyholderDashboard insuranceVaultContract={insuranceVaultContract} signer={signer} />}
                    {activeTab === 'underwriter' && <UnderwriterDashboard insuranceVaultContract={insuranceVaultContract} signer={signer} />}
                </main>
            )}
        </div>
    );
}

export default App;