import { PrismaClient, FitLabel, Gender } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface SeedProductInput {
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  fabricComposition: string;
  careInstructions: string;
  fitLabel: FitLabel;
  gender: Gender;
  categorySlug: string;
  collectionSlug: string;
  garmentGroup: "SHIRTS" | "TROUSERS" | "DRESSES";
  hsnCode: string;
  weightGrams: number;
  sellingPricePaise: bigint;
  compareAtPricePaise?: bigint;
  isFeatured?: boolean;
  colours: Array<{ name: string; hex: string; code: string }>;
  imageUrls: string[];
  tags: string[];
}

const SEED_PRODUCTS: SeedProductInput[] = [
  // === TIER 1: ACCESSIBLE EVERYDAY ESSENTIALS (₹790 – ₹1,890) ===
  {
    name: "Everyday Combed Cotton Tee",
    slug: "everyday-combed-cotton-tee",
    shortDescription: "210 GSM single-jersey combed Indian cotton tee with a clean crew neckline.",
    fullDescription:
      "Knitted from long-staple Suvin cotton in Tiruppur and cut and finished in our New Delhi atelier. Pre-shrunk and enzyme-washed for a soft matte drape that holds its collar shape wash after wash.",
    highlights: ["100% Combed Indian Cotton (210 GSM)", "Pre-shrunk Enzyme Wash", "Reinforced Rib Collar"],
    fabricComposition: "100% Combed Cotton Jersey",
    careInstructions: "Machine wash cold inside out. Dry flat in shade.",
    fitLabel: "REGULAR",
    gender: "UNISEX",
    categorySlug: "t-shirts-polos",
    collectionSlug: "everyday-essentials",
    garmentGroup: "SHIRTS",
    hsnCode: "6109",
    weightGrams: 220,
    sellingPricePaise: 79000n,
    compareAtPricePaise: 99000n,
    isFeatured: true,
    colours: [
      { name: "Chalk White", hex: "#F4F1EA", code: "CHK" },
      { name: "Charcoal", hex: "#2A2927", code: "CHR" },
      { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["tee", "cotton", "essential", "unisex", "everyday"],
  },
  {
    name: "Ribbed Everyday Tank Top",
    slug: "ribbed-everyday-tank-top",
    shortDescription: "Sculpted 2x2 micro-rib cotton-modal top designed for Indian summers.",
    fullDescription:
      "Cut with a high architectural scoop neck and wide bra-friendly straps. Our signature 2x2 rib provides gentle recovery without clinging.",
    highlights: ["95% Organic Cotton, 5% Elastane", "High-recovery 2x2 Rib", "Breathable Summer Weight"],
    fabricComposition: "95% Cotton, 5% Elastane",
    careInstructions: "Gentle cold machine wash. Do not tumble dry.",
    fitLabel: "SLIM",
    gender: "WOMEN",
    categorySlug: "t-shirts-polos",
    collectionSlug: "everyday-essentials",
    garmentGroup: "SHIRTS",
    hsnCode: "6109",
    weightGrams: 160,
    sellingPricePaise: 79000n,
    colours: [
      { name: "Espresso", hex: "#3D2E27", code: "ESP" },
      { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
      { name: "Ink Black", hex: "#181816", code: "BLK" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["ribbed", "top", "women", "summer", "essential"],
  },
  {
    name: "Heavyweight Pocket Tee",
    slug: "heavyweight-pocket-tee",
    shortDescription: "260 GSM boxy jersey tee with a mitred chest patch pocket.",
    fullDescription:
      "Substantial dry-hand cotton jersey engineered for warm weather structure. Dropped shoulder line and clean straight hem.",
    highlights: ["260 GSM Heavy Jersey", "Dropped Shoulder Boxy Cut", "Double-Needle Hemming"],
    fabricComposition: "100% Heavyweight Cotton",
    careInstructions: "Machine wash cold with similar colours.",
    fitLabel: "OVERSIZED",
    gender: "MEN",
    categorySlug: "t-shirts-polos",
    collectionSlug: "everyday-essentials",
    garmentGroup: "SHIRTS",
    hsnCode: "6109",
    weightGrams: 280,
    sellingPricePaise: 89000n,
    compareAtPricePaise: 119000n,
    isFeatured: true,
    colours: [
      { name: "Stone Olive", hex: "#6B6E58", code: "OLV" },
      { name: "Ink Black", hex: "#181816", code: "BLK" },
      { name: "Sandstone", hex: "#CBBFA8", code: "SND" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["heavyweight", "pocket tee", "men", "oversized"],
  },
  {
    name: "Soft Modal Crew Tee",
    slug: "soft-modal-crew-tee",
    shortDescription: "Silky beechwood modal-cotton blend with fluid everyday drape.",
    fullDescription:
      "Blends natural cotton breathability with beechwood modal lustre for work-to-evening versatility.",
    highlights: ["60% Cotton, 40% Tencel Modal", "Anti-Pilling Finish", "Minimalist Clean Placket"],
    fabricComposition: "60% Combed Cotton, 40% Modal",
    careInstructions: "Cold wash on gentle cycle. Steam lightly.",
    fitLabel: "REGULAR",
    gender: "WOMEN",
    categorySlug: "t-shirts-polos",
    collectionSlug: "everyday-essentials",
    garmentGroup: "SHIRTS",
    hsnCode: "6109",
    weightGrams: 190,
    sellingPricePaise: 99000n,
    colours: [
      { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
      { name: "Terracotta", hex: "#8C5E3C", code: "TER" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["modal", "tee", "women", "soft"],
  },
  {
    name: "Relaxed Cotton Lounge Short",
    slug: "relaxed-cotton-lounge-short",
    shortDescription: "French terry drawstring shorts with deep welt side pockets.",
    fullDescription:
      "Tailored above-knee length in unbrushed 320 GSM loop-back cotton terry. Equally suited to travel and studio mornings.",
    highlights: ["320 GSM Loopback Terry", "Concealed Internal Drawcord", "Deep Zip Coin Pocket"],
    fabricComposition: "100% Organic Cotton Terry",
    careInstructions: "Machine wash cold. Tumble dry low.",
    fitLabel: "RELAXED",
    gender: "MEN",
    categorySlug: "trousers",
    collectionSlug: "everyday-essentials",
    garmentGroup: "TROUSERS",
    hsnCode: "6203",
    weightGrams: 310,
    sellingPricePaise: 129000n,
    colours: [
      { name: "Heather Ash", hex: "#9E9B93", code: "ASH" },
      { name: "Charcoal", hex: "#2A2927", code: "CHR" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1565084888279-aff607ecce8c?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["shorts", "lounge", "men", "terry"],
  },
  {
    name: "Pique Knit Collar Polo",
    slug: "pique-knit-collar-polo",
    shortDescription: "Open-placket fine cotton pique polo with flat-knit collar.",
    fullDescription:
      "Eliminates bulky buttons with a clean Johnny collar placket. Fine honeycomb pique stays airy through humid Indian afternoons.",
    highlights: ["230 GSM Micro-Pique Cotton", "Buttonless Open Placket", "Side Hem Slits"],
    fabricComposition: "100% Mercerized Cotton Pique",
    careInstructions: "Machine wash cold. Reshape while damp.",
    fitLabel: "REGULAR",
    gender: "MEN",
    categorySlug: "t-shirts-polos",
    collectionSlug: "everyday-essentials",
    garmentGroup: "SHIRTS",
    hsnCode: "6105",
    weightGrams: 260,
    sellingPricePaise: 149000n,
    compareAtPricePaise: 189000n,
    colours: [
      { name: "Ecru", hex: "#EDE8DD", code: "ECR" },
      { name: "Deep Navy", hex: "#1F2A37", code: "NVY" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1626497764746-6dc36546b388?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["polo", "knit", "men", "collar"],
  },
  {
    name: "Poplin Sleeveless Day Blouse",
    slug: "poplin-sleeveless-day-blouse",
    shortDescription: "Crisp cotton poplin blouse with concealed placket and back box pleat.",
    fullDescription:
      "Designed for effortless layering under blazers or worn solo with high-waisted trousers.",
    highlights: ["80s Two-Ply Giza Poplin", "Concealed Mother-of-Pearl Placket", "French Seams"],
    fabricComposition: "100% Giza Cotton Poplin",
    careInstructions: "Cold wash, hang dry, warm steam iron.",
    fitLabel: "RELAXED",
    gender: "WOMEN",
    categorySlug: "shirts",
    collectionSlug: "everyday-essentials",
    garmentGroup: "SHIRTS",
    hsnCode: "6206",
    weightGrams: 170,
    sellingPricePaise: 149000n,
    colours: [
      { name: "Chalk White", hex: "#F4F1EA", code: "CHK" },
      { name: "Bronze Clay", hex: "#8C5E3C", code: "BRZ" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1564257631407-4deb1f99d992?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["blouse", "poplin", "women", "workwear"],
  },

  // === TIER 2: CORE CONTEMPORARY & TAILORED SEPARATES (₹1,990 – ₹3,490) ===
  {
    name: "Relaxed Poplin Shirt",
    slug: "relaxed-poplin-shirt",
    shortDescription: "Breathable Egyptian cotton poplin with a relaxed drop shoulder.",
    fullDescription:
      "A contemporary boxy silhouette tailored with French side seams, mother-of-pearl buttons, and an elongated curved hem. Designed with 6–8 cm of intended ease for Indian climate comfort.",
    highlights: ["100% Giza Cotton Poplin (80s Two-Ply)", "French Seam Stitching", "Mother-of-Pearl Buttons"],
    fabricComposition: "100% Giza Cotton Poplin",
    careInstructions: "Machine wash cold, line dry in shade. Warm iron.",
    fitLabel: "RELAXED",
    gender: "WOMEN",
    categorySlug: "shirts",
    collectionSlug: "monsoon-linen-edit",
    garmentGroup: "SHIRTS",
    hsnCode: "6206",
    weightGrams: 240,
    sellingPricePaise: 199000n,
    compareAtPricePaise: 249000n,
    isFeatured: true,
    colours: [
      { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
      { name: "Charcoal", hex: "#2A2927", code: "CHR" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["poplin", "shirt", "women", "relaxed", "bestseller"],
  },
  {
    name: "Boxy Poplin Camp Shirt",
    slug: "boxy-poplin-camp-shirt",
    shortDescription: "Short-sleeve architectural camp-collar shirt in crisp matte poplin.",
    fullDescription:
      "Pattern-graded in our New Delhi workshop with a flat revere collar, wide sleeves, and clean straight hem with side vents.",
    highlights: ["High-Twist Matte Cotton Poplin", "One-Piece Camp Collar", "Corozo Nut Buttons"],
    fabricComposition: "100% Combed Cotton Poplin",
    careInstructions: "Machine wash cold. Line dry.",
    fitLabel: "RELAXED",
    gender: "MEN",
    categorySlug: "shirts",
    collectionSlug: "monsoon-linen-edit",
    garmentGroup: "SHIRTS",
    hsnCode: "6205",
    weightGrams: 230,
    sellingPricePaise: 199000n,
    colours: [
      { name: "Chalk White", hex: "#F4F1EA", code: "CHK" },
      { name: "Warm Slate", hex: "#5C5852", code: "SLT" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["camp collar", "shirt", "men", "poplin"],
  },
  {
    name: "Relaxed European Linen Shirt",
    slug: "relaxed-european-linen-shirt",
    shortDescription: "165 GSM long-staple flax linen washed for immediate softness.",
    fullDescription:
      "Air-permeable European flax woven and tailored in India for effortless resort and everyday city wear.",
    highlights: ["100% European Flax Linen", "Garment-Washed Soft Finish", "Shell Buttons"],
    fabricComposition: "100% Pure Linen",
    careInstructions: "Gentle cold wash. Dry on hanger.",
    fitLabel: "RELAXED",
    gender: "WOMEN",
    categorySlug: "shirts",
    collectionSlug: "monsoon-linen-edit",
    garmentGroup: "SHIRTS",
    hsnCode: "6206",
    weightGrams: 250,
    sellingPricePaise: 229000n,
    compareAtPricePaise: 279000n,
    isFeatured: true,
    colours: [
      { name: "Undyed Flax", hex: "#D8CFC0", code: "FLX" },
      { name: "Stone Olive", hex: "#6B6E58", code: "OLV" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["linen", "shirt", "women", "monsoon"],
  },
  {
    name: "Everyday Textured Oxford Shirt",
    slug: "everyday-textured-oxford-shirt",
    shortDescription: "Basketweave cotton Oxford with classic button-down collar and locker loop.",
    fullDescription:
      "Cut for an upright collar roll whether worn open or buttoned. Built with single-needle side seams (18 stitches per inch).",
    highlights: ["Heavy Basketweave Cotton Oxford", "18 SPI Single-Needle Stitching", "Back Box Pleat"],
    fabricComposition: "100% Cotton Oxford",
    careInstructions: "Machine wash cold. Warm iron.",
    fitLabel: "REGULAR",
    gender: "MEN",
    categorySlug: "shirts",
    collectionSlug: "everyday-essentials",
    garmentGroup: "SHIRTS",
    hsnCode: "6205",
    weightGrams: 300,
    sellingPricePaise: 249000n,
    colours: [
      { name: "Ice Blue", hex: "#D6E2EA", code: "ICE" },
      { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
      { name: "Chalk White", hex: "#F4F1EA", code: "CHK" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["oxford", "shirt", "men", "workwear"],
  },
  {
    name: "Relaxed Linen Drawstring Chino",
    slug: "relaxed-linen-drawstring-chino",
    shortDescription: "Tapered linen-cotton trouser with concealed elasticated rear waist.",
    fullDescription:
      "Combines tailored front-pleat dressiness with the ease of an internal drawcord. Ideal for humid climates and travel.",
    highlights: ["55% Linen, 45% Combed Cotton", "Concealed Internal Drawcord", "Buttoned Welt Back Pockets"],
    fabricComposition: "55% European Linen, 45% Cotton",
    careInstructions: "Machine wash cold gentle cycle.",
    fitLabel: "RELAXED",
    gender: "MEN",
    categorySlug: "trousers",
    collectionSlug: "monsoon-linen-edit",
    garmentGroup: "TROUSERS",
    hsnCode: "6203",
    weightGrams: 380,
    sellingPricePaise: 299000n,
    isFeatured: true,
    colours: [
      { name: "Sandstone", hex: "#CBBFA8", code: "SND" },
      { name: "Charcoal", hex: "#2A2927", code: "CHR" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["chino", "linen", "trousers", "men"],
  },
  {
    name: "Column Midi Shirt Dress",
    slug: "column-midi-shirt-dress",
    shortDescription: "Fluid belted midi shirt dress in breathable Tencel-linen twill.",
    fullDescription:
      "Clean straight column silhouette with deep side-seam pockets, detachable tonal waist belt, and subtle side hem slits.",
    highlights: ["70% Tencel Lyocell, 30% Linen", "Deep Side-Seam Pockets", "Removable Waist Tie"],
    fabricComposition: "70% Tencel, 30% Linen",
    careInstructions: "Dry clean or cold hand wash.",
    fitLabel: "RELAXED",
    gender: "WOMEN",
    categorySlug: "dresses",
    collectionSlug: "monsoon-linen-edit",
    garmentGroup: "DRESSES",
    hsnCode: "6204",
    weightGrams: 340,
    sellingPricePaise: 299000n,
    compareAtPricePaise: 359000n,
    isFeatured: true,
    colours: [
      { name: "Bronze Clay", hex: "#8C5E3C", code: "BRZ" },
      { name: "Ink Black", hex: "#181816", code: "BLK" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["dress", "midi", "women", "tencel", "linen"],
  },
  {
    name: "Wide Pleat Tailored Trouser",
    slug: "wide-pleat-tailored-trouser",
    shortDescription: "High-rise double-pleat wide-leg trouser in crisp wool-viscose suiting.",
    fullDescription:
      "Fluid full-length drape engineered with tailored French waistband construction, horn buttons, and blind-stitched hems.",
    highlights: ["Double Front Pleats", "French Hook-and-Bar Waistband", "Breathable Half-Lining"],
    fabricComposition: "68% Viscose, 28% Cotton, 4% Elastane",
    careInstructions: "Dry clean recommended for crisp crease retention.",
    fitLabel: "RELAXED",
    gender: "UNISEX",
    categorySlug: "trousers",
    collectionSlug: "atelier-capsule",
    garmentGroup: "TROUSERS",
    hsnCode: "6203",
    weightGrams: 460,
    sellingPricePaise: 349000n,
    isFeatured: true,
    colours: [
      { name: "Charcoal", hex: "#2A2927", code: "CHR" },
      { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["trousers", "pleated", "wide leg", "tailored"],
  },
  {
    name: "Tiered Cotton Poplin Maxi Dress",
    slug: "tiered-cotton-poplin-maxi-dress",
    shortDescription: "Volume-graded gathered maxi dress in crisp fine-yarn cotton.",
    fullDescription:
      "Breathable summer volume balanced with a clean square neckline and concealed back zip closure.",
    highlights: ["100% Fine-Yarn Cotton Poplin", "Cotton Voile Lining", "Side Seam Pockets"],
    fabricComposition: "100% Cotton Poplin",
    careInstructions: "Cold gentle wash, line dry in shade.",
    fitLabel: "RELAXED",
    gender: "WOMEN",
    categorySlug: "dresses",
    collectionSlug: "monsoon-linen-edit",
    garmentGroup: "DRESSES",
    hsnCode: "6204",
    weightGrams: 410,
    sellingPricePaise: 349000n,
    colours: [
      { name: "Chalk White", hex: "#F4F1EA", code: "CHK" },
      { name: "Terracotta", hex: "#8C5E3C", code: "TER" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1572804013427-4d7ca7268217?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["maxi", "dress", "poplin", "women"],
  },

  // === TIER 3: ELEVATED CAPSULE, CO-ORDS & OUTERWEAR (₹3,490 – ₹5,490) ===
  {
    name: "Structured Heavy Linen Overshirt",
    slug: "structured-heavy-linen-overshirt",
    shortDescription: "310 GSM twill-woven linen chore jacket with concealed placket.",
    fullDescription:
      "Functions as a crisp outer layer over tees or buttoned as a standalone statement shirt. Crafted with internal bound seams and deep utility pockets.",
    highlights: ["310 GSM Heavy Twill Linen", "Internal French-Bound Seams", "Corozo Matte Buttons"],
    fabricComposition: "100% Heavyweight Linen Twill",
    careInstructions: "Dry clean or cold hand wash.",
    fitLabel: "RELAXED",
    gender: "MEN",
    categorySlug: "coords-outerwear",
    collectionSlug: "atelier-capsule",
    garmentGroup: "SHIRTS",
    hsnCode: "6201",
    weightGrams: 540,
    sellingPricePaise: 429000n,
    compareAtPricePaise: 499000n,
    isFeatured: true,
    colours: [
      { name: "Stone Olive", hex: "#6B6E58", code: "OLV" },
      { name: "Espresso", hex: "#3D2E27", code: "ESP" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["overshirt", "jacket", "linen", "men", "capsule"],
  },
  {
    name: "Silk-Cotton Atelier Kurta Co-ord",
    slug: "silk-cotton-atelier-kurta-coord",
    shortDescription: "Two-piece contemporary band-collar tunic and fluid straight trouser.",
    fullDescription:
      "Woven in Chanderi cotton-silk blend and tailored with minimalist architectural piping for modern Indian occasion wear.",
    highlights: ["70% Cotton, 30% Mulberry Silk", "Complete 2-Piece Co-ord Set", "Breathable Mulmul Lining"],
    fabricComposition: "70% Cotton, 30% Mulberry Silk",
    careInstructions: "Dry clean only.",
    fitLabel: "RELAXED",
    gender: "WOMEN",
    categorySlug: "coords-outerwear",
    collectionSlug: "atelier-capsule",
    garmentGroup: "DRESSES",
    hsnCode: "6204",
    weightGrams: 480,
    sellingPricePaise: 449000n,
    colours: [
      { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
      { name: "Bronze Clay", hex: "#8C5E3C", code: "BRZ" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["coord", "silk cotton", "occasion", "women"],
  },
  {
    name: "Artisan Linen Tailored Co-ord Set",
    slug: "artisan-linen-tailored-coord-set",
    shortDescription: "Cropped architectural vest paired with high-waisted wide trousers.",
    fullDescription:
      "Matched dye-lot pure linen set designed in-house. Clean button-front waistcoat silhouette with adjustable rear cinch.",
    highlights: ["Matched Dye-Lot European Linen", "2-Piece Vest & Trouser Set", "Bemberg Cupro Lining"],
    fabricComposition: "100% European Linen (Cupro Lined)",
    careInstructions: "Dry clean only.",
    fitLabel: "REGULAR",
    gender: "WOMEN",
    categorySlug: "coords-outerwear",
    collectionSlug: "atelier-capsule",
    garmentGroup: "DRESSES",
    hsnCode: "6204",
    weightGrams: 520,
    sellingPricePaise: 489000n,
    isFeatured: true,
    colours: [
      { name: "Sandstone", hex: "#CBBFA8", code: "SND" },
      { name: "Ink Black", hex: "#181816", code: "BLK" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["coord", "set", "linen", "capsule", "women"],
  },
  {
    name: "Tailored Double-Breasted Blazer",
    slug: "tailored-double-breasted-blazer",
    shortDescription: "Soft-shouldered architectural blazer in breathable cotton-wool tropical suiting.",
    fullDescription:
      "Constructed with light half-canvas chest structure, functional surgeon cuffs, and Bemberg breathable lining for year-round Indian indoor-outdoor tailoring.",
    highlights: ["Lightweight Tropical Suiting", "Half-Canvas Chest Construction", "Functional Cuff Buttons"],
    fabricComposition: "55% Wool, 45% Combed Cotton",
    careInstructions: "Dry clean only. Store on wide cedar hanger.",
    fitLabel: "REGULAR",
    gender: "MEN",
    categorySlug: "coords-outerwear",
    collectionSlug: "atelier-capsule",
    garmentGroup: "SHIRTS",
    hsnCode: "6203",
    weightGrams: 720,
    sellingPricePaise: 549000n,
    compareAtPricePaise: 629000n,
    colours: [
      { name: "Ink Black", hex: "#181816", code: "BLK" },
      { name: "Warm Slate", hex: "#5C5852", code: "SLT" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["blazer", "outerwear", "men", "tailored"],
  },
  {
    name: "Structured Belted Trench Coat",
    slug: "structured-belted-trench-coat",
    shortDescription: "Water-repellent double-weave cotton gabardine trench with raglan sleeves.",
    fullDescription:
      "MIRA's flagship outerwear anchor. Tailored with storm welt pockets, horn-finish buckles, and an effortless A-line sweep.",
    highlights: ["Double-Weave Cotton Gabardine", "Water-Repellent Finish", "Raglan Sleeve Drape"],
    fabricComposition: "100% Cotton Gabardine",
    careInstructions: "Dry clean only.",
    fitLabel: "RELAXED",
    gender: "WOMEN",
    categorySlug: "coords-outerwear",
    collectionSlug: "atelier-capsule",
    garmentGroup: "DRESSES",
    hsnCode: "6202",
    weightGrams: 890,
    sellingPricePaise: 549000n,
    colours: [
      { name: "Sandstone", hex: "#CBBFA8", code: "SND" },
      { name: "Espresso", hex: "#3D2E27", code: "ESP" },
    ],
    imageUrls: [
      "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=900&q=80",
    ],
    tags: ["trench", "coat", "outerwear", "women"],
  },
];

async function main() {
  console.log("Seeding MIRA PostgreSQL database...");

  // 1. Inventory Location (Own MIRA Facility)
  const location = await prisma.inventoryLocation.upsert({
    where: { code: "MIRA-DEL-01" },
    update: {},
    create: {
      name: "MIRA New Delhi Atelier & Finished Goods Hub",
      code: "MIRA-DEL-01",
      addressJson: {
        line1: "Plot 42, Okhla Industrial Estate Phase III",
        city: "New Delhi",
        stateSubdivisionCode: "IN-DL",
        gstStateCode: "07",
        postalCode: "110020",
        countryCode: "IN",
      },
    },
  });

  // 2. Tax Settings & Configurable Apparel GST Slabs
  const existingTaxSettings = await prisma.taxSettings.findFirst({ where: { isActive: true } });
  if (!existingTaxSettings) {
    await prisma.taxSettings.create({
      data: {
        legalName: "MIRA Apparel Private Limited",
        tradeName: "MIRA",
        gstin: "07AABCM1234F1Z5",
        gstStateCode: "07",
        stateSubdivisionCode: "IN-DL",
        registeredAddress: {
          line1: "Plot 42, Okhla Industrial Estate Phase III",
          city: "New Delhi",
          postalCode: "110020",
        },
        pricesIncludeTax: true,
        invoicePrefix: "MIRA-INV",
        creditNotePrefix: "MIRA-CN",
        isActive: true,
      },
    });
  }

  const taxCategory = await prisma.taxCategory.upsert({
    where: { name: "Indian Apparel & Garments" },
    update: {},
    create: {
      name: "Indian Apparel & Garments",
      description: "Configurable Indian GST slabs for readymade apparel (5% <= ₹1,000, 12% > ₹1,000)",
    },
  });

  for (const hsn of ["6105", "6109", "6201", "6202", "6203", "6204", "6205", "6206"]) {
    await prisma.taxRate.upsert({
      where: { taxCategoryId_hsnCode: { taxCategoryId: taxCategory.id, hsnCode: hsn } },
      update: {},
      create: {
        taxCategoryId: taxCategory.id,
        hsnCode: hsn,
        thresholdPaise: 100000n, // ₹1,000
        rateBpsBelow: 500,      // 5%
        rateBpsAbove: 1200,     // 12%
      },
    });
  }

  // 3. Users (Admin, Catalogue Manager, Sample Customer)
  const adminPasswordHash = await bcrypt.hash("MiraAdmin@2026", 10);
  const studioPasswordHash = await bcrypt.hash("MiraStudio@2026", 10);
  const customerPasswordHash = await bcrypt.hash("MiraCustomer@2026", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@mira.in" },
    update: {},
    create: {
      email: "admin@mira.in",
      name: "MIRA Operations Director",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      phone: "9810011223",
    },
  });

  await prisma.user.upsert({
    where: { email: "studio@mira.in" },
    update: {},
    create: {
      email: "studio@mira.in",
      name: "MIRA Catalogue Manager",
      passwordHash: studioPasswordHash,
      role: "CATALOGUE_MANAGER",
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: "aarav@mira.in" },
    update: {},
    create: {
      email: "aarav@mira.in",
      name: "Aarav Sharma",
      passwordHash: customerPasswordHash,
      role: "CUSTOMER",
      phone: "9876543210",
    },
  });

  const existingAddress = await prisma.address.findFirst({
    where: { userId: customerUser.id },
  });
  if (!existingAddress) {
    await prisma.address.create({
      data: {
        userId: customerUser.id,
        label: "Home",
        recipientName: "Aarav Sharma",
        phone: "9876543210",
        line1: "Flat 402, Sea Green Apartments, Worli",
        city: "Mumbai",
        stateSubdivisionCode: "IN-MH",
        gstStateCode: "27",
        postalCode: "400018",
        isDefault: true,
      },
    });
  }

  // 4. Size Standard, Sizes & Garment Measurement Points (Finished Garment CM)
  let sizeStandard = await prisma.sizeStandard.findFirst({
    where: { name: "MIRA Indian-Market Sizing" },
  });
  if (!sizeStandard) {
    sizeStandard = await prisma.sizeStandard.create({
      data: {
        name: "MIRA Indian-Market Sizing",
        version: "1.0",
        status: "APPROVED",
      },
    });
  }

  const sizeGroups: Array<{ group: string; labels: string[] }> = [
    { group: "SHIRTS", labels: ["XS", "S", "M", "L", "XL"] },
    { group: "TROUSERS", labels: ["28", "30", "32", "34", "36"] },
    { group: "DRESSES", labels: ["XS", "S", "M", "L", "XL"] },
  ];

  const sizeByGroupAndLabel = new Map<string, { id: string; label: string }[]>();
  for (const sg of sizeGroups) {
    const list: { id: string; label: string }[] = [];
    for (let i = 0; i < sg.labels.length; i++) {
      const label = sg.labels[i];
      const rec = await prisma.size.upsert({
        where: {
          sizeStandardId_garmentGroup_label: {
            sizeStandardId: sizeStandard.id,
            garmentGroup: sg.group,
            label,
          },
        },
        update: {},
        create: {
          sizeStandardId: sizeStandard.id,
          garmentGroup: sg.group,
          label,
          sortOrder: i + 1,
        },
      });
      list.push({ id: rec.id, label: rec.label });
    }
    sizeByGroupAndLabel.set(sg.group, list);
  }

  const measurementDefs = [
    { key: "CHEST_CIRCUMFERENCE", displayLabel: "Chest Width (Flat)", garmentGroup: "SHIRTS", measurementMethod: "Measured flat 2.5 cm below armhole seam", sortOrder: 1 },
    { key: "SHOULDER_WIDTH", displayLabel: "Shoulder Width", garmentGroup: "SHIRTS", measurementMethod: "Measured straight from shoulder seam to seam", sortOrder: 2 },
    { key: "GARMENT_LENGTH", displayLabel: "Garment Length", garmentGroup: "SHIRTS", measurementMethod: "Measured from high point shoulder to bottom hem", sortOrder: 3 },
    { key: "SLEEVE_LENGTH", displayLabel: "Sleeve Length", garmentGroup: "SHIRTS", measurementMethod: "Measured from shoulder seam down to cuff edge", sortOrder: 4 },
    { key: "WAIST", displayLabel: "Waist (Flat)", garmentGroup: "TROUSERS", measurementMethod: "Measured flat across top waistband edge", sortOrder: 1 },
    { key: "HIP", displayLabel: "Hip Width (Flat)", garmentGroup: "TROUSERS", measurementMethod: "Measured flat 20 cm below top waistband", sortOrder: 2 },
    { key: "INSEAM", displayLabel: "Inseam Length", garmentGroup: "TROUSERS", measurementMethod: "Measured from crotch seam to bottom hem", sortOrder: 3 },
    { key: "LEG_OPENING", displayLabel: "Hem Opening", garmentGroup: "TROUSERS", measurementMethod: "Measured flat across trouser leg bottom", sortOrder: 4 },
    { key: "BUST", displayLabel: "Bust Width (Flat)", garmentGroup: "DRESSES", measurementMethod: "Measured flat across underarm seam", sortOrder: 1 },
    { key: "DRESS_WAIST", displayLabel: "Waist Width (Flat)", garmentGroup: "DRESSES", measurementMethod: "Measured flat at natural waist seam", sortOrder: 2 },
    { key: "DRESS_LENGTH", displayLabel: "Total Length", garmentGroup: "DRESSES", measurementMethod: "Measured from shoulder seam to hem", sortOrder: 3 },
  ];

  const measurementMap = new Map<string, string>();
  for (const m of measurementDefs) {
    const rec = await prisma.garmentMeasurement.upsert({
      where: { key: m.key },
      update: {},
      create: m,
    });
    measurementMap.set(m.key, rec.id);
  }

  const chartSpecs = {
    SHIRTS: {
      name: "MIRA Indian Shirt & Top Finished Dimensions",
      measurements: {
        XS: { CHEST_CIRCUMFERENCE: 51.0, SHOULDER_WIDTH: 44.0, GARMENT_LENGTH: 72.0, SLEEVE_LENGTH: 60.5 },
        S: { CHEST_CIRCUMFERENCE: 53.5, SHOULDER_WIDTH: 45.5, GARMENT_LENGTH: 73.5, SLEEVE_LENGTH: 61.5 },
        M: { CHEST_CIRCUMFERENCE: 56.0, SHOULDER_WIDTH: 47.0, GARMENT_LENGTH: 75.0, SLEEVE_LENGTH: 62.5 },
        L: { CHEST_CIRCUMFERENCE: 58.5, SHOULDER_WIDTH: 48.5, GARMENT_LENGTH: 76.5, SLEEVE_LENGTH: 63.5 },
        XL: { CHEST_CIRCUMFERENCE: 61.0, SHOULDER_WIDTH: 50.0, GARMENT_LENGTH: 78.0, SLEEVE_LENGTH: 64.5 },
      } as Record<string, Record<string, number>>,
    },
    TROUSERS: {
      name: "MIRA Indian Trouser Finished Dimensions",
      measurements: {
        "28": { WAIST: 37.5, HIP: 49.0, INSEAM: 75.0, LEG_OPENING: 21.0 },
        "30": { WAIST: 40.0, HIP: 51.5, INSEAM: 76.0, LEG_OPENING: 21.5 },
        "32": { WAIST: 42.5, HIP: 54.0, INSEAM: 77.0, LEG_OPENING: 22.0 },
        "34": { WAIST: 45.0, HIP: 56.5, INSEAM: 78.0, LEG_OPENING: 22.5 },
        "36": { WAIST: 47.5, HIP: 59.0, INSEAM: 78.5, LEG_OPENING: 23.0 },
      } as Record<string, Record<string, number>>,
    },
    DRESSES: {
      name: "MIRA Indian Dress & Co-ord Finished Dimensions",
      measurements: {
        XS: { BUST: 46.0, DRESS_WAIST: 39.0, DRESS_LENGTH: 118.0 },
        S: { BUST: 48.5, DRESS_WAIST: 41.5, DRESS_LENGTH: 120.0 },
        M: { BUST: 51.0, DRESS_WAIST: 44.0, DRESS_LENGTH: 122.0 },
        L: { BUST: 54.0, DRESS_WAIST: 47.0, DRESS_LENGTH: 124.0 },
        XL: { BUST: 57.0, DRESS_WAIST: 50.0, DRESS_LENGTH: 125.5 },
      } as Record<string, Record<string, number>>,
    },
  };

  const sizeChartByGroup = new Map<string, string>();
  for (const [group, spec] of Object.entries(chartSpecs)) {
    let chart = await prisma.sizeChart.findFirst({ where: { name: spec.name } });
    if (!chart) {
      chart = await prisma.sizeChart.create({
        data: {
          name: spec.name,
          sizeStandardId: sizeStandard.id,
          garmentGroup: group,
          version: 1,
          status: "APPROVED",
          notes: "Authoritative finished garment dimensions measured flat in cm.",
        },
      });
      const sizes = sizeByGroupAndLabel.get(group) || [];
      for (const s of sizes) {
        const vals = spec.measurements[s.label] || {};
        for (const [mKey, valCm] of Object.entries(vals)) {
          const mId = measurementMap.get(mKey);
          if (mId) {
            await prisma.sizeChartEntry.create({
              data: {
                sizeChartId: chart.id,
                sizeId: s.id,
                garmentMeasurementId: mId,
                finishedValueCm: valCm,
              },
            });
          }
        }
      }
    }
    sizeChartByGroup.set(group, chart.id);
  }

  // 5. Categories & Collections
  const categoryList = [
    { name: "T-Shirts & Polos", slug: "t-shirts-polos", sortOrder: 1, description: "Breathable everyday Indian cotton knits starting at ₹790." },
    { name: "Shirts", slug: "shirts", sortOrder: 2, description: "Giza cotton poplin, Oxford & European linen shirts." },
    { name: "Trousers", slug: "trousers", sortOrder: 3, description: "Relaxed linen chinos and pleated tailored trousers." },
    { name: "Dresses", slug: "dresses", sortOrder: 4, description: "Architectural midi & maxi dresses with effortless ease." },
    { name: "Co-ords & Outerwear", slug: "coords-outerwear", sortOrder: 5, description: "Artisan co-ord sets, overshirts, blazers & trenches." },
  ];
  const categoryMap = new Map<string, string>();
  for (const c of categoryList) {
    const rec = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    categoryMap.set(c.slug, rec.id);
  }

  const collectionList = [
    {
      name: "Everyday Essentials",
      slug: "everyday-essentials",
      sortOrder: 1,
      description: "Accessible wardrobe foundations crafted in Indian combed cotton (₹790 – ₹1,890).",
      heroImageUrl: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1400&q=80",
    },
    {
      name: "Monsoon Linen Edit",
      slug: "monsoon-linen-edit",
      sortOrder: 2,
      description: "Airy European flax & crisp Giza poplin designed for humid seasons (₹1,990 – ₹3,490).",
      heroImageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=80",
    },
    {
      name: "Atelier Capsule",
      slug: "atelier-capsule",
      sortOrder: 3,
      description: "Elevated tailoring, artisan co-ords & structured outerwear (₹3,490 – ₹5,490).",
      heroImageUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1400&q=80",
    },
  ];
  const collectionMap = new Map<string, string>();
  for (const col of collectionList) {
    const rec = await prisma.collection.upsert({
      where: { slug: col.slug },
      update: {},
      create: col,
    });
    collectionMap.set(col.slug, rec.id);
  }

  // 6. Seed Products, Variants, Size Specs, Batches, QC Gate & Finished Inventory
  let batchCounter = 1;
  for (const p of SEED_PRODUCTS) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;

    const categoryId = categoryMap.get(p.categorySlug)!;
    const collectionId = collectionMap.get(p.collectionSlug)!;
    const sizeChartId = sizeChartByGroup.get(p.garmentGroup)!;
    const sizes = sizeByGroupAndLabel.get(p.garmentGroup)!;

    const product = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        fullDescription: p.fullDescription,
        highlights: p.highlights,
        fabricComposition: p.fabricComposition,
        careInstructions: p.careInstructions,
        fitLabel: p.fitLabel,
        gender: p.gender,
        categoryId,
        taxCategoryId: taxCategory.id,
        hsnCode: p.hsnCode,
        weightGrams: p.weightGrams,
        tags: p.tags,
        seoTitle: `${p.name} | MIRA Contemporary Indian Apparel`,
        seoDescription: p.shortDescription,
        isFeatured: Boolean(p.isFeatured),
        status: "ACTIVE",
        publishedAt: new Date(),
        collections: {
          create: { collectionId, sortOrder: 1 },
        },
        images: {
          create: p.imageUrls.map((url, idx) => ({
            publicId: `seed/${p.slug}-${idx + 1}`,
            url,
            secureUrl: url,
            format: "jpg",
            width: 900,
            height: 1200,
            bytes: 145000,
            altText: `${p.name} view ${idx + 1}`,
            sortOrder: idx,
            isPrimary: idx === 0,
          })),
        },
      },
    });

    const patternVersion = await prisma.patternVersion.create({
      data: {
        productId: product.id,
        versionLabel: "v1.0",
        status: "APPROVED",
        notes: "Initial production-ready graded pattern.",
      },
    });

    const sizeSpec = await prisma.productSizeSpecification.create({
      data: {
        productId: product.id,
        sizeChartId,
        fitLabel: p.fitLabel,
        easeNotes:
          p.fitLabel === "RELAXED"
            ? "Includes 6–8 cm intended chest/waist ease."
            : p.fitLabel === "OVERSIZED"
            ? "Includes 10–12 cm drop-shoulder ease."
            : "Tailored contemporary fit.",
        version: 1,
        isActive: true,
      },
    });

    const slugCode = p.slug
      .split("-")
      .slice(0, 2)
      .map((s) => s.slice(0, 3).toUpperCase())
      .join("");

    for (const colour of p.colours) {
      for (const size of sizes) {
        const skuCode = `MR-${slugCode}-${colour.code}-${size.label}`;
        const variant = await prisma.productVariant.create({
          data: {
            productId: product.id,
            skuCode,
            colour: colour.name,
            colourHex: colour.hex,
            sizeId: size.id,
            sellingPricePaise: p.sellingPricePaise,
            compareAtPricePaise: p.compareAtPricePaise || null,
            isActive: true,
          },
        });

        const plannedQty = 20;
        const acceptedQty = 18;
        const batchNum = `MB-26-${String(batchCounter++).padStart(4, "0")}`;

        const batch = await prisma.productionBatch.create({
          data: {
            batchNumber: batchNum,
            productId: product.id,
            productVariantId: variant.id,
            patternVersionId: patternVersion.id,
            productSizeSpecificationId: sizeSpec.id,
            plannedQty,
            actualQty: acceptedQty,
            supervisorName: "Rajesh Verma (Atelier Lead)",
            status: "COMPLETED",
            startedAt: new Date(Date.now() - 10 * 86400000),
            completedAt: new Date(Date.now() - 2 * 86400000),
          },
        });

        await prisma.qualityInspection.create({
          data: {
            productionBatchId: batch.id,
            stage: "FINAL",
            inspectedQty: 20,
            acceptedQty,
            rejectedQty: 2,
            heldQty: 0,
            inspectorId: adminUser.id,
            outcome: "PASS",
            notes: "Dimensions verified within ±0.75 cm tolerance.",
          },
        });

        const unitMfgCost = (p.sellingPricePaise * 40n) / 100n;
        await prisma.productionCostRecord.create({
          data: {
            productionBatchId: batch.id,
            costType: "MATERIAL",
            amountPaise: unitMfgCost * BigInt(acceptedQty),
            isEstimate: false,
            notes: "Fabric + trims + stitching batch ledger",
          },
        });

        await prisma.finishedGoodsInventory.create({
          data: {
            productVariantId: variant.id,
            inventoryLocationId: location.id,
            onHandQty: acceptedQty,
            reservedQty: 0,
            heldQty: 0,
          },
        });

        await prisma.finishedGoodsMovement.create({
          data: {
            productVariantId: variant.id,
            inventoryLocationId: location.id,
            productionBatchId: batch.id,
            deltaQty: acceptedQty,
            movementType: "PRODUCTION_RECEIPT",
            referenceId: batch.id,
            note: `Initial QC-accepted receipt for ${batchNum}`,
          },
        });
      }
    }

    // Seed 1 verified customer review on featured items
    if (p.isFeatured) {
      await prisma.review.create({
        data: {
          productId: product.id,
          userId: customerUser.id,
          rating: 5,
          title: "Impeccable stitching and breathable fabric",
          body: "The finished garment measurements chart was spot on. Fits comfortably with clean seams.",
          isVerifiedPurchase: true,
          status: "APPROVED",
        },
      });
    }
  }

  // 7. Coupons
  await prisma.coupon.upsert({
    where: { code: "MIRA10" },
    update: {},
    create: {
      code: "MIRA10",
      description: "10% off on orders above ₹1,499",
      discountType: "PERCENT",
      percentBps: 1000,
      maxDiscountPaise: 75000n,
      minOrderPaise: 149900n,
      perUserLimit: 3,
      validFrom: new Date("2026-01-01T00:00:00Z"),
      validTo: new Date("2027-12-31T23:59:59Z"),
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "WELCOME500" },
    update: {},
    create: {
      code: "WELCOME500",
      description: "Flat ₹500 off on orders above ₹2,999",
      discountType: "FIXED",
      valuePaise: 50000n,
      minOrderPaise: 299900n,
      perUserLimit: 1,
      validFrom: new Date("2026-01-01T00:00:00Z"),
      validTo: new Date("2027-12-31T23:59:59Z"),
      isActive: true,
    },
  });

  console.log("Seed completed: 20 MIRA products, Indian size specs, QC batches, inventory, tax & coupons ready.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
