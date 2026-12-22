import { describe, it, expect } from 'vitest';
import { getStrategy } from '../src/index.js';
import type { Candle, Signal, StrategyParams } from '../src/index.js';

// The close goes up and down with a slow wave, so MACD gives buy and sell signals.
const candles: Candle[] = Array.from({ length: 100 }, (_, i) => {
  const close = 100 + Math.sin(i / 6) * 10;
  return { timestamp: i * 3_600_000, open: close, high: close + 1, low: close - 1, close, volume: 1000 };
});

function analyze(id: string, params: StrategyParams, count = candles.length): Signal {
  const strategy = getStrategy(id)!;
  return strategy.analyze(candles.slice(0, count), { ...strategy.defaultParams, ...params }, 'BTC/USDT', 'spot');
}

describe('Strategy parameters', () => {
  it.each([
    ['ma_crossover', { shortPeriod: 10.5 }],
    ['ma_crossover', { shortPeriod: 0 }],
    ['rsi', { period: 14.5 }],
    ['rsi', { period: 1 }],
    ['macd', { fastPeriod: 12.5 }],
    ['macd', { fastPeriod: 1 }],
    ['bollinger', { period: 20.5 }],
    ['bollinger', { period: 1 }],
  ])('%s throws an error for %o', (id, params) => {
    expect(() => analyze(id, params)).toThrow();
  });

  it('macd uses the TA-Lib defaults (12, 26, 9) for missing periods', () => {
    const macd = getStrategy('macd')!;
    const window = candles.slice(0, 55);
    const signal = macd.analyze(window, {}, 'BTC/USDT', 'spot');
    const expected = macd.analyze(window, { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 }, 'BTC/USDT', 'spot');
    expect([signal.action, signal.confidence]).toEqual([expected.action, expected.confidence]);
    expect(signal.action).not.toBe('hold');
  });

  it('macd uses the shorter period as the fast period', () => {
    const actions = new Set<string>();
    for (let count = 40; count <= candles.length; count++) {
      const signal = analyze('macd', {}, count);
      const swapped = analyze('macd', { fastPeriod: 26, slowPeriod: 12 }, count);
      expect([swapped.action, swapped.confidence]).toEqual([signal.action, signal.confidence]);
      actions.add(signal.action);
    }
    expect([...actions].sort()).toEqual(['buy', 'hold', 'sell']);
  });
});
