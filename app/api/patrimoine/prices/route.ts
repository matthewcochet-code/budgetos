import { NextResponse, type NextRequest } from 'next/server'

// Map des symboles crypto vers les IDs CoinGecko
const CRYPTO_IDS: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', BNB: 'binancecoin',
  SOL: 'solana', XRP: 'ripple', ADA: 'cardano',
  DOGE: 'dogecoin', AVAX: 'avalanche-2', DOT: 'polkadot',
  MATIC: 'matic-network', LINK: 'chainlink', UNI: 'uniswap',
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const symbols = searchParams.get('symbols')?.split(',') ?? []

  if (!symbols.length) return NextResponse.json({})

  const prices: Record<string, number> = {}

  // Prix crypto via CoinGecko (API publique, sans clé)
  const cryptoSymbols = symbols.filter(s => CRYPTO_IDS[s.toUpperCase()])
  if (cryptoSymbols.length > 0) {
    try {
      const ids = cryptoSymbols.map(s => CRYPTO_IDS[s.toUpperCase()]).join(',')
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=eur`,
        { next: { revalidate: 300 } } // cache 5 min
      )
      if (res.ok) {
        const data = await res.json()
        cryptoSymbols.forEach(s => {
          const id = CRYPTO_IDS[s.toUpperCase()]
          if (data[id]?.eur) prices[s.toUpperCase()] = data[id].eur
        })
      }
    } catch (e) {
      console.error('CoinGecko error:', e)
    }
  }

  return NextResponse.json(prices)
}
