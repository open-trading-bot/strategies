import { describe, it, expect } from 'vitest';
import { rsiStrategy } from '../src/strategies/rsi.js';
import type { Candle } from '../src/types.js';

function makeCandles(closes: number[]): Candle[] {
  return closes.map((close, i) => ({
    timestamp: Date.now() - (closes.length - i) * 60000, open: close, high: close + 5, low: close - 5, close, volume: 1000,
  }));
}

describe('RSI Strategy', () => {
  it('returns buy when RSI is oversold (< 30)', () => {
    const prices: number[] = [];
    let price = 100;
    for (let i = 0; i < 20; i++) { price -= 3; prices.push(price); }
    const signal = rsiStrategy.analyze(makeCandles(prices), rsiStrategy.defaultParams, 'ETH/USDT', 'spot');
    expect(signal.action).toBe('buy');
  });

  it('returns sell when RSI is overbought (> 70)', () => {
    const prices: number[] = [];
    let price = 100;
    for (let i = 0; i < 20; i++) { price += 3; prices.push(price); }
    const signal = rsiStrategy.analyze(makeCandles(prices), rsiStrategy.defaultParams, 'ETH/USDT', 'spot');
    expect(signal.action).toBe('sell');
  });

  it('returns hold when RSI is neutral', () => {
    const prices: number[] = [];
    for (let i = 0; i < 20; i++) { prices.push(100 + (i % 2 === 0 ? 1 : -1)); }
    const signal = rsiStrategy.analyze(makeCandles(prices), rsiStrategy.defaultParams, 'ETH/USDT', 'spot');
    expect(signal.action).toBe('hold');
  });

  it('returns hold with insufficient data', () => {
    const signal = rsiStrategy.analyze(makeCandles([100, 101]), rsiStrategy.defaultParams, 'ETH/USDT', 'spot');
    expect(signal.action).toBe('hold');
  });

  it('returns hold when the price does not change', () => {
    const signal = rsiStrategy.analyze(makeCandles(Array(100).fill(1.23)), rsiStrategy.defaultParams, 'ETH/USDT', 'spot');
    expect(signal.action).toBe('hold');
    expect(signal.confidence).toBe(0);
  });

  it('returns hold when RSI is below the limit by less than 0.005', () => {
    // RSI = 100 * 1836 / (1836 + 787) = 69.9962, from the sums of the gains and losses.
    const prices = [
      2972.7, 2987.6, 2971.2, 2998.3, 2981.0, 3009.2, 3018.9, 3023.5, 3006.4, 3025.8, 3049.6, 3053.3, 3077.2, 3105.5, 3077.6,
    ];
    const signal = rsiStrategy.analyze(makeCandles(prices), rsiStrategy.defaultParams, 'ETH/USDT', 'spot');
    expect(signal.action).toBe('hold');
  });
});
