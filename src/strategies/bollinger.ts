import { bbands } from 'ta-lib/js';
import type { Candle, Signal, StrategyParams, MarketType } from '../types.js';
import type { Strategy } from './types.js';

export const bollingerStrategy: Strategy = {
  id: 'bollinger',
  name: 'Bollinger Bands',
  defaultParams: { period: 20, stdDev: 2 },
  defaultInterval: '15m',

  analyze(candles: Candle[], params: StrategyParams, symbol: string, marketType: MarketType): Signal {
    const period = params.period as number;
    const stdDev = params.stdDev as number;
    const base = { symbol, strategy: 'bollinger', price: candles.at(-1)?.close ?? 0, timestamp: Date.now(), marketType };
    if (candles.length < period) return { ...base, action: 'hold', confidence: 0 };
    const closes = candles.map((c) => c.close);
    const { outUpperBand, outLowerBand } = bbands(closes, { timePeriod: period, nbDevUp: stdDev, nbDevDn: stdDev });
    const upper = outUpperBand.at(-1);
    const lower = outLowerBand.at(-1);
    if (upper === undefined || lower === undefined) return { ...base, action: 'hold', confidence: 0 };
    const price = candles.at(-1)!.close;
    const bandwidth = upper - lower;
    if (bandwidth === 0) return { ...base, action: 'hold', confidence: 0 };
    // Distance outside band as fraction of bandwidth → 0.4-1.0 confidence
    // Touching the band = 0.4, far outside = up to 1.0
    if (price <= lower) return { ...base, action: 'buy', confidence: Math.min(0.4 + ((lower - price) / bandwidth) * 3, 1) };
    if (price >= upper) return { ...base, action: 'sell', confidence: Math.min(0.4 + ((price - upper) / bandwidth) * 3, 1) };
    return { ...base, action: 'hold', confidence: 0 };
  },
};
