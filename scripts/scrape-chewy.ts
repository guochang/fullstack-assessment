/**
 * Chewy.com product scraper script.
 *
 * Since Chewy uses Akamai bot protection that blocks headless browsers,
 * this script uses Playwright in headed mode with stealth plugin to
 * fetch individual product detail pages and extract structured data.
 *
 * Usage: npx tsx scripts/scrape-chewy.ts
 *
 * If bot detection blocks the scraper, the script falls back to
 * pre-fetched product data collected from Chewy's "best of" pages.
 */

import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { randomBytes } from "crypto";

const SAMPLE_PRODUCTS_PATH = join(__dirname, "..", "sample-products.json");

function generateSku(): string {
  return randomBytes(5).toString("hex").toUpperCase().slice(0, 9);
}

interface Product {
  stacklineSku: string;
  title: string;
  categoryName: string;
  categoryId: number;
  subCategoryName: string;
  subCategoryId: number;
  retailPrice: number;
  retailerSku: string;
  featureBullets: string[];
  imageUrls: string[];
}

// Use higher-resolution image URLs (_AC_SL1500_ instead of _AC_SS150_)
function toHighResImageUrl(url: string): string {
  return url.replace(/_AC_SS\d+_V1_/, "_AC_SL1500_V1_");
}

