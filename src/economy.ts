export type ResourceKey = "money" | "food" | "steel" | "oil" | "power";
export type BuildingType = "farm" | "factory" | "oil_well" | "power_plant" | "city" | "port";

export type EconomyState = {
  money: number;
  food: number;
  steel: number;
  oil: number;
  power: number;
  population: number;
  happiness: number;
  tick: number;
};

export type Building = { type: BuildingType; cellId: string; level: number };

export const BUILDINGS: Record<BuildingType, {
  name: string;
  icon: string;
  cost: Partial<Record<ResourceKey, number>>;
  output: Partial<Record<ResourceKey, number>>;
  upkeep: number;
  description: string;
}> = {
  farm: { name: "농장", icon: "🌾", cost: { money: 350, steel: 10 }, output: { food: 42 }, upkeep: 2, description: "식량 +42 / 틱" },
  factory: { name: "공장", icon: "🏭", cost: { money: 650, steel: 35 }, output: { steel: 18, money: 18 }, upkeep: 7, description: "철강 +18, 세금 +18 / 틱" },
  oil_well: { name: "유전", icon: "🛢️", cost: { money: 550, steel: 25 }, output: { oil: 22 }, upkeep: 5, description: "석유 +22 / 틱" },
  power_plant: { name: "발전소", icon: "⚡", cost: { money: 700, steel: 40, oil: 10 }, output: { power: 45 }, upkeep: 8, description: "전력 +45 / 틱" },
  city: { name: "도시", icon: "🏙️", cost: { money: 900, steel: 55 }, output: { money: 35 }, upkeep: 10, description: "세금 +35, 인구 수용력 +5,000 / 틱" },
  port: { name: "항구", icon: "⚓", cost: { money: 800, steel: 45 }, output: { money: 20 }, upkeep: 6, description: "무역 수입 +20 / 틱 (해안 판정은 후속 구현)" },
};

export const initialEconomy = (): EconomyState => ({
  money: 2500, food: 900, steel: 300, oil: 180, power: 120,
  population: 1000, happiness: 75, tick: 0,
});

export function canAfford(economy: EconomyState, type: BuildingType): boolean {
  return Object.entries(BUILDINGS[type].cost).every(([key, amount]) =>
    economy[key as ResourceKey] >= (amount ?? 0)
  );
}

export function payBuildingCost(economy: EconomyState, type: BuildingType): EconomyState {
  const next = { ...economy };
  for (const [key, amount] of Object.entries(BUILDINGS[type].cost)) {
    const resource = key as ResourceKey;
    next[resource] -= amount ?? 0;
  }
  return next;
}

/** One economy tick represents five seconds of game time. */
export function simulateEconomyTick(
  current: EconomyState,
  buildings: Building[],
  ownedTerritories: number,
): EconomyState {
  const next = { ...current, tick: current.tick + 1 };
  let money = 12 + ownedTerritories * 8;
  let food = 0, steel = 0, oil = 0, power = 0, upkeep = 0;
  let cityCount = 0;
  for (const building of buildings) {
    const config = BUILDINGS[building.type];
    const multiplier = Math.max(1, building.level);
    money += (config.output.money ?? 0) * multiplier;
    food += (config.output.food ?? 0) * multiplier;
    steel += (config.output.steel ?? 0) * multiplier;
    oil += (config.output.oil ?? 0) * multiplier;
    power += (config.output.power ?? 0) * multiplier;
    upkeep += config.upkeep * multiplier;
    if (building.type === "city") cityCount += multiplier;
  }
  const foodDemand = Math.max(2, Math.ceil(next.population / 1800));
  const powerDemand = Math.max(1, Math.ceil(next.population / 2500));
  next.money = Math.max(0, Math.min(999999, next.money + money - upkeep));
  next.food = Math.max(0, Math.min(999999, next.food + food - foodDemand));
  next.steel = Math.max(0, Math.min(999999, next.steel + steel));
  next.oil = Math.max(0, Math.min(999999, next.oil + oil));
  next.power = Math.max(0, Math.min(999999, next.power + power - powerDemand));
  const capacity = Math.max(5000, ownedTerritories * 2500 + cityCount * 5000);
  if (next.food > 0 && next.power > 0 && next.population < capacity) {
    next.population = Math.min(capacity, next.population + Math.max(1, Math.floor(next.population * 0.002)));
  } else if (next.food === 0 || next.power === 0) {
    next.population = Math.max(100, next.population - Math.ceil(next.population * 0.001));
  }
  const foodRatio = next.food > 0 ? 1 : 0;
  const powerRatio = next.power > 0 ? 1 : 0;
  next.happiness = Math.max(0, Math.min(100, next.happiness + (foodRatio && powerRatio ? 0.3 : -1.5)));
  return next;
}
