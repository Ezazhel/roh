import { describe, expect, it } from 'vitest';
import { createBus } from '@/core/bus';
import { getSeed } from '@/core/data/seeds';
import { getUpgrade } from '@/core/data/upgrades';
import { createFarm, farmModifiers } from '@/core/peasant/farm';
import { harvestYield } from '@/core/peasant/mastery';
import { buyUpgrade, isRevealed, nextCost, revealUpgrades } from '@/core/peasant/upgrades';

describe('bus', () => {
    it('delivers events to handlers until they are removed', () => {
        const bus = createBus<{ ping: number }>();
        const received: number[] = [];
        const off = bus.on('ping', (value) => received.push(value));
        bus.emit('ping', 1);
        off();
        bus.emit('ping', 2);
        expect(received).toEqual([1]);
    });
});

describe('upgrade requirements', () => {
    const baseYield = getUpgrade('baseYield')!;

    it('Semences vigoureuses shows once Gain de graines reaches level 5, and stays shown', () => {
        const farm = createFarm(2);
        farm.upgrades.seedYield = 4;
        expect(revealUpgrades({ levels: farm.upgrades, equipment: [] }, farm.revealedUpgrades)).toEqual([]);
        expect(isRevealed(baseYield, farm.revealedUpgrades)).toBe(false);

        farm.upgrades.seedYield = 5;
        expect(revealUpgrades({ levels: farm.upgrades, equipment: [] }, farm.revealedUpgrades)).toEqual(['baseYield']);
        expect(isRevealed(baseYield, farm.revealedUpgrades)).toBe(true);
        expect(revealUpgrades({ levels: farm.upgrades, equipment: [] }, farm.revealedUpgrades)).toEqual([]); // only once

        farm.upgrades.seedYield = 0; // e.g. a future prestige reset
        expect(isRevealed(baseYield, farm.revealedUpgrades)).toBe(true);
    });

    it('watering upgrades show once the watering can is owned', () => {
        const revealed: string[] = [];
        expect(revealUpgrades({ levels: {}, equipment: [] }, revealed)).toEqual([]);
        expect(revealUpgrades({ levels: {}, equipment: ['wateringCan'] }, revealed)).toEqual(['canRefill', 'wetSoil']);
    });

    it('upgrades without requirement are always shown', () => {
        expect(isRevealed(getUpgrade('seedYield')!, [])).toBe(true);
    });

    it('+1 base seed per level, before the yield bonus', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 50 };
        expect(nextCost(farm.upgrades, 'baseYield')).toBe(50);
        expect(buyUpgrade(farm.upgrades, wallet, 'baseYield')).toBe(true);
        expect(nextCost(farm.upgrades, 'baseYield')).toBe(100);
        farm.upgrades.seedYield = 4; // +20 %
        expect(harvestYield(getSeed('A')!, 0, farmModifiers(farm))).toBeCloseTo(3.6); // (2 + 1) × 1,2
    });
});
