import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * 订单簿深度数据
 */
export interface OrderBookLevel {
  price: number;
  amount: number;
}

/**
 * 订单簿数据
 */
export interface OrderBook {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  spread?: number;
  lastUpdate?: number;
}

/**
 * 最新成交数据
 */
export interface Trade {
  id: string;
  price: number;
  amount: number;
  isYes: boolean;
  timestamp: number;
  side: 'buy' | 'sell';
}

/**
 * K 线数据
 */
export interface KLine {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface MarketDataState {
  orderbook: OrderBook | null;
  trades: Trade[];
  klines: Map<string, KLine[]>;
  connected: boolean;
  error: string | null;
}

const WS_URL = 'ws://localhost:8080/ws/market';

/**
 * 连接后端 WebSocket 并维护市场数据的 Hook
 */
export function useMarketData(marketId: number) {
  const [state, setState] = useState<MarketDataState>({
    orderbook: null,
    trades: [],
    klines: new Map(),
    connected: false,
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const heartbeatRef = useRef<NodeJS.Timeout>();

  /**
   * 发送订阅消息
   */
  const subscribe = useCallback((ws: WebSocket) => {
    const subscribeMsg = {
      action: 'subscribe',
      marketId,
      channels: ['orderbook', 'trades', 'kline'],
    };
    ws.send(JSON.stringify(subscribeMsg));
  }, [marketId]);

  /**
   * 处理 WebSocket 消息
   */
  const handleMessage = useCallback((data: string) => {
    try {
      const msg = JSON.parse(data);
      
      switch (msg.type) {
        case 'orderbook':
          setState(prev => ({
            ...prev,
            orderbook: {
              bids: msg.data.bids.map((l: any) => ({
                price: Number(l.price),
                amount: Number(l.amount),
              })),
              asks: msg.data.asks.map((l: any) => ({
                price: Number(l.price),
                amount: Number(l.amount),
              })),
              spread: msg.data.spread,
              lastUpdate: Date.now(),
            },
          }));
          break;

        case 'trade':
          setState(prev => ({
            ...prev,
            trades: [msg.data, ...prev.trades].slice(0, 100),
          }));
          break;

        case 'kline':
          setState(prev => {
            const klines = new Map(prev.klines);
            const interval = msg.data.interval || '1m';
            const existing = klines.get(interval) || [];
            klines.set(interval, [...existing, msg.data]);
            return { ...prev, klines };
          });
          break;

        case 'error':
          setState(prev => ({ ...prev, error: msg.message }));
          break;
      }
    } catch (err) {
      console.error('Failed to parse message:', err);
    }
  }, []);

  /**
   * 连接 WebSocket
   */
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const ws = new WebSocket(WS_URL);
      
      ws.onopen = () => {
        console.log('WebSocket connected');
        setState(prev => ({ ...prev, connected: true, error: null }));
        subscribe(ws);
        
        // 启动心跳
        heartbeatRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ action: 'ping' }));
          }
        }, 30000);
      };

      ws.onmessage = (event) => {
        handleMessage(event.data);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setState(prev => ({ ...prev, connected: false }));
        
        if (heartbeatRef.current) {
          clearInterval(heartbeatRef.current);
        }
        
        // 自动重连
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('Reconnecting...');
          connect();
        }, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setState(prev => ({ ...prev, error: 'Connection error' }));
      };

      wsRef.current = ws;
    } catch (err) {
      setState(prev => ({ ...prev, error: 'Failed to connect' }));
    }
  }, [subscribe, handleMessage]);

  /**
   * 断开连接
   */
  const disconnect = useCallback(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
    }
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setState(prev => ({ ...prev, connected: false }));
  }, []);

  // 自动连接
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return {
    ...state,
    connect,
    disconnect,
  };
}