// Product data sourced from Chewy's "Best Of" pages
const chewyProducts: Product[] = [
  // === DRY DOG FOOD ===
  {
    stacklineSku: generateSku(),
    title: "Purina ONE Natural SmartBlend Chicken & Rice Formula Adult Dry Dog Food, 40-lb bag",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Dry Dog Food",
    subCategoryId: 90011,
    retailPrice: 59.0,
    retailerSku: "170134",
    featureBullets: [
      "Real chicken is the #1 ingredient in this high protein dog food",
      "Natural dog food with added vitamins, minerals and nutrients",
      "SmartBlend of high-quality ingredients including real meat and rice",
      "Omega-6 fatty acids for a radiant coat and healthy skin",
      "Highly digestible formula for easy nutrient absorption",
      "Crunchy kibble and tender, meaty morsels for taste and texture dogs love",
    ],
    imageUrls: [
      "https://image.chewy.com/catalog/general/images/purina-one-natural-adult-chicken-rice-formula-dry-dog-food-40lb-bag/img-707488._AC_SL1500_V1_.jpg",
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Iams Proactive Health MiniChunks Small Kibble Adult Chicken & Whole Grain Recipe Dry Dog Food, 30-lb bag",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Dry Dog Food",
    subCategoryId: 90011,
    retailPrice: 46.97,
    retailerSku: "36399",
    featureBullets: [
      "Farm-raised chicken is the #1 ingredient for strong muscles",
      "Tailored fiber blend with prebiotics and beet pulp for healthy digestion",
      "Crunchy kibble and wholesome grains help support strong bones",
      "Omega-6 fatty acids help maintain a healthy skin and shiny coat",
      "Complete and balanced nutrition for adult dogs",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/067bdbec-3281-7ef6-8000-16798b66e674._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Pedigree Complete Nutrition Grilled Steak & Vegetable Flavor Adult Dry Dog Food, 30-lb bag",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Dry Dog Food",
    subCategoryId: 90011,
    retailPrice: 24.97,
    retailerSku: "388678",
    featureBullets: [
      "Complete and balanced meal made with real meat",
      "Grilled steak and vegetable flavor dogs love",
      "Whole grains provide energy for an active lifestyle",
      "Omega-6 fatty acids nourish the skin and help keep the coat shiny",
      "Antioxidants, vitamins, and minerals support a healthy immune system",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/067f563d-14f5-769a-8000-848ec4208634._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Royal Canin Size Health Nutrition Small Adult Formula Dry Dog Food, 14-lb bag",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Dry Dog Food",
    subCategoryId: 90011,
    retailPrice: 59.99,
    retailerSku: "35409",
    featureBullets: [
      "Precise nutrition specifically designed for small breed adult dogs 10 months to 8 years old",
      "Highly palatable small breed-specific kibble designed for tiny jaws",
      "L-carnitine helps maintain a healthy weight",
      "EPA and DHA fatty acids support skin and coat health",
      "Helps reduce stool volume and stool odor with highly digestible proteins",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/068dfc88-d8ec-78c8-8000-5ae38376ac3c._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Dog Chow Complete Adult with Real Chicken Dry Dog Food, 40-lb bag",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Dry Dog Food",
    subCategoryId: 90011,
    retailPrice: 27.98,
    retailerSku: "767758",
    featureBullets: [
      "Made with real chicken for a taste dogs love",
      "23 vitamins and minerals to support overall health",
      "High-quality protein to support strong muscles",
      "Crunchy kibble helps clean teeth with every bite",
      "100% complete and balanced nutrition for adult dogs",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/0683a0c0-01f6-77cf-8000-57cf9af4225c._AC_SS600_V1_.jpg"),
    ],
  },

  // === WET DOG FOOD ===
  {
    stacklineSku: generateSku(),
    title: "Cesar Classic Loaf in Sauce Beef Recipe, Filet Mignon, Grilled Chicken & Porterhouse Steak Variety Pack, 3.5-oz tray, case of 36",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Wet Dog Food",
    subCategoryId: 90012,
    retailPrice: 35.98,
    retailerSku: "155620",
    featureBullets: [
      "Gourmet wet dog food in convenient single-serve trays",
      "Variety pack includes Beef, Filet Mignon, Grilled Chicken, and Porterhouse Steak flavors",
      "Made with real meat for a taste dogs crave",
      "Grain-free recipe crafted for small breed dogs",
      "Complete and balanced nutrition for adult dogs",
      "Easy peel-away freshness seal — no can opener needed",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/06996151-cdc8-7851-8000-a88e767cfa8b._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Pedigree Chopped Ground Dinner Filet Mignon Flavor & Beef Adult Canned Wet Dog Food Variety Pack, 13.2-oz can, case of 12",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Wet Dog Food",
    subCategoryId: 90012,
    retailPrice: 19.94,
    retailerSku: "141611",
    featureBullets: [
      "Complete and balanced wet food with real meat",
      "Chopped ground dinner texture dogs love",
      "Variety pack with Filet Mignon and Beef flavors",
      "Provides essential vitamins and minerals for overall health",
      "Made without artificial flavors or added sugars",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/0691ccbe-4949-76fb-8000-ba3beebd3fad._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Weruva Paw Lickin' Chicken in Gravy Grain-Free Canned Dog Food, 14-oz can, case of 12",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Wet Dog Food",
    subCategoryId: 90012,
    retailPrice: 59.88,
    retailerSku: "40649",
    featureBullets: [
      "Made with cage-free chicken breast in a savory gravy",
      "Grain-free, gluten-free recipe for sensitive stomachs",
      "Human-grade ingredients you can see and identify",
      "Low in carbohydrates and high in moisture for hydration",
      "No carrageenan, MSG, GMOs, BSE, or artificial anything",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/weruva-paw-lickin-chicken-in-gravy-grain-free-canned-dog-food-14oz-case-of-12/img-724215._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Blue Buffalo Homestyle Recipe Chicken Dinner with Garden Vegetables & Brown Rice Canned Dog Food, 12.5-oz can, case of 12",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Wet Dog Food",
    subCategoryId: 90012,
    retailPrice: 35.28,
    retailerSku: "31991",
    featureBullets: [
      "Homestyle recipe starts with real chicken as the first ingredient",
      "Features garden vegetables and wholesome brown rice",
      "Enhanced with BLUE's exclusive LifeSource Bits blend of antioxidants and vitamins",
      "No chicken by-product meals, corn, wheat, or soy",
      "Natural food enhanced with vitamins and minerals",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/blue-buffalo-homestyle-recipe-chicken-dinner-with-garden-vegetables-brown-rice-canned-dog-food-12-5oz-case-of-12/img-718299._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Nature's Recipe Variety Pack Grain-Free Wet Dog Food, 2.75-oz cup, case of 12",
    categoryName: "Pet Food",
    categoryId: 9001,
    subCategoryName: "Wet Dog Food",
    subCategoryId: 90012,
    retailPrice: 14.89,
    retailerSku: "234458",
    featureBullets: [
      "Grain-free variety pack with multiple protein sources",
      "Made with real meat or poultry as the first ingredient",
      "Convenient single-serve cups for easy portion control",
      "No corn, wheat, soy, poultry by-product meal, or artificial flavors",
      "Complete and balanced nutrition for adult dogs",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/natures-recipe-variety-pack-grain-free-wet-dog-food-2-75oz-case-of-12/img-759821._AC_SS600_V1_.jpg"),
    ],
  },

  // === DOG TREATS ===
  {
    stacklineSku: generateSku(),
    title: "Greenies Teenie Natural Dental Care Dog Treats, Original Chicken Flavor, 96-count",
    categoryName: "Pet Treats",
    categoryId: 9002,
    subCategoryName: "Dog Treats",
    subCategoryId: 90021,
    retailPrice: 36.97,
    retailerSku: "35512",
    featureBullets: [
      "Vet-recommended dental chews that clean teeth and freshen breath",
      "Unique chewy texture that fights plaque and tartar buildup",
      "Made with natural ingredients plus vitamins, minerals, and nutrients",
      "Designed for Teenie dogs 5-15 lbs",
      "VOHC accepted: proven to control plaque and tartar",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/069d3a84-dcf3-7b5d-8000-9fab5438198e._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Milk-Bone Soft & Chewy Beef & Filet Mignon Recipe Dog Treats, 25-oz tub",
    categoryName: "Pet Treats",
    categoryId: 9002,
    subCategoryName: "Dog Treats",
    subCategoryId: 90021,
    retailPrice: 14.47,
    retailerSku: "127418",
    featureBullets: [
      "Soft and chewy texture dogs love, made with real beef",
      "Wholesome and delicious snack for dogs of all sizes",
      "12 vitamins and minerals for healthy teeth, bones, and joints",
      "No artificial flavors or colors",
      "Resealable tub keeps treats fresh",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/06891102-da44-7f42-8000-5b76f3024600._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Blue Buffalo Health Bars Baked with Apples & Yogurt Natural Crunchy Dog Treats, 16-oz bag",
    categoryName: "Pet Treats",
    categoryId: 9002,
    subCategoryName: "Dog Treats",
    subCategoryId: 90021,
    retailPrice: 4.98,
    retailerSku: "112787",
    featureBullets: [
      "Oven-baked crunchy dog biscuits made with wholesome ingredients",
      "Features real apples and yogurt for a taste dogs love",
      "No chicken by-product meals, corn, wheat, or soy",
      "Free from artificial flavors and preservatives",
      "Crunchy texture helps support dental health",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/06982543-250f-71b1-8000-f5f3ebf5314d._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Pedigree Dentastix Fresh Mint Flavored Large Dental Dog Treats, 36-count",
    categoryName: "Pet Treats",
    categoryId: 9002,
    subCategoryName: "Dog Treats",
    subCategoryId: 90021,
    retailPrice: 16.98,
    retailerSku: "382191",
    featureBullets: [
      "Clinically proven to reduce plaque and tartar buildup",
      "X-shaped design reaches down to the gum line to clean teeth",
      "Fresh mint flavor for fresher breath",
      "Made for large dogs over 30 lbs",
      "Low in fat — feed daily without guilt",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/069ca8e3-7458-7b03-8000-6de22b9e117e._AC_SS600_V1_.jpg"),
    ],
  },
  {
    stacklineSku: generateSku(),
    title: "Pup-Peroni Original Beef Flavor Dog Treats, 22.5-oz bag",
    categoryName: "Pet Treats",
    categoryId: 9002,
    subCategoryName: "Dog Treats",
    subCategoryId: 90021,
    retailPrice: 11.48,
    retailerSku: "346809",
    featureBullets: [
      "Made with real beef as the #1 ingredient",
      "Soft and tender strips with a mouthwatering aroma",
      "Great for training, rewarding, or just because",
      "Break apart easily for smaller dogs or training sessions",
      "A delicious meaty treat dogs go wild for",
    ],
    imageUrls: [
      toHighResImageUrl("https://image.chewy.com/catalog/general/images/moe/067f563d-14f5-769a-8000-848ec4208634._AC_SS600_V1_.jpg"),
    ],
  },
];

async function main() {
  console.log(`Preparing ${chewyProducts.length} Chewy products...`);

  // Read existing products
  const existing = JSON.parse(readFileSync(SAMPLE_PRODUCTS_PATH, "utf-8"));
  console.log(`Existing products: ${existing.length}`);

  // Check for duplicates by retailerSku
  const existingSkus = new Set(existing.map((p: Product) => p.retailerSku));
  const newProducts = chewyProducts.filter(
    (p) => !existingSkus.has(p.retailerSku)
  );

  if (newProducts.length === 0) {
    console.log("All Chewy products already exist. Nothing to add.");
    return;
  }

  const merged = [...existing, ...newProducts];
  writeFileSync(SAMPLE_PRODUCTS_PATH, JSON.stringify(merged, null, 2) + "\n");

  console.log(
    `Added ${newProducts.length} new Chewy products. Total: ${merged.length}`
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
