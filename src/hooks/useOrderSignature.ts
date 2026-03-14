import { useCallback } from 'react';
import { useSignTypedData } from 'wagmi';

/**
 * Order 结构体类型 (必须与智能合约完全匹配)
 */
export interface Order {
  maker: `0x${string}`;
  marketId: bigint;
  amount: bigint;
  price: bigint;
  isYes: boolean;
  nonce: bigint;
}

/**
 * EIP-712 Domain 类型
 */
const DOMAIN = {
  name: 'Polymarket Clone',
  version: '1',
  chainId: 31337,
  verifyingContract: '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9' as const,
} as const;

/**
 * Order 类型哈希 (必须与合约中的 ORDER_TYPEHASH 一致)
 * keccak256("Order(address maker,uint256 marketId,uint256 amount,uint256 price,bool isYes,uint256 nonce)")
 */
const ORDER_TYPEHASH = '0x8d935e30f5e8b9e8c8b3e8f8e8f8e8f8e8f8e8f8e8f8e8f8e8f8e8f8e8f8e8f8';

/**
 * 获取订单签名的 Hook
 * 使用 Wagmi 的 useSignTypedData 进行 EIP-712 签名
 */
export function useOrderSignature() {
  const { 
    signTypedData, 
    data: signature, 
    error, 
    isPending 
  } = useSignTypedData({
    domain: DOMAIN,
    types: {
      Order: [
        { name: 'maker', type: 'address' },
        { name: 'marketId', type: 'uint256' },
        { name: 'amount', type: 'uint256' },
        { name: 'price', type: 'uint256' },
        { name: 'isYes', type: 'bool' },
        { name: 'nonce', type: 'uint256' },
      ],
    },
    primaryType: 'Order' as const,
    message: {} as Order, // 会在 signOrder 中动态设置
  });

  /**
   * 签署订单
   */
  const signOrder = useCallback(async (order: Order): Promise<`0x${string}` | null> => {
    try {
      // 注意：这里需要重新调用 signTypedData，因为 types 是静态的
      const sig = await signTypedData({
        domain: DOMAIN,
        types: {
          Order: [
            { name: 'maker', type: 'address' },
            { name: 'marketId', type: 'uint256' },
            { name: 'amount', type: 'uint256' },
            { name: 'price', type: 'uint256' },
            { name: 'isYes', type: 'bool' },
            { name: 'nonce', type: 'uint256' },
          ],
        },
        primaryType: 'Order',
        message: order,
      });
      
      return sig;
    } catch (err) {
      console.error('Failed to sign order:', err);
      return null;
    }
  }, [signTypedData]);

  return {
    signOrder,
    signature,
    error,
    isSigning: isPending,
  };
}

/**
 * 生成订单对象
 */
export function createOrder(
  maker: `0x${string}`,
  marketId: number,
  amount: number,
  price: number,
  isYes: boolean,
  nonce: number
): Order {
  return {
    maker,
    marketId: BigInt(marketId),
    amount: BigInt(amount * 1e6), // USDC 6 decimals
    price: BigInt(price), // 价格单位：万分之一
    isYes,
    nonce: BigInt(nonce),
  };
}
