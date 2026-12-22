import { macd } from 'ta-lib/js';
import type { Candle, Signal, StrategyParams, MarketType } from '../types.js';
import type { Strategy } from './types.js';

export const macdStrategy: Strategy = {
  id: 'macd',
  name: 'MACD',
  defaultParams: { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 },
  defaultInterval: '1h',

  analyze(candles: Candle[], params: StrategyParams, symbol: string, marketType: MarketType): Signal {
    const fastPeriod = params.fastPeriod as number;
    const slowPeriod = params.slowPeriod as number;
    const signalPeriod = params.signalPeriod as number;
    const base = { symbol, strategy: 'macd', price: candles.at(-1)?.close ?? 0, timestamp: Date.now(), marketType };
    if (candles.length < slowPeriod + signalPeriod) return { ...base, action: 'hold', confidence: 0 };
    const closes = candles.map((c) => c.close);
    const { outMacd, outMacdSignal } = macd(closes, { fastPeriod, slowPeriod, signalPeriod });
    const currentMacd = outMacd.at(-1);
    const currentSignal = outMacdSignal.at(-1);
    const prevMacd = outMacd.at(-2);
    const prevSignal = outMacdSignal.at(-2);
    if (!currentMacd || !currentSignal || !prevMacd || !prevSignal) return { ...base, action: 'hold', confidence: 0 };
    const currentHistogram = currentMacd - currentSignal;
    const prevHistogram = prevMacd - prevSignal;
    // Histogram as percentage of price — typical values are 0-0.5%
    // Map 0-0.3% → 0.3-0.9 confidence, capped at 1.0
    const histPct = Math.abs(currentHistogram) / base.price * 100;
    const confidence = Math.min(0.3 + histPct * 2, 1);
    if (prevHistogram <= 0 && currentHistogram > 0) return { ...base, action: 'buy', confidence };
    if (prevHistogram >= 0 && currentHistogram < 0) return { ...base, action: 'sell', confidence };
    return { ...base, action: 'hold', confidence: 0 };
  },
};
