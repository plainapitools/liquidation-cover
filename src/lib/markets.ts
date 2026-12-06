// Perp symbol -> CoinGecko coin id (+ Solana mint where the token lives on Solana).
// Built 2026-12-06 with CoinGecko /search and /coins/list?include_platform=true, then verified by price:
// the CoinGecko spot price had to be within 12% of the Pacifica perp mark (x1000 for the "k" contracts).
// Stocks, commodities and FX perps on Pacifica have no CoinGecko spot market and are not covered.
export type Spec = { id: string; mint?: string; scale?: number };

const WSOL = "So11111111111111111111111111111111111111112";
const CBBTC = "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij";
const WETH = "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs";

export const MARKETS: Record<string, Spec> = {
  SOL: { id: "solana", mint: WSOL },
  BTC: { id: "bitcoin", mint: CBBTC }, // Solana side = Coinbase wrapped BTC (cbBTC), the deepest BTC token on Solana
  ETH: { id: "ethereum", mint: WETH }, // Solana side = Wormhole wETH
  HYPE: { id: "hyperliquid" }, LIT: { id: "lighter" }, BNB: { id: "binancecoin" }, ZEC: { id: "zcash" }, AVAX: { id: "avalanche-2" },
  XMR: { id: "monero" }, XRP: { id: "ripple" }, ENA: { id: "ethena", mint: "72QvBVwpxqmheEPfaCwWSWqEFsUy3rhWt6JhQBMNTwD1" },
  UNI: { id: "uniswap" }, ZRO: { id: "layerzero" }, NEAR: { id: "near" }, PUMP: { id: "pump-fun", mint: "pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn" },
  DOGE: { id: "dogecoin" }, LTC: { id: "litecoin" }, FARTCOIN: { id: "fartcoin", mint: "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump" },
  WLD: { id: "worldcoin-wld" }, ADA: { id: "cardano" }, TAO: { id: "bittensor" },
  JUP: { id: "jupiter-exchange-solana", mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
  TRUMP: { id: "official-trump", mint: "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN" },
  kPEPE: { id: "pepe", scale: 1000 }, ASTER: { id: "aster-2" }, LINK: { id: "chainlink", mint: "LinkhB3afbBKb2EQQu7s7umdZceV3wcvAUJhQAfQ23L" },
  MON: { id: "monad" }, WLFI: { id: "world-liberty-financial", mint: "WLFinEv6ypjkczcS83FZqFpgFZYwQXutRbxGe7oC16g" },
  SUI: { id: "sui" }, ICP: { id: "internet-computer" }, AAVE: { id: "aave", mint: "AavE1kKKnesPw4MuRJmJ9jZs9QzEE8CPxQ3ViczUDfc1" },
  XPL: { id: "plasma" }, PENGU: { id: "pudgy-penguins", mint: "2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv" },
  LDO: { id: "lido-dao" }, CHIP: { id: "chip-2", mint: "chipCAT7vi5CZtbZsn9z7iMPXvFwyAnKz3QFu8XVuHm" }, BCH: { id: "bitcoin-cash" },
  PIPPIN: { id: "pippin", mint: "Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump" },
  VIRTUAL: { id: "virtual-protocol", mint: "3iQL8BFS2vE7mww4ehAqQHAsbmRNCrPxizWAT2Zfyr9y" },
  VVV: { id: "venice-token" }, STRK: { id: "starknet", mint: "HsRpHQn6VbyMs5b5j5SV6xQ2VvpvvCCzu19GjytVSCoz" },
  WIF: { id: "dogwifcoin", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" }, ARB: { id: "arbitrum" },
  "2Z": { id: "doublezero", mint: "J6pQQ3FAcJQeWPPGppWRb4nM8jU3wLyYbRrLh7feMfvd" }, CRV: { id: "curve-dao-token" },
  PONS: { id: "pons" }, KAITO: { id: "kaito" }, ZK: { id: "zksync" }, XTEN: { id: "extended-2" },
  kBONK: { id: "bonk", mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", scale: 1000 },
  USELESS: { id: "useless-3", mint: "Dz9mQ9NzkBcCsuGPFJ3r1bS4wgqKMHBPiVuniW8Mbonk" },
  MEGA: { id: "megaeth" }, kSHIB: { id: "shiba-inu", scale: 1000 },
};

/** Pool pairs counted as real depth: the other side must be one of these (SOL, USDC, USDT, cbBTC, wETH, wBTC). */
export const QUOTES = new Set([
  WSOL, "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", CBBTC, WETH,
  "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh",
]);
