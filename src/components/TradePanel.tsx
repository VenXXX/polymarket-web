'use client';

import { useState, useCallback } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { useOrderSignature, createOrder, type Order } from '@/hooks/useOrderSignature';
import { useMarketData } from '@/hooks/useMarketData';

interface TradePanelProps {
  marketId: number;
  question: string;
}

type OrderSide = 'YES' | 'NO';
type OrderType = 'limit' | 'market';

export function TradePanel({ marketId, question }: TradePanelProps) {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();
  const { signOrder, isSigning } = useOrderSignature();
  const { orderbook, trades, connected } = useMarketData(marketId);

  const [side, setSide] = useState<OrderSide>('YES');
  const [orderType, setOrderType] = useState<OrderType>('limit');
  const [price, setPrice] = useState<string>('5000');
  const [amount, setAmount] = useState<string>('100');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  /**
   * 处理下单
   */
  const handleSubmitOrder = useCallback(async () => {
    if (!address) {
      setError('Please connect wallet first');
      return;
    }

    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      // 1. 创建订单对象
      const isYes = side === 'YES';
      const order: Order = createOrder(
        address,
        marketId,
        Number(amount),
        Number(price),
        isYes,
        Date.now() // nonce 使用时间戳
      );

      // 2. 唤起 MetaMask 签名
      const signature = await signOrder(order);
      
      if (!signature) {
        throw new Error('Failed to sign order');
      }

      // 3. POST 到后端
      const response = await fetch('http://localhost:8080/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: `order_${Date.now()}`,
          marketId: order.marketId,
          maker: order.maker,
          amount: amount,
          price: price,
          isYes: order.isYes,
          nonce: order.nonce,
          signature: signature,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to submit order');
      }

      const result = await response.json();
      setSuccess(`Order submitted successfully! Order ID: ${result.orderId}`);
      
      // 清空表单
      setAmount('100');
      
    } catch (err) {
      console.error('Order submission error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsSubmitting(false);
    }
  }, [address, marketId, side, price, amount, signOrder]);

  /**
   * 计算预估成本
   */
  const estimatedCost = Number(amount) * (Number(price) / 10000);

  return (
    <div className="bg-gray-800 rounded-lg p-6 shadow-xl">
      {/* 市场信息 */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-2">{question}</h2>
        <div className="flex items-center gap-2 text-sm">
          <span className={`px-2 py-1 rounded ${connected ? 'bg-green-600' : 'bg-red-600'}`}>
            {connected ? 'Live' : 'Disconnected'}
          </span>
          <span className="text-gray-400">Market #{marketId}</span>
        </div>
      </div>

      {/* 连接钱包 */}
      {!isConnected ? (
        <button
          onClick={() => connect({ connector: injected() })}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition"
        >
          Connect Wallet
        </button>
      ) : (
        <>
          {/* 订单类型选择 */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setOrderType('limit')}
              className={`flex-1 py-2 rounded ${
                orderType === 'limit' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-700 text-gray-300'
              }`}
            >
              Limit
            </button>
            <button
              onClick={() => setOrderType('market')}
              className={`flex-1 py-2 rounded ${
                orderType === 'market' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-700 text-gray-300'
              }`}
            >
              Market
            </button>
          </div>

          {/* 买卖选择 */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setSide('YES')}
              className={`flex-1 py-3 rounded font-bold ${
                side === 'YES' 
                  ? 'bg-green-600 text-white' 
                  : 'bg-gray-700 text-gray-300'
              }`}
            >
              YES
            </button>
            <button
              onClick={() => setSide('NO')}
              className={`flex-1 py-3 rounded font-bold ${
                side === 'NO' 
                  ? 'bg-red-600 text-white' 
                  : 'bg-gray-700 text-gray-300'
              }`}
            >
              NO
            </button>
          </div>

          {/* 价格输入 */}
          {orderType === 'limit' && (
            <div className="mb-4">
              <label className="block text-gray-400 text-sm mb-2">Price</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="5000"
                min="1"
                max="9999"
              />
              <p className="text-gray-500 text-xs mt-1">
                Price: ${(Number(price) / 10000).toFixed(4)} USDC
              </p>
            </div>
          )}

          {/* 数量输入 */}
          <div className="mb-4">
            <label className="block text-gray-400 text-sm mb-2">Amount (USDC)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="100"
              min="1"
            />
          </div>

          {/* 预估成本 */}
          <div className="mb-4 p-3 bg-gray-700 rounded-lg">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Estimated Cost</span>
              <span className="text-white font-bold">{estimatedCost.toFixed(2)} USDC</span>
            </div>
          </div>

          {/* 提交按钮 */}
          <button
            onClick={handleSubmitOrder}
            disabled={isSubmitting || isSigning}
            className={`w-full font-bold py-3 px-4 rounded-lg transition ${
              side === 'YES'
                ? 'bg-green-600 hover:bg-green-700'
                : 'bg-red-600 hover:bg-red-700'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isSigning ? 'Signing...' : isSubmitting ? 'Submitting...' : `Buy ${side}`}
          </button>

          {/* 错误信息 */}
          {error && (
            <div className="mt-4 p-3 bg-red-900/50 text-red-300 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* 成功信息 */}
          {success && (
            <div className="mt-4 p-3 bg-green-900/50 text-green-300 rounded-lg text-sm">
              {success}
            </div>
          )}

          {/* 断开连接 */}
          <button
            onClick={() => disconnect()}
            className="w-full mt-4 text-gray-400 hover:text-white text-sm"
          >
            Disconnect ({address?.slice(0, 6)}...{address?.slice(-4)})
          </button>
        </>
      )}

      {/* 订单簿 */}
      {orderbook && (
        <div className="mt-6 pt-6 border-t border-gray-700">
          <h3 className="text-lg font-bold text-white mb-3">Order Book</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-green-400 text-sm font-bold mb-2">Bids</h4>
              <div className="space-y-1">
                {orderbook.bids.slice(0, 5).map((bid, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-green-400">{(bid.price / 10000).toFixed(4)}</span>
                    <span className="text-gray-300">{bid.amount}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-red-400 text-sm font-bold mb-2">Asks</h4>
              <div className="space-y-1">
                {orderbook.asks.slice(0, 5).map((ask, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-red-400">{(ask.price / 10000).toFixed(4)}</span>
                    <span className="text-gray-300">{ask.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
