// 合约地址配置
export const CONTRACTS = {
  conditionalToken: '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9' as const,
  usdc: '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9' as const,
} as const;

export const CONDITIONAL_TOKEN_ABI = [
  {
    inputs: [{ name: '_collateralToken', type: 'address' }],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    inputs: [
      { name: '_question', type: 'string' },
      { name: '_oracle', type: 'address' },
    ],
    name: 'createCondition',
    outputs: [{ name: 'marketId', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'marketId', type: 'uint256' },
      { name: 'amount', type: 'uint256' },
    ],
    name: 'splitPosition',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;
