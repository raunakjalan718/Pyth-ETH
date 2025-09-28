// The Price Feed ID for ETH/USD on Sepolia
const ETH_USD_PRICE_ID = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
// The Price Feed ID for BTC/USD on Sepolia
const BTC_USD_PRICE_ID = "0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43";

// The Hermes endpoint for EVM stable networks
const HERMES_ENDPOINT = "https://hermes.pyth.network";

export async function fetchPriceUpdateData() {
    const priceIds = [ETH_USD_PRICE_ID, BTC_USD_PRICE_ID];
    
    // Construct the URL for the Hermes API call
    const url = new URL("/api/latest_vaas", HERMES_ENDPOINT);
    priceIds.forEach((id) => url.searchParams.append("ids[]", id));

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const vaas = await response.json();

        // The VAA data is returned in binary format, base64-encoded.
        // We need to decode it and prepend "0x" for the smart contract.
        const priceUpdateData = vaas.map(vaa => "0x" + Buffer.from(vaa, "base64").toString("hex"));

        return priceUpdateData;

    } catch (error) {
        console.error("Failed to fetch price update data:", error);
        throw error;
    }
}