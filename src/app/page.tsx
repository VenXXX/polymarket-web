'use client';

import { TradePanel } from '@/components/TradePanel';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { config } from '@/lib/wagmi';

const queryClient = new QueryClient();

export default function Home() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <main className="min-h-screen bg-gray-900 text-white">
          <div className="container mx-auto px-4 py-8">
            {/* Header */}
            <header className="mb-8">
              <h1 className="text-4xl font-bold text-center mb-2">
                🔮 Polymarket Clone
              </h1>
              <p className="text-center text-gray-400">
                Decentralized Prediction Market
              </p>
            </header>

            {/* Market List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Market #0 */}
              <TradePanel
                marketId={0}
                question="Will ETH reach $5000 by EOY?"
              />
              
              {/* Market #1 */}
              <TradePanel
                marketId={1}
                question="Will BTC reach $100k in 2024?"
              />
              
              {/* Market #2 */}
              <TradePanel
                marketId={2}
                question="Will Fed cut rates in Q2?"
              />
            </div>

            {/* Footer */}
            <footer className="mt-12 text-center text-gray-500 text-sm">
              <p>Powered by Ethereum • Built with Next.js + Wagmi</p>
              <p className="mt-1">Contract: 0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9</p>
            </footer>
          </div>
        </main>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
