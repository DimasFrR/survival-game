// Inventory and crafting. Three recipes, all built from what the valley
// gives: wood from pines, stone from boulders, food from bushes and wolves.
import { CONFIG } from './config.js';

export function createInventory() {
  return { wood: 0, stone: 0, berries: 0, meat: 0, gathered: 0, wolvesSlain: 0 };
}

export function canCraft(inventory, recipeKey) {
  const recipe = CONFIG.recipes[recipeKey];
  if (!recipe) return false;
  return inventory.wood >= recipe.wood && inventory.stone >= recipe.stone;
}

export function craftCost(inventory, recipeKey) {
  const recipe = CONFIG.recipes[recipeKey];
  if (!recipe) return null;
  return { wood: recipe.wood, stone: recipe.stone };
}

// Spend the materials. Returns true when the craft went through.
export function spendForCraft(inventory, recipeKey) {
  if (!canCraft(inventory, recipeKey)) return false;
  const recipe = CONFIG.recipes[recipeKey];
  inventory.wood -= recipe.wood;
  inventory.stone -= recipe.stone;
  return true;
}

// Eating and drinking. Berries and cooked meat fill hunger; the pond
// refills thirst. Returns the amount restored, 0 when nothing was eaten.
export function eatBerry(inventory, player) {
  if (inventory.berries <= 0 || player.hunger >= CONFIG.player.maxHunger) return 0;
  inventory.berries -= 1;
  const restored = Math.min(CONFIG.food.berryHunger, CONFIG.player.maxHunger - player.hunger);
  player.hunger += restored;
  return restored;
}

export function eatMeat(inventory, player) {
  if (inventory.meat <= 0 || player.hunger >= CONFIG.player.maxHunger) return 0;
  inventory.meat -= 1;
  const restored = Math.min(CONFIG.food.meatHunger, CONFIG.player.maxHunger - player.hunger);
  player.hunger += restored;
  return restored;
}

export function drinkWater(player) {
  if (player.thirst >= CONFIG.player.maxThirst) return 0;
  const restored = Math.min(CONFIG.food.drinkThirst, CONFIG.player.maxThirst - player.thirst);
  player.thirst += restored;
  return restored;
}
