import { PRODUCT_FAQ_SEED } from './product-faq-seed'

export interface ThirdCategory {
  id: string
  name: string
  description?: string
  isOverview?: boolean
  published?: boolean // defaults to true if not specified
  belongsToThird?: string // for overview nodes: render as a nested sub-item under this third catalog (keeps the overview belonging to a product catalog like ball-valves)
}

export interface SubCategory {
  isOverview?: boolean
  id: string
  name: string
  description?: string
  subCategories?: ThirdCategory[]
  published?: boolean // defaults to true if not specified
}

export interface ProductFAQ {
  question: string
  answer: string
}

export interface Product {
  id: string
  categoryId: string
  subCategoryId?: string
  thirdCategoryId?: string
  name: string
  shortDesc: string
  description: string
  metaTitle?: string
  metaDescription?: string
  keywords?: string
  images?: string[]
  features?: string[]
  specs?: { label: string; value: string }[]
  applications?: string
  materialStandard?: { label: string; value: string }[]
  specTable?: { headers: string[]; rows: string[][] }
  availableModels?: { headers: string[]; rows: string[][] }
  faq?: ProductFAQ[]
  faqSelection?: ProductFAQ // product-specific selection FAQ (overrides category default)
  published?: boolean // defaults to true if not specified
}

export interface Category {
  id: string
  name: string
  icon: string
  subCategories: SubCategory[]
  products: Product[]
  published?: boolean // defaults to true if not specified
  isOverview?: boolean // defaults to false if not specified
}

// Publishing gate helper functions
export const isPublished = (item: { published?: boolean }): boolean => {
  return item.published !== false // defaults to true if not specified
}

// Check if a product has complete content (has required fields for publishing)
// Requirements: images non-empty, specTable with >= 3 rows, description >= 100 chars
export const isProductContentComplete = (product: Product): boolean => {
  // 1. Has main image: images array non-empty with valid paths
  if (!product.images || product.images.length === 0) return false
  if (!product.images.some(img => img && img.trim().length > 0)) return false
  
  // 2. Has spec table: specTable non-empty with at least 3 rows, OR specs with at least 3 items
  const hasSpecTable = product.specTable && product.specTable.rows && product.specTable.rows.length >= 3
  const hasSpecs = product.specs && product.specs.length >= 3
  if (!hasSpecTable && !hasSpecs) return false
  
  // 3. Has description: description non-empty and at least 100 characters
  if (!product.description || product.description.trim().length < 100) return false
  
  return true
}

// Check if a product is "published" - combines manual published field AND content completeness
// If published=false (manual draft) OR content incomplete, product is unpublished
export const isProductPublished = (product: Product): boolean => {
  // Manual draft takes precedence
  if (product.published === false) return false
  // Content completeness check
  return isProductContentComplete(product)
}

// Legacy: Check if a product is complete (for publishing validation messages)
export const isProductComplete = (product: Product): { complete: boolean; missing: string[] } => {
  const missing: string[] = []
  if (!product.images || product.images.length === 0) missing.push('主图')
  if (!product.specTable && (!product.specs || product.specs.length < 3)) missing.push('规格参数表（至少3行）')
  if (!product.description || product.description.length < 100) missing.push('详细描述（至少100字符）')
  return { complete: missing.length === 0, missing }
}

// Minimum number of published products required for a container category to be visible in frontend navigation
export const MIN_PRODUCTS_TO_SHOW = 2

// Check if a node is a leaf node (product hanging point)
// A leaf node is not an overview and has no subcategories
export const isLeafNode = (node: { isOverview?: boolean; subCategories?: unknown[] }): boolean => {
  return !node.isOverview && (!node.subCategories || node.subCategories.length === 0)
}

// Recursively count published products under a category node (including all subcategories)
export const getVisibleProductCount = (
  categoryId: string,
  subCategoryId: string | undefined,
  allProducts: Product[]
): number => {
  return allProducts.filter(p => {
    // Must be published (content-complete)
    if (!isProductPublished(p)) return false
    // Must belong to this category
    if (p.categoryId !== categoryId) return false
    // If subCategoryId is specified, product must belong to it or its children
    if (subCategoryId && p.subCategoryId !== subCategoryId) return false
    return true
  }).length
}

// Count published products directly under a third category (leaf node)
export const getThirdCategoryProductCount = (
  categoryId: string,
  subCategoryId: string,
  thirdCategoryId: string,
  allProducts: Product[]
): number => {
  return allProducts.filter(p => {
    if (!isProductPublished(p)) return false
    return p.categoryId === categoryId && p.subCategoryId === subCategoryId && p.thirdCategoryId === thirdCategoryId
  }).length
}

// Unified visibility check for frontend navigation
// Rules:
// - Overview nodes: always show (if published !== false)
// - Leaf nodes (product hanging points): show if count >= 1
// - Container categories: show if count >= MIN_PRODUCTS_TO_SHOW
export const isCategoryVisibleOnStorefront = (
  node: { id: string; isOverview?: boolean; subCategories?: unknown[]; published?: boolean },
  categoryId: string,
  subCategoryId: string | undefined,
  allProducts: Product[]
): boolean => {
  if (node.published === false) return false
  // Overview nodes always show
  if (node.isOverview) return true
  const count = getVisibleProductCount(categoryId, subCategoryId, allProducts)
  // Leaf nodes: show if has at least 1 published product
  if (isLeafNode(node)) return count >= 1
  // Container categories: show if has >= MIN_PRODUCTS_TO_SHOW published products
  return count >= MIN_PRODUCTS_TO_SHOW
}

// Legacy function for backward compatibility
export const isCategoryVisible = (
  categoryId: string,
  subCategoryId: string | undefined,
  allProducts: Product[],
  minCount: number = MIN_PRODUCTS_TO_SHOW
): boolean => {
  const count = getVisibleProductCount(categoryId, subCategoryId, allProducts)
  return count >= minCount
}

// Get all visible categories for navigation (recursive, includes subcategories)
export const getVisibleCategories = (categories: Category[], _allProducts: Product[]): Category[] => {
  return categories.filter(cat => {
    if (cat.published === false) return false
    // Overview nodes always show
    if (cat.isOverview) return true
    // Count all published products under this category (including subcategories)
    const count = cat.products.filter(p => isProductPublished(p)).length
    // Leaf nodes: show if has at least 1 published product
    if (isLeafNode(cat)) return count >= 1
    // Container categories: show if has >= MIN_PRODUCTS_TO_SHOW published products
    return count >= MIN_PRODUCTS_TO_SHOW
  })
}

// Get visible subcategories for a category
export const getVisibleSubCategories = (category: Category, _allProducts: Product[]): SubCategory[] => {
  return category.subCategories.filter(sub => {
    if (sub.published === false) return false
    // Count published products under this subcategory
    const count = category.products.filter(p => 
      p.subCategoryId === sub.id && isProductPublished(p)
    ).length
    return count >= MIN_PRODUCTS_TO_SHOW
  })
}

// Filter categories for navigation: only published categories with at least 3 published products
export const getPublishedCategories = (categories: Category[]): Category[] => {
  return categories.filter(cat => {
    if (cat.published === false) return false
    const publishedProducts = cat.products.filter(p => isProductPublished(p))
    return publishedProducts.length >= 3
  })
}

// Get published products for a category (content-complete products)
export const getPublishedProducts = (category: Category): Product[] => {
  return category.products.filter(p => isProductPublished(p))
}

// Check if a category has enough published products for navigation visibility (>= 3)
export const hasEnoughProductsForNav = (category: Category, minCount = 3): boolean => {
  return getPublishedProducts(category).length >= minCount
}

// Get all categories with their published product counts
export const getCategoryProductCounts = (categories: Category[]): { category: Category; count: number }[] => {
  return categories
    .filter(cat => cat.published !== false)
    .map(cat => ({ category: cat, count: getPublishedProducts(cat).length }))
}


// Sight Glasses Comparison Table Data
export const sightGlassesComparison = {
  title: "Refrigeration Sight Glasses",
  subtitle: "Five sight glass series for refrigeration and HVAC systems — from brazed ODF to SAE flare, NPT threaded, and oil level indicators.",
  headers: ["#", "Product", "Function", "Connection", "Port Range", "Moisture Indicator", "MWP", "Temp Range", "Models"],
  colConfig: { 4: { minWidthClass: "min-w-[7rem]", nowrap: true } },
  rows: [
    ["1", "Moisture Indicator Sight Glass (Brazed ODF)", "Moisture & Flow Indicator", "Brazed (ODF)", "1/4\"–1-1/8\"", "Yes", "45 bar", "-40~+80°C", "7"],
    ["2", "Moisture Indicator Sight Glass (SAE Flare)", "Moisture & Flow Indicator", "SAE Flare (UNF)", "1/4\"–3/4\"", "Yes", "45 bar", "-40~+80°C", "5"],
    ["3", "Moisture Indicator Sight Glass (SAE Flare, M/F)", "Moisture & Flow Indicator", "SAE Flare, M/F", "1/4\"–5/8\"", "Yes", "45 bar", "-40~+80°C", "4"],
    ["4", "Moisture Indicator Sight Glass (NPT Threaded)", "Moisture & Flow Indicator", "NPT Threaded", "3/4\"", "Yes", "45 bar", "-40~+80°C", "1"],
    ["5", "Oil Level Sight Glass (G Thread)", "Oil Level Indicator", "G Thread (BSPP)", "3/4\"", "No", "45 bar", "-40~+80°C", "1"],
  ],
};

export const txvComparison = {
  title: "Thermostatic Expansion Valve Series Comparison",
  subtitle: "Thermostatic expansion valve series compared by refrigerant, capacity range, connection type, equalization, orifice, and available models.",
  headers: ["#", "Product", "Series", "Refrigerant", "Capacity Range", "Connection", "Equalization", "Orifice", "Models"],
  rows: [
    ["1", "Heavy-Duty TXV (SAE Flare)", "TRF", "R22/R404A/R134a/R410A", "1.5–52 TR (5–182 kW)", "SAE Flare", "External", "Fixed", "82"],
    ["2", "Universal TXV (ODF/SAE)", "TER", "R22/R404A/R134a/R410A", "1.5–13 TR (5–45 kW)", "ODF/SAE", "Internal/External", "Fixed", "37"],
    ["3", "Universal TXV Replaceable Orifice", "TF", "R22/R404A/R134a/R410A", "0.18–5.6 TR (0.64–19.7 kW)", "SAE/ODF", "Internal/External", "Replaceable (0#–6#)", "8"],
    ["4", "Replaceable TXV Orifice", "TF-Core", "Universal", "0.25–5.6 TR (0.90–19.7 kW)", "N/A", "N/A", "0#–6#", "7"],
  ],
};

export const categories: Category[] = [
  {
    id: 'copper-tubes',
    name: 'Copper Tubes',
    icon: 'Circle',
    subCategories: [
      { id: 'pancake-coils', name: 'Pancake Coils' },
      { id: 'mini-jumbo-coils', name: 'Mini Jumbo Coils' },
      { id: 'jumbo-coils', name: 'Jumbo Coils' },
      { id: 'straight-tubes', name: 'Straight Tubes' },
    ],
    products: [

      {
        id: 'ct-mjc-1',
        categoryId: 'copper-tubes',
        subCategoryId: 'mini-jumbo-coils',
        images: [
          '/images/mini-jumbo-01.jpg',
          '/images/mini-jumbo-02.jpg',
          '/images/mini-jumbo-03.jpg',
          '/images/mini-jumbo-04.jpg',
          '/images/mini-jumbo-05.jpg',
        ],
        metaTitle: "Mini Jumbo Copper Coil Supplier | LWC Soft Copper Coil",
        metaDescription: "Wholesale soft copper mini jumbo coil for HVAC & refrigeration. O60, 1/4\"–1-1/8\" OD, level-wound LWC ~50kg/roll, ASTM B280, ECT tested. Low MOQ.",
        name: "ACR Soft Copper Mini Jumbo Coil for Air Conditioning & Refrigeration",
        shortDesc: "Level-wound soft copper mini jumbo coil (LWC without reel) for AC installation and refrigeration projects. Sizes 1/4\"–1-1/8\" OD, supplied at ~50 kg per roll. O60 annealed, ASTM B280, 100% ECT tested. Low MOQ, ready to ship.",
        description: "ACR soft copper mini jumbo coil is the compact level-wound coil (LWC) format for air conditioning and refrigeration installations. Made from C12200 (TP2) phosphorus-deoxidized copper and produced to ASTM B280 and EN 12735-1 standards, mini jumbo coils share the exact same OD and wall-thickness program as our jumbo coils — the only difference is the roll size: mini jumbo coils weigh approximately 50 kg per roll and are wound without a wooden reel, while jumbo coils weigh approximately 110 kg per roll on a wooden bobbin.\n\nEach roll is sold by net weight. Because every size uses the same target roll weight, the tube length per roll varies with OD and wall thickness — smaller diameters yield more meters per roll. The ~50 kg format can be handled by one or two technicians without a forklift or reel dispenser, while still offering far longer continuous runs than pancake coils, reducing coupling joints and leak points on mini-split, VRF and light commercial jobs.",
        features: [
          "Level-wound coil (LWC) without wooden reel — compact and easy to handle on site",
          "Same OD, wall thickness and specifications as jumbo coil; only the roll size differs (~50 kg vs ~110 kg)",
          "Sold by net weight (~50 kg per roll); tube length per roll depends on OD and wall thickness",
          "Manually portable — no forklift or dispensing rack required",
          "Longer continuous runs than pancake coils, reducing joints and leak points",
          "O60 soft annealed temper for easy field bending and flaring",
          "Phosphorus-deoxidized copper, Cu+Ag ≥ 99.90%; compatible with R22, R410A and R32",
          "100% online eddy current tested; bright, clean, oxidation-free inner surface",
          "Optional nitrogen purging and end-sealing; MTC (EN 10204 3.1) per shipment",
        ],
        specTable: {
          headers: ['OD (Inch)', 'OD (mm)', 'Wall Thickness (mm)', 'Weight per Meter (kg)', 'Approx. Length per Roll (m, ~50 kg)'],
          rows: [
            ['1/4"', '6.35', '0.6', '0.0966', '518'],
            ['1/4"', '6.35', '0.7', '0.1108', '451'],
            ['1/4"', '6.35', '0.8', '0.1244', '402'],
            ['3/8"', '9.52', '0.6', '0.15', '333'],
            ['3/8"', '9.52', '0.7', '0.173', '289'],
            ['3/8"', '9.52', '0.75', '0.1842', '271'],
            ['3/8"', '9.52', '0.8', '0.1954', '256'],
            ['1/2"', '12.7', '0.7', '0.2352', '213'],
            ['1/2"', '12.7', '0.75', '0.251', '199'],
            ['1/2"', '12.7', '0.8', '0.2666', '188'],
            ['5/8"', '15.88', '0.8', '0.3378', '148'],
            ['5/8"', '15.88', '0.9', '0.3776', '132'],
            ['5/8"', '15.88', '1.0', '0.4168', '120'],
            ['3/4"', '19.05', '0.9', '0.4574', '109'],
            ['3/4"', '19.05', '1.0', '0.5054', '99'],
            ['7/8"', '22.2', '1.0', '0.5936', '84'],
            ['7/8"', '22.2', '1.1', '0.65', '77'],
            ['7/8"', '22.2', '1.2', '0.7056', '71'],
            ['1"', '25.4', '1.0', '0.6844', '73'],
            ['1"', '25.4', '1.1', '0.7502', '67'],
            ['1"', '25.4', '1.2', '0.8152', '61'],
            ['1-1/8"', '28.6', '1.0', '0.771', '65'],
            ['1-1/8"', '28.6', '1.1', '0.8454', '59'],
            ['1-1/8"', '28.6', '1.2', '0.9192', '54'],
          ],
        },
        applications: "Split AC / mini-split and VRF installation, central AC / chiller systems, commercial refrigeration and cold storage, heat pump systems, service trucks, contractors and wholesalers needing portable bulk coils",
        materialStandard: [
          { label: "Material", value: "C12200 (ASTM) / Cu-DHP (EN) / TP2 (GB) — Phosphorus-Deoxidized Copper" },
          { label: "Copper Content", value: "Cu+Ag ≥ 99.90%" },
          { label: "Temper", value: "O60 (Annealed / Soft), Elongation ≥ 40%" },
          { label: "Standards", value: "ASTM B280; EN 12735-1; GB/T 17791; GB/T 1527; GB/T 18033-2017; YS/T 450; ASTM B68; ASTM B75; ASTM B88; AS 1571; JIS H3300; EN 1057" },
          { label: "OD Tolerance", value: "Per ASTM B280 (OD ±0.025mm~0.051mm depending on size)" },
          { label: "Wall Tolerance", value: "Per ASTM B280 / GB/T 17791" },
          { label: "Eddy Current Testing", value: "100% online ECT" },
          { label: "Mill Test Certificate", value: "EN 10204 3.1 per batch" },
        ],
        specs: [
          { label: "Nominal Roll Weight", value: "~50 kg per roll (sold by net weight; tube length per roll varies with OD and wall thickness)" },
          { label: "Outer Diameter", value: "1/4\" (6.35mm), 3/8\" (9.52mm), 1/2\" (12.7mm), 5/8\" (15.88mm), 3/4\" (19.05mm), 7/8\" (22.2mm), 1\" (25.4mm), 1-1/8\" (28.6mm)" },
          { label: "Wall Thickness", value: "0.6mm, 0.7mm, 0.8mm, 0.9mm, 1.0mm, 1.1mm, 1.2mm" },
          { label: "Packaging", value: "Level-wound without reel, individually packed in cartons or polyethylene wrapping, bundled on wooden pallets for safe international transport" },
        ],
      },
      {
        id: 'ct-1',
        categoryId: 'copper-tubes',
        subCategoryId: 'jumbo-coils',
        name: 'ACR Soft Copper Jumbo Coil for HVAC Refrigeration Systems',
        shortDesc: 'Level-wound soft copper jumbo coil for high-volume AC installation and refrigeration. Sizes 1/4"–1-1/8" OD, 30M/50M lengths. O60 annealed, ASTM B280. Low MOQ, ready to ship.',
        description: 'ACR soft copper jumbo coil is designed for high-volume AC installation and refrigeration projects where longer continuous runs reduce joint connections and installation time. Made from C12200 (TP2) phosphorus-deoxidized copper, our jumbo coils comply with ASTM B280 and EN 12735-1 standards.\n\nThe level-wound format allows smooth, tangle-free dispensing during installation, while the O60 soft annealed temper ensures easy bending and flaring on-site. Each coil is 100% eddy current tested and supplied with a Mill Test Certificate (EN 10204 3.1).',
        images: [
          '/images/jumbo-coil-01.jpg',
          '/images/jumbo-coil-02.jpg',
          '/images/jumbo-coil-03.jpg',
          '/images/jumbo-coil-04.jpg',
          '/images/jumbo-coil-05.jpg',
        ],
        features: [
          'Level-wound for smooth dispensing — no tangles during installation',
          'O60 soft annealed temper for easy field bending',
          'Extended lengths (30M / 50M) reduce coupling joints and leak points',
          'Compatible with R22, R410A, and R32 refrigerants',
          '100% online eddy current tested',
          'Bright, clean, oxidation-free inner surface',
          'Optional nitrogen purging and end-sealing',
          'MTC (EN 10204 3.1) provided with each shipment',
        ],
        applications: 'Split AC / mini-split installation, VRF / VRV systems, central AC / chiller systems, commercial refrigeration, heat pump systems',
        materialStandard: [
          { label: 'Material', value: 'C12200 (ASTM) / Cu-DHP (EN) / TP2 (GB) — Phosphorus-Deoxidized Copper' },
          { label: 'Copper Content', value: 'Cu+Ag ≥ 99.90%' },
          { label: 'Temper', value: 'O60 (Annealed / Soft), Elongation ≥ 40%' },
          { label: 'Standards', value: 'ASTM B280; EN 12735-1; GB/T 17791; GB/T 1527; GB/T 18033-2017; YS/T 450; ASTM B68; ASTM B75; ASTM B88; AS 1571; JIS H3300; EN 1057' },
          { label: 'OD Tolerance', value: 'Per ASTM B280 (OD ±0.025mm~0.051mm depending on size)' },
          { label: 'Wall Tolerance', value: 'Per ASTM B280 / GB/T 17791' },
          { label: 'Eddy Current Testing', value: '100% online ECT' },
          { label: 'Mill Test Certificate', value: 'EN 10204 3.1 per batch' },
        ],
        specTable: {
          headers: ['OD (Inch)', 'OD (mm)', 'Wall Thickness (mm)', 'Weight per 30M Coil (kg)', 'Weight per 50M Coil (kg)'],
          rows: [
            ['1/4"', '6.35', '0.6', '2.90', '4.83'],
            ['1/4"', '6.35', '0.7', '3.32', '5.54'],
            ['1/4"', '6.35', '0.8', '3.73', '6.22'],
            ['3/8"', '9.52', '0.6', '4.50', '7.50'],
            ['3/8"', '9.52', '0.7', '5.19', '8.65'],
            ['3/8"', '9.52', '0.75', '5.53', '9.21'],
            ['3/8"', '9.52', '0.8', '5.86', '9.77'],
            ['1/2"', '12.7', '0.7', '7.06', '11.76'],
            ['1/2"', '12.7', '0.75', '7.53', '12.55'],
            ['1/2"', '12.7', '0.8', '8.00', '13.33'],
            ['5/8"', '15.88', '0.8', '10.13', '16.89'],
            ['5/8"', '15.88', '0.9', '11.33', '18.88'],
            ['5/8"', '15.88', '1.0', '12.50', '20.84'],
            ['3/4"', '19.05', '0.9', '13.72', '22.87'],
            ['3/4"', '19.05', '1.0', '15.16', '25.27'],
            ['7/8"', '22.2', '1.0', '17.81', '29.68'],
            ['7/8"', '22.2', '1.1', '19.50', '32.50'],
            ['7/8"', '22.2', '1.2', '21.17', '35.28'],
            ['1"', '25.4', '1.0', '20.50', '34.16'],
            ['1"', '25.4', '1.1', '22.46', '37.43'],
            ['1"', '25.4', '1.2', '24.36', '40.60'],
            ['1-1/8"', '28.6', '1.0', '23.18', '38.64'],
            ['1-1/8"', '28.6', '1.1', '25.41', '42.35'],
            ['1-1/8"', '28.6', '1.2', '27.62', '46.04'],
          ],
        },
      },
      {
        id: 'ct-3',
        categoryId: 'copper-tubes',
        subCategoryId: 'pancake-coils',
        name: 'ACR Soft Copper Pancake Coil for Air Conditioning & Refrigeration',
        shortDesc: 'Soft annealed (O60) copper pancake coil for split AC installation and refrigeration systems. Sizes 1/4"–7/8" OD, 15M/30M lengths. 100% eddy current tested. Low MOQ, ready to ship.',
        description: 'ACR soft copper pancake coil is the most widely used copper tubing for split air conditioner installation and refrigeration systems. Made from phosphorus-deoxidized copper (C12200 / TP2), our pancake coils are produced to ASTM B280 and EN 12735-1 standards, ensuring reliable performance across R22, R410A, and R32 refrigerant systems.\n\nThe O60 annealed (soft) temper allows easy bending and flaring on-site, making it the preferred choice for HVAC technicians handling mini-split, VRF, and heat pump installations. Each coil undergoes 100% online eddy current testing (ECT) to guarantee wall integrity, and comes with a Mill Test Certificate (EN 10204 3.1) for every batch.',
        images: [
          '/images/pancake-coil-01.jpg',
          '/images/pancake-coil-02.jpg',
          '/images/pancake-coil-03.png',
          '/images/pancake-coil-04.jpg',
          '/images/pancake-coil-05.jpg',
        ],
        features: [
          'O60 soft annealed temper for easy field bending',
          'Phosphorus-deoxidized copper, Cu+Ag ≥ 99.90%',
          'Compatible with R22, R410A, and R32 refrigerants',
          '100% online eddy current tested',
          'Bright, clean, oxidation-free inner surface',
          'Optional nitrogen purging and end-sealing',
          'MTC (EN 10204 3.1) provided with each shipment',
        ],
        applications: 'Split AC / mini-split installation, light commercial / VRF systems, central AC / chiller systems, refrigeration and cold storage, heat pump systems',
        materialStandard: [
          { label: 'Material', value: 'C12200 (ASTM) / Cu-DHP (EN) / TP2 (GB) — Phosphorus-Deoxidized Copper' },
          { label: 'Copper Content', value: 'Cu+Ag ≥ 99.90%' },
          { label: 'Temper', value: 'O60 (Annealed / Soft), Elongation ≥ 40%' },
          { label: 'Standards', value: 'ASTM B280; EN 12735-1; GB/T 17791; GB/T 1527; GB/T 18033-2017; YS/T 450; ASTM B68; ASTM B75; ASTM B88; AS 1571; JIS H3300; EN 1057' },
          { label: 'OD Tolerance', value: 'Per ASTM B280 (OD ±0.025mm~0.051mm depending on size)' },
          { label: 'Wall Tolerance', value: 'Per ASTM B280 / GB/T 17791' },
          { label: 'Eddy Current Testing', value: '100% online ECT' },
          { label: 'Mill Test Certificate', value: 'EN 10204 3.1 per batch' },
        ],
        specTable: {
          headers: ['OD (Inch)', 'OD (mm)', 'Wall Thickness (mm)', 'Weight per 15M Coil (kg)', 'Weight per 30M Coil (kg)'],
          rows: [
            ['1/4"', '6.35', '0.6', '1.45', '2.90'],
            ['1/4"', '6.35', '0.7', '1.66', '3.32'],
            ['1/4"', '6.35', '0.8', '1.86', '3.72'],
            ['3/8"', '9.52', '0.6', '2.25', '4.50'],
            ['3/8"', '9.52', '0.7', '2.59', '5.18'],
            ['3/8"', '9.52', '0.75', '2.76', '5.52'],
            ['3/8"', '9.52', '0.8', '2.93', '5.86'],
            ['1/2"', '12.7', '0.7', '3.53', '7.06'],
            ['1/2"', '12.7', '0.75', '3.77', '7.54'],
            ['1/2"', '12.7', '0.8', '4.00', '8.00'],
            ['5/8"', '15.88', '0.8', '5.07', '10.14'],
            ['5/8"', '15.88', '0.9', '5.66', '11.32'],
            ['5/8"', '15.88', '1.0', '6.25', '12.50'],
            ['3/4"', '19.05', '0.9', '6.86', '13.72'],
            ['3/4"', '19.05', '1.0', '7.58', '15.16'],
            ['7/8"', '22.2', '1.0', '8.90', '17.80'],
            ['7/8"', '22.2', '1.1', '9.75', '19.50'],
            ['7/8"', '22.2', '1.2', '10.58', '21.16'],
          ],
        },
      },
      {
        id: 'ct-4',
        categoryId: 'copper-tubes',
        subCategoryId: 'straight-tubes',
        name: 'ACR Hard Copper Straight Tube for HVAC & Refrigeration',
        shortDesc: 'Hard drawn (H80) copper straight tube for HVAC & refrigeration. H80 hard drawn, 1/4"–2-1/8" OD, 3M length. 100% ECT tested, MTC per batch. Low MOQ China supplier.',
        description: 'ACR hard copper straight tube is manufactured from C12200 (TP2) phosphorus-deoxidized copper, designed for HVAC and refrigeration piping systems that require rigid, structurally stable piping. Produced to GB/T 1527, GB/T 17791, and ASTM B75 standards, each tube undergoes 100% eddy current testing and is supplied with a Mill Test Certificate (EN 10204 3.1).\n\nThe hard-drawn temper maintains straightness during transport and installation, making it ideal for applications where rigid piping is required.',
        images: [
          '/images/straight-tube-01.jpg',
          '/images/straight-tube-02.jpg',
          '/images/straight-tube-03.jpg',
          '/images/straight-tube-04.jpg',
          '/images/straight-tube-05.jpg',
        ],
        features: [
          'H80 hard drawn temper for structural rigidity',
          'Phosphorus-deoxidized copper, Cu+Ag ≥ 99.90%',
          'Compatible with R22, R410A, and R32 refrigerants',
          '100% online eddy current tested',
          'Standard 3M straight lengths',
          'MTC (EN 10204 3.1) provided with each shipment',
        ],
        applications: 'Central air conditioning connection lines, VRF / VRV and heat pump systems, commercial refrigeration, medical gas piping, water and gas lines, electrical conductivity piping',
        materialStandard: [
          { label: 'Material', value: 'C12200 (ASTM) / Cu-DHP (EN) / TP2 (GB) — Phosphorus-Deoxidized Copper' },
          { label: 'Copper Content', value: 'Cu+Ag ≥ 99.90%' },
          { label: 'Temper', value: 'H80 (Hard Drawn)' },
          { label: 'Standards', value: 'GB/T 1527-2017; GB/T 17791-2017; GB/T 18033-2017; ASTM B75; EN 12735-1; JIS H3300' },
          { label: 'OD Tolerance', value: 'Per GB/T 1527 / GB/T 17791' },
          { label: 'Wall Tolerance', value: 'Per GB/T 1527 / GB/T 17791' },
          { label: 'Eddy Current Testing', value: '100% online ECT' },
          { label: 'Mill Test Certificate', value: 'EN 10204 3.1 per batch' },
        ],
        specTable: {
          headers: ['OD (Inch)', 'OD (mm)', 'Wall Thickness (mm)', 'Weight per 3M (kg)'],
          rows: [
            ['1/4"', '6.35', '0.6', '0.29'],
            ['1/4"', '6.35', '0.7', '0.33'],
            ['1/4"', '6.35', '0.8', '0.37'],
            ['3/8"', '9.52', '0.6', '0.45'],
            ['3/8"', '9.52', '0.7', '0.52'],
            ['3/8"', '9.52', '0.75', '0.55'],
            ['3/8"', '9.52', '0.8', '0.59'],
            ['1/2"', '12.7', '0.7', '0.71'],
            ['1/2"', '12.7', '0.75', '0.75'],
            ['1/2"', '12.7', '0.8', '0.80'],
            ['5/8"', '15.88', '0.8', '1.01'],
            ['5/8"', '15.88', '0.9', '1.13'],
            ['5/8"', '15.88', '1.0', '1.25'],
            ['3/4"', '19.05', '0.9', '1.37'],
            ['3/4"', '19.05', '1.0', '1.52'],
            ['7/8"', '22.2', '1.0', '1.78'],
            ['7/8"', '22.2', '1.1', '1.95'],
            ['7/8"', '22.2', '1.2', '2.12'],
            ['1"', '25.4', '1.0', '2.05'],
            ['1"', '25.4', '1.1', '2.25'],
            ['1"', '25.4', '1.2', '2.44'],
            ['1-1/8"', '28.6', '1.0', '2.32'],
            ['1-1/8"', '28.6', '1.1', '2.54'],
            ['1-1/8"', '28.6', '1.2', '2.76'],
            ['1-1/4"', '31.8', '1.1', '2.84'],
            ['1-1/4"', '31.8', '1.2', '3.08'],
            ['1-1/4"', '31.8', '1.5', '3.82'],
            ['1-3/8"', '34.9', '1.3', '3.67'],
            ['1-3/8"', '34.9', '1.4', '3.94'],
            ['1-3/8"', '34.9', '1.5', '4.21'],
            ['1-1/2"', '38.1', '1.3', '4.02'],
            ['1-1/2"', '38.1', '1.4', '4.32'],
            ['1-1/2"', '38.1', '1.5', '4.61'],
            ['1-5/8"', '41.3', '1.4', '4.69'],
            ['1-5/8"', '41.3', '1.5', '5.01'],
            ['2-1/8"', '53.9', '1.5', '6.60'],
            ['2-1/8"', '53.9', '1.8', '7.88'],
            ['2-1/8"', '53.9', '2.0', '8.72'],
          ],
        },
      },
    ],
  },
  {
    id: 'copper-fittings',
    name: 'Copper Fittings',
    icon: 'GitBranch',
    subCategories: [
      { id: 'elbows', name: 'Elbows' },
      { id: 'tees', name: 'Tees' },
      { id: 'couplings', name: 'Couplings' },
      { id: 'flare-fittings', name: 'Flare Fittings' },
      { id: 'adapters-reducers', name: 'Adapters & Reducers' },
    ],
    products: [
      { id: 'cf-1', categoryId: 'copper-fittings', subCategoryId: 'elbows', name: 'Copper Elbow 90°', shortDesc: '90-degree copper elbow for piping direction changes.', description: 'Precision-manufactured 90° copper elbows for smooth direction changes in refrigeration piping.', specs: [{ label: 'Sizes', value: '1/4" - 4"' }, { label: 'Type', value: 'Solder / Flare' }, { label: 'Material', value: 'C12200' }], applications: 'HVAC piping, refrigeration systems' },
      { id: 'cf-2', categoryId: 'copper-fittings', subCategoryId: 'tees', name: 'Copper Tee', shortDesc: 'Equal and reducing tees for branch connections.', description: 'Copper tees for creating branch connections in piping systems. Available in equal and reducing configurations.', specs: [{ label: 'Sizes', value: '1/4" - 4"' }, { label: 'Type', value: 'Equal / Reducing' }], applications: 'Refrigeration manifold, HVAC distribution' },
      { id: 'cf-3', categoryId: 'copper-fittings', subCategoryId: 'couplings', name: 'Copper Coupling', shortDesc: 'Straight couplings for tube-to-tube connections.', description: 'Straight copper couplings for joining two copper tubes of the same diameter.', specs: [{ label: 'Sizes', value: '1/4" - 4"' }], applications: 'Pipe extension, repair connections' },
      { id: 'cf-4', categoryId: 'copper-fittings', subCategoryId: 'flare-fittings', name: 'Flare Fittings', shortDesc: 'Flare-type fittings for leak-proof connections.', description: 'Precision flare fittings for reliable, leak-proof connections in HVAC and refrigeration systems.', specs: [{ label: 'Sizes', value: '1/4" - 1-1/8"' }, { label: 'Type', value: '45° flare' }], applications: 'AC installation, gas piping' },
      { id: 'cf-5', categoryId: 'copper-fittings', subCategoryId: 'adapters-reducers', name: 'Adapter & Reducer', shortDesc: 'Transition fittings for different tube sizes.', description: 'Copper adapters and reducers for connecting tubes of different diameters or transitioning between connection types.', specs: [{ label: 'Sizes', value: 'Various' }, { label: 'Type', value: 'Concentric / Eccentric' }], applications: 'System retrofit, size transition' },
    ],
  },
  {
    id: 'insulation-tubes',
    name: 'Insulation Tubes',
    icon: 'Shield',
    subCategories: [
      { id: 'standard-b1-rubber-foam-insulation', name: 'Standard B1 Rubber Foam Insulation' },
      { id: 'high-density-b1-rubber-foam-insulation', name: 'High-Density B1 Rubber Foam Insulation' },
    ],
    products: [
      {
        id: 'im-1',
        categoryId: 'insulation-tubes',
        subCategoryId: 'standard-b1-rubber-foam-insulation',
        name: 'Standard B1 Rubber Foam Insulation Tube',
        metaTitle: 'Wholesale Standard B1 Rubber Foam Insulation Tube | HVACR NET',
        metaDescription: 'Standard B1 NBR/PVC rubber foam insulation tube, density 55 kg/m³, OD 6–48 mm, wall 9–20 mm. Black & blue, flexible, flame-retardant. MOQ 1 pc. Supplier from China.',
        shortDesc: 'B1-class NBR/PVC rubber foam insulation tube with 55 kg/m³ density. Available in black (standard) and blue (optional). Flexible closed-cell structure for HVAC piping, refrigeration lines, and plumbing. Flame-retardant, low thermal conductivity, and high water vapour resistance.',
        description: 'Our Standard B1 rubber foam insulation tube is the go-to choice for general-purpose thermal insulation in HVAC, refrigeration, and plumbing systems. Built on a proven NBR/PVC blend with 55 kg/m³ density, it delivers reliable performance at a competitive price point—ideal for contractors, maintenance teams, and distributors who need consistent quality without over-specifying.\n\nMade from nitrile butadiene rubber (NBR) blended with polyvinyl chloride (PVC), this closed-cell foam prevents moisture ingress and eliminates the need for a separate vapour barrier. The B1 fire rating (Class 1 per GB/T 17794-2021) ensures the material self-extinguishes and produces low smoke density in fire conditions.',
        features: [
          'B1 Fire Rating (Class C-s2, d0, t1) — Self-extinguishing, low smoke density ≤41, LOI ≥35%',
          'Low Thermal Conductivity — 0.033 W/(m·K) at 0°C, effective for energy-saving insulation',
          'High Water Vapour Resistance — μ ≥ 12,000, closed-cell structure blocks moisture penetration',
          'Low Water Absorption — ≤0.17%, maintains insulation performance in humid environments',
          'Flexible & Easy to Install — High rebound rate (≥80%), conforms to pipes and fittings without cracking',
          'Wide Compatibility — Fits copper tube OD from 6 mm to 48 mm (1/4" to 1-7/8"), wall thickness 9/13/15/20 mm',
          'Temperature Range — -40°C to +105°C, suitable for chilled water, refrigerant lines, and hot water',
        ],
        materialStandard: [
          { label: 'Material', value: 'NBR/PVC (Nitrile Butadiene Rubber / Polyvinyl Chloride)' },
          { label: 'Fire Rating', value: 'B1 (GB/T 17794-2021), Class C-s2, d0, t1 (EN 13501-1)' },
          { label: 'Density', value: '55 kg/m³' },
          { label: 'Standard', value: 'GB/T 17794-2021, EN 14304' },
          { label: 'Color', value: 'Black (standard), Blue (optional)' },
          { label: 'Cell Structure', value: 'Closed-cell' },
        ],
        specTable: {
          headers: ['Model', 'For Copper Tube OD', 'OD (mm)', 'Wall (mm)', 'Length (m)', 'Color', 'Packing (PCS/bag)'],
          rows: [
            ['ZJ-BK-6×9', '1/4"', '6', '9', '2', 'Black', '180'],
            ['ZJ-BK-10×9', '3/8"', '10', '9', '2', 'Black', '140'],
            ['ZJ-BK-13×9', '1/2"', '13', '9', '2', 'Black', '120'],
            ['ZJ-BK-16×9', '5/8"', '16', '9', '2', 'Black', '100'],
            ['ZJ-BK-19×9', '3/4"', '19', '9', '2', 'Black', '100'],
            ['ZJ-BK-25×9', '1"', '25', '9', '2', 'Black', '80'],
            ['ZJ-BK-32×9', '1-1/4"', '32', '9', '2', 'Black', '60'],
            ['ZJ-BK-43×9', '1-5/8"', '43', '9', '2', 'Black', '50'],
            ['ZJ-BK-48×9', '1-7/8"', '48', '9', '2', 'Black', '50'],
            ['ZJ-BK-6×15', '1/4"', '6', '15', '2', 'Black', '100'],
            ['ZJ-BK-10×15', '3/8"', '10', '15', '2', 'Black', '80'],
            ['ZJ-BK-13×15', '1/2"', '13', '15', '2', 'Black', '80'],
            ['ZJ-BK-16×15', '5/8"', '16', '15', '2', 'Black', '60'],
            ['ZJ-BK-20×15', '3/4"', '20', '15', '2', 'Black', '60'],
            ['ZJ-BK-16×20', '5/8"', '16', '20', '2', 'Black', '50'],
            ['ZJ-BK-20×20', '3/4"', '20', '20', '2', 'Black', '45'],
            ['ZJ-BK-22×20', '7/8"', '22', '20', '2', 'Black', '40'],
            ['ZJ-BK-25×20', '1"', '25', '20', '2', 'Black', '40'],
            ['ZJ-BK-28×20', '1-1/8"', '28', '20', '2', 'Black', '35'],
            ['ZJ-BK-34×20', '1-1/4"', '34', '20', '2', 'Black', '30'],
            ['ZJ-BK-38×20', '1-1/2"', '38', '20', '2', 'Black', '30'],
            ['ZJ-BK-43×20', '1-5/8"', '43', '20', '2', 'Black', '25'],
            ['ZJ-BK-48×20', '1-7/8"', '48', '20', '2', 'Black', '25'],
            ['ZJ-BL-6×9', '1/4"', '6', '9', '2', 'Blue', '180'],
            ['ZJ-BL-10×9', '3/8"', '10', '9', '2', 'Blue', '140'],
            ['ZJ-BL-13×9', '1/2"', '13', '9', '2', 'Blue', '120'],
            ['ZJ-BL-16×9', '5/8"', '16', '9', '2', 'Blue', '100'],
            ['ZJ-BL-19×9', '3/4"', '19', '9', '2', 'Blue', '100'],
            ['ZJ-BL-25×9', '1"', '25', '9', '2', 'Blue', '80'],
            ['ZJ-BL-32×9', '1-1/4"', '32', '9', '2', 'Blue', '60'],
            ['ZJ-BL-43×9', '1-5/8"', '43', '9', '2', 'Blue', '50'],
            ['ZJ-BL-48×9', '1-7/8"', '48', '9', '2', 'Blue', '50'],
            ['ZJ-BL-6×13', '1/4"', '6', '13', '2', 'Blue', '120'],
            ['ZJ-BL-10×13', '3/8"', '10', '13', '2', 'Blue', '110'],
            ['ZJ-BL-13×13', '1/2"', '13', '13', '2', 'Blue', '100'],
            ['ZJ-BL-16×13', '5/8"', '16', '13', '2', 'Blue', '80'],
            ['ZJ-BL-6×15', '1/4"', '6', '15', '2', 'Blue', '100'],
            ['ZJ-BL-10×15', '3/8"', '10', '15', '2', 'Blue', '80'],
            ['ZJ-BL-13×15', '1/2"', '13', '15', '2', 'Blue', '80'],
            ['ZJ-BL-16×15', '5/8"', '16', '15', '2', 'Blue', '60'],
            ['ZJ-BL-20×15', '3/4"', '20', '15', '2', 'Blue', '60'],
            ['ZJ-BL-16×20', '5/8"', '16', '20', '2', 'Blue', '50'],
            ['ZJ-BL-20×20', '3/4"', '20', '20', '2', 'Blue', '45'],
            ['ZJ-BL-22×20', '7/8"', '22', '20', '2', 'Blue', '40'],
            ['ZJ-BL-25×20', '1"', '25', '20', '2', 'Blue', '40'],
            ['ZJ-BL-28×20', '1-1/8"', '28', '20', '2', 'Blue', '35'],
            ['ZJ-BL-34×20', '1-1/4"', '34', '20', '2', 'Blue', '30'],
            ['ZJ-BL-38×20', '1-1/2"', '38', '20', '2', 'Blue', '30'],
            ['ZJ-BL-43×20', '1-5/8"', '43', '20', '2', 'Blue', '25'],
            ['ZJ-BL-48×20', '1-7/8"', '48', '20', '2', 'Blue', '25'],
          ],
        },
        applications: 'Air conditioning chilled water pipes, refrigeration suction and discharge lines, hot and cold water plumbing systems, ductwork insulation, HVAC maintenance and retrofit projects',
        images: [
          '/images/standard-b1-01.jpg',
          '/images/standard-b1-02.jpg',
          '/images/standard-b1-03.jpg',
          '/images/standard-b1-04.jpg',
          '/images/standard-b1-05.jpg',
        ],
      },
      {
        id: 'im-2',
        categoryId: 'insulation-tubes',
        subCategoryId: 'high-density-b1-rubber-foam-insulation',
        name: 'High-Density B1 Rubber Foam Insulation Tube',
        metaTitle: 'Wholesale High-Density B1 Rubber Foam Insulation Tube | HVACR NET',
        metaDescription: 'High-density B1 NBR/PVC rubber foam insulation tube, 65 kg/m³, OD 6–32 mm, wall 9–20 mm. Blue & red, low TVOC, RoHS, -50 to 110°C. MOQ 1 pc. China supplier.',
        shortDesc: 'Premium high-density B1 rubber foam insulation tube at 65 kg/m³ for demanding HVAC and refrigeration applications. Available in blue and red. Features ultra-low TVOC emission (≤0.02 mg/m³), RoHS compliance, and Green Building 3-star certification. Wider temperature range (-50°C to +110°C) and higher structural rigidity than standard density foam.',
        description: 'Our High-Density B1 rubber foam insulation tube is engineered for projects that demand superior structural integrity, wider operating temperature range, and stricter environmental compliance. At 65 kg/m³ density, this tube offers enhanced rigidity and durability compared to standard 55 kg/m³ foam—ideal for critical HVAC systems, clean-room environments, and green building projects with low-VOC requirements.\n\nManufactured from high-grade NBR/PVC compound with optimized foaming process, the 65 kg/m³ density creates a tighter closed-cell structure that resists compression and maintains shape over time. The B1 fire rating ensures self-extinguishing performance with low smoke emission. Ultra-low TVOC formulation (≤0.02 mg/m³) meets stringent indoor air quality standards for hospitals, laboratories, and commercial buildings.',
        features: [
          'High Density 65 kg/m³ — Enhanced rigidity and structural stability, resists compression and deformation',
          'B1 Fire Rating (Class C-s2, d0, t1) — Self-extinguishing, low smoke density, LOI ≥36%',
          'Wider Temperature Range — -50°C to +110°C, suitable for extreme cold and hot water applications',
          'Ultra-Low TVOC Emission — ≤0.02 mg/m³, meets green building and indoor air quality standards',
          'RoHS Compliant — Free from heavy metals and hazardous substances',
          'Green Building 3-Star Certified — Meets China\'s highest green building material standard',
          'High Water Vapour Resistance — μ ≥ 10,000, closed-cell structure blocks moisture',
          'Color Options — Blue and red available for color-coding hot/cold lines or system identification',
        ],
        materialStandard: [
          { label: 'Material', value: 'NBR/PVC (Nitrile Butadiene Rubber / Polyvinyl Chloride)' },
          { label: 'Fire Rating', value: 'B1 (GB/T 17794-2021), Class C-s2, d0, t1 (EN 13501-1)' },
          { label: 'Density', value: '65 kg/m³' },
          { label: 'Standard', value: 'GB/T 17794-2021, EN 14304' },
          { label: 'Color', value: 'Blue (standard), Red (optional)' },
          { label: 'Cell Structure', value: 'Closed-cell' },
          { label: 'TVOC Emission', value: '≤0.02 mg/m³' },
          { label: 'Certifications', value: 'RoHS, Green Building 3-Star' },
        ],
        specTable: {
          headers: ['Model', 'For Copper Tube OD', 'OD (mm)', 'Wall (mm)', 'Length (m)', 'Color', 'Packing (PCS/bag)'],
          rows: [
            ['JH-BL-25×9', '1"', '25', '9', '1.8', 'Blue', '56'],
            ['JH-BL-32×9', '1-1/4"', '32', '9', '1.8', 'Blue', '—'],
            ['JH-BL-6×15', '1/4"', '6', '15', '2', 'Blue', '81'],
            ['JH-BL-10×15', '3/8"', '10', '15', '2', 'Blue', '64'],
            ['JH-BL-13×15', '1/2"', '13', '15', '2', 'Blue', '56'],
            ['JH-BL-16×15', '5/8"', '16', '15', '2', 'Blue', '49'],
            ['JH-BL-20×15', '3/4"', '20', '15', '2', 'Blue', '42'],
            ['YF-RD-25×9', '1"', '25', '9', '1.8', 'Red', '56'],
            ['YF-RD-25×10', '1"', '25', '10', '2', 'Red', '56'],
            ['YF-RD-6×15', '1/4"', '6', '15', '2', 'Red', '81'],
            ['YF-RD-10×15', '3/8"', '10', '15', '2', 'Red', '64'],
            ['YF-RD-13×15', '1/2"', '13', '15', '2', 'Red', '56'],
            ['YF-RD-16×20', '5/8"', '16', '20', '2', 'Red', '30'],
            ['YF-RD-20×20', '3/4"', '20', '20', '2', 'Red', '30'],
          ],
        },
        applications: 'High-performance HVAC systems in commercial buildings, hospital and laboratory ventilation systems, clean-room and data center cooling systems, green building projects requiring low-VOC materials, refrigeration systems with extreme temperature requirements, hot water systems up to 110°C, color-coded piping systems (blue for cold, red for hot)',
        images: [
          '/images/high-density-b1-01.jpg',
          '/images/high-density-b1-02.jpg',
          '/images/high-density-b1-03.jpg',
          '/images/high-density-b1-04.jpg',
          '/images/high-density-b1-05.jpg',
        ],
      },
    ],
  },
  {
    id: 'valves',
    name: 'Valves',
    icon: 'Settings',
    subCategories: [
      {
        id: 'solenoid-valves',
        name: 'Solenoid Valves',
        subCategories: [
          { id: 'solenoid-valves-overview', name: 'Category Overview', isOverview: true },
          { id: 'standard-piston-nc', name: 'Standard Piston Solenoid Valve — ODF, NC (HVD)' },
          { id: 'high-flow-flanged-piston', name: 'High Flow Solenoid Valve — Piston, Flanged ODF (HVP)' },
          { id: 'clamping-type-small-port', name: 'Clamping Type Solenoid Valve — Small Port (HV)' },
          { id: 'clamping-type-large-port', name: 'Clamping Type Solenoid Valve — Large Port (HV)' },
          { id: 'ip65-direct-operated', name: 'IP65 Sealed Solenoid Valve — Direct Operated (SV)' },
          { id: 'ip65-servo-operated', name: 'IP65 Sealed Solenoid Valve — Servo Operated (SV)' },
          { id: 'low-power-8w-direct', name: 'Low Power Solenoid Valve 8W — Direct Operated (10 Series)' },
          { id: 'low-power-8w-servo', name: 'Low Power Solenoid Valve 8W — Servo Operated (10 Series)' },
          { id: 'normally-open-small-port', name: 'Normally Open Solenoid Valve — Small Port (HVK)' },
          { id: 'normally-open-large-port', name: 'Normally Open Solenoid Valve — Large Port (HVK)' },
          { id: 'compressor-unloading-flanged', name: 'Compressor Unloading Solenoid Valve — Flanged (HV)' },
          { id: 'compressor-unloading-odf', name: 'Compressor Unloading Solenoid Valve — ODF (HV)' },
          { id: 'hot-gas-defrost-3-way', name: 'Hot Gas Defrost Solenoid Valve — 3-Way (HVS)' },
          { id: 'high-flow-piston-odf', name: 'High Flow Piston Solenoid Valve — ODF Brazed (HVDF)' },
          { id: 'high-flow-piston-flanged', name: 'High Flow Piston Solenoid Valve — Flanged, Built-in Filter (HVPF)' },
        ],
      },
      {
        id: 'ball-valves',
        name: 'Ball Valves',
        subCategories: [
          { id: 'ball-valves-overview', name: 'Category Overview', isOverview: true },
          { id: 'electric-ball-valve-full-bore', name: 'Electric Ball Valve — Full Bore, ODF (DQF)' },
          { id: 'manual-ball-valve-full-bore', name: 'Manual Ball Valve — Full Bore, ODF (HBC)' },
          { id: 'manual-ball-valve-reduced-bore', name: 'Manual Ball Valve — Reduced Bore, ODF (QFT)' },
          { id: 'co2-ball-valve-120bar', name: 'CO₂ Ball Valve — Full Bore, 120 bar (QF-CO2)' },
          { id: 'threaded-ball-valve-npt', name: 'Threaded Ball Valve — NPT Connection (GFM-S)' },
        ],
      },
      {
        id: 'thermal-expansion-valves',
        name: 'Thermostatic Expansion Valves',
        subCategories: [
          { id: 'thermal-expansion-valves-overview', name: 'Category Overview', isOverview: true },
          { id: 'trf-heavy-duty-txv', name: 'Heavy-Duty TXV — TRF Series (SAE Flare)' },
          { id: 'ter-universal-txv', name: 'Universal TXV — TER Series (ODF / SAE Flare)' },
          { id: 'tf-replaceable-orifice', name: 'Universal TXV, Replaceable Orifice — TF Series' },
          { id: 'tf-core-replaceable-orifice', name: 'Replaceable Orifice — TXV Core 0#–6#' },
        ],
      },
      {
        id: 'sight-glasses',
        name: 'Sight Glasses',
        subCategories: [
          { id: 'sight-glasses-overview', name: 'Category Overview', isOverview: true },
          { id: 'moisture-indicator-brazed-odf', name: 'Moisture Indicator – Brazed ODF' },
          { id: 'moisture-indicator-sae-flare', name: 'Moisture Indicator – SAE Flare' },
          { id: 'moisture-indicator-sae-flare-mf', name: 'Moisture Indicator – SAE Flare M/F' },
        ],
      },
      {
        id: 'safety-valves',
        name: 'Safety Valves',
        subCategories: [
          { id: 'safety-valves-overview', name: 'Category Overview', isOverview: true },
          { id: 'fs-inline-npt', name: 'NPT/NPT Safety Valve' },
          { id: 'fs-inline-npt-flare', name: 'NPT/SAE Safety Valve' },
          { id: 'fl-angle-npt-flare', name: 'Angle SAE Safety Valve' },
          { id: 'fl-angle-npt-g', name: 'Angle G-Thread Safety Valve' },
          { id: 'hs-2f-dual-outlet', name: 'Dual Outlet Relief Valve' },
        ],
      },
      {
        id: 'check-valves',
        name: 'Check Valves',
        subCategories: [
          { id: 'check-valves-overview', name: 'Category Overview', isOverview: true },
          { id: 'cv-sae-flare', name: 'SAE Flare Check Valve' },
          { id: 'cv-brazed-odf', name: 'Brazed ODF Check Valve' },
          { id: 'cvr-cvrh-right-angle', name: 'Right-Angle Check Valve' },
          { id: 'cvs-diaphragm', name: 'Diaphragm Check Valve' },
        ],
      },
      {
        id: 'stop-valves',
        name: 'Stop Valves',
        subCategories: [
          { id: 'stop-valves-overview', name: 'Category Overview', isOverview: true },
          { id: 'km-sae-diaphragm-stop', name: 'Twin-Diaphragm Stop Valve — SAE Flare (KM)' },
          { id: 'km-odf-diaphragm-stop', name: 'Twin-Diaphragm Stop Valve — ODF Brazed (KM)' },
          { id: 'hs-l-angle-stop', name: '90° Angle Stop Valve — SAE × NPT (HS-L)' },
          { id: 'hs-ol-angle-stop', name: 'Oil-Line Angle Stop Valve — SAE Flare (HS-OL)' },
          { id: 'hs-ol-w-reduced-bore', name: 'Reduced-Bore Angle Stop Valve — SAE Flare (HS-OL-W)' },
        ],
      },
      { id: '4-way-reversing-valves', name: '4-Way Reversing Valves' },
    ],
    products: [
      { id: 'v-1', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'standard-piston-nc', images: ['/images/hvd-standard-01.jpg'], metaTitle: 'Standard Piston Solenoid Valve (ODF, NC) | Refrigeration', metaDescription: 'NC piston solenoid valve with brazed ODF, 3/8\"–1-5/8\", Kv 0.8–25 m³/h, MWP 45 bar, AC220/380V. 8 models in stock. MOQ 1 pc.', name: 'Standard Solenoid Valve — Piston, NC, Brazed ODF (HVD Series)', shortDesc: 'The standard mainstay refrigeration solenoid valve in this range, the HVD Series features a piston structure and pure ODF brazed connection for reliable high-pressure operation. With 8 models covering port sizes from 3/8\" to 1-5/8\", it serves a wide range of HCFC and HFC refrigeration and air conditioning systems.', description: '• Servo-operated solenoid valve designed for one-way flow control in refrigeration, cold storage, and air conditioning systems.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately) for flexible installation and maintenance.', features: [
      "Proprietary solenoid coil with excellent waterproof performance (IP65)",
      "Advanced materials provide superior high and low temperature resistance",
      "24W high-power solenoid coil delivers strong valve opening capability",
      "Large piston stroke ensures high flow rate performance",
      "Various AC and DC solenoid coil options available",
      "Maximum welded connection size: 1-5/8\""
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HVD8-3T", "3/8\"", "0.8"],
      ["HVD10-4T", "1/2\"", "1.4"],
      ["HVD10-5T", "5/8\"", "1.9"],
      ["HVD15-6T", "3/4\"", "2.6"],
      ["HVD15-7T", "7/8\"", "2.8"],
      ["HVD25-9T", "1-1/8\"", "10"],
      ["HVD32-11T", "1-3/8\"", "16"],
      ["HVD40-13T", "1-5/8\"", "25"]
    ] }, specs: [
      { "label": "Series Code", "value": "HVD" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / AC220V / 50Hz" },
      { "label": "Connection Type", "value": "Brazed (ODF)" },
      { "label": "Valve Type", "value": "Piston" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-2', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'high-flow-flanged-piston', images: ['/images/hvp-high-flow-01.png'], metaTitle: 'High Flow Solenoid Valve, Flanged ODF | Refrigeration', metaDescription: 'High flow NC piston solenoid valve with flanged ODF, 1-1/8\"–2-1/8\", Kv 10–28 m³/h, MWP 45 bar. Large-diameter refrigeration. MOQ 1 pc.', name: 'High Flow Solenoid Valve — Piston, NC, Flanged ODF (HVP Series)', shortDesc: 'Delivering the highest flow capacity among standard refrigeration solenoid valves, the HVP Series features a flanged-edge valve body designed for large-diameter refrigeration applications. With 4 models covering ports from 1-1/8\" to 2-1/8\" and Kv values up to 28 m³/h, it is ideal for industrial and commercial refrigeration systems requiring high-capacity refrigerant flow.', description: '• Servo-operated solenoid valve designed for one-way flow control in refrigeration, cold storage, and air conditioning systems.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately) for flexible installation and maintenance.', features: [
      "Proprietary solenoid coil with excellent waterproof performance (IP65)",
      "Advanced materials provide superior high and low temperature resistance",
      "24W high-power solenoid coil delivers strong valve opening capability",
      "Large piston stroke ensures high flow rate performance",
      "Various AC and DC solenoid coil options available",
      "Maximum welded connection size: 2-1/8\""
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HVP25", "1-1/8\"", "10"],
      ["HVP32", "1-3/8\"", "16"],
      ["HVP40", "1-5/8\"", "25"],
      ["HVP54", "2-1/8\"", "28"]
    ] }, specs: [
      { "label": "Series Code", "value": "HVP" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / AC220V / 50Hz" },
      { "label": "Connection Type", "value": "Brazed (ODF, flanged edge)" },
      { "label": "Valve Type", "value": "Piston" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-3', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'clamping-type-small-port', images: ['/images/hv-clamping-small-01.png'], metaTitle: 'Clamping Type Solenoid Valve, Small Port | Refrigeration', metaDescription: 'Small port clamping solenoid valve, diaphragm NC, SAE flare/ODF, 1/4\"–3/8\", Kv 0.2–0.27, MWP 45 bar, wide voltage. MOQ 1 pc.', name: 'Clamping Type Solenoid Valve — Small Port, Diaphragm, NC (HV Series)', shortDesc: 'A compact diaphragm solenoid valve with a clamping coil design that allows tool-free coil removal for quick maintenance, the HV Series (Small Port) covers port sizes from 1/4\" to 3/8\" and offers the widest voltage range in the lineup (AC380V/220V/110V/24V, DC12V). It is ideal for compact refrigeration and air conditioning installations.', description: '• Direct-operated or servo-operated solenoid valve designed for one-way flow control.\n• Used on liquid lines, suction lines, and hot gas lines in refrigeration, cold storage, and air conditioning units.\n• Precision-engineered valve seat and seals deliver excellent sealing performance.\n• Compatible with coils of various voltages for flexible electrical configuration.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "NC (Normally Closed) type available",
      "Various port sizes available to suit different system requirements",
      "Coils of various power supply options available for selection",
      "9W solenoid coil with MOPD up to 3.1 MPa",
      "Clamping-type design enables tool-free disassembly using only a screwdriver",
      "Suitable for diverse applications in refrigeration, cold storage, and air conditioning",
      "Sealed coil with extended service life, suitable for harsh environments",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HV3-2", "1/4\"", "0.2"],
      ["HV3-2T", "1/4\"", "0.2"],
      ["HV3-3", "3/8\"", "0.27"],
      ["HV3-3T", "3/8\"", "0.27"]
    ] }, specs: [
      { "label": "Series Code", "value": "HV (Small Port)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-4', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'clamping-type-large-port', images: ['/images/hv-clamping-large-01.png'], metaTitle: 'Clamping Type Solenoid Valve, 3/8"-1-1/8" | Refrigeration', metaDescription: 'Large port clamping solenoid valve, diaphragm NC, 3/8\"–1-1/8\", Kv 0.8–10, MWP 45 bar, wide voltage AC/DC. 14 models. MOQ 1 pc.', name: 'Clamping Type Solenoid Valve — Large Port, Diaphragm, NC (HV Series)', shortDesc: 'The large-port variant of the clamping-type solenoid valve, covering port sizes from 1/2\" to 1-1/8\" with Kv values up to 4.5 m³/h. Shares the same tool-free clamping coil design as the small-port version, making it ideal for medium-capacity refrigeration and air conditioning systems.', description: '• Direct-operated or servo-operated solenoid valve designed for one-way flow control.\n• Used on liquid lines, suction lines, and hot gas lines in refrigeration, cold storage, and air conditioning units.\n• Precision-engineered valve seat and seals deliver excellent sealing performance.\n• Compatible with coils of various voltages for flexible electrical configuration.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "NC (Normally Closed) type available",
      "Various port sizes available to suit different system requirements",
      "Coils of various power supply options available for selection",
      "9W solenoid coil with MOPD up to 3.1 MPa",
      "Clamping-type design enables tool-free disassembly using only a screwdriver",
      "Suitable for diverse applications in refrigeration, cold storage, and air conditioning",
      "Sealed coil with extended service life, suitable for harsh environments",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HV5-4", "1/2\"", "0.5"],
      ["HV5-4T", "1/2\"", "0.5"],
      ["HV8-6", "3/4\"", "1.2"],
      ["HV8-6T", "3/4\"", "1.2"],
      ["HV10-8", "7/8\"", "2.0"],
      ["HV10-8T", "7/8\"", "2.0"],
      ["HV15-10", "1-1/8\"", "4.5"],
      ["HV15-10T", "1-1/8\"", "4.5"]
    ] }, specs: [
      { "label": "Series Code", "value": "HV (Large Port)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-5', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'ip65-direct-operated', images: ['/images/sv-ip65-direct-01.png'], metaTitle: 'IP65 Sealed Solenoid Valve, Direct Operated | Refrigeration', metaDescription: 'Direct operated NC solenoid valve with IP65 sealed coil, diaphragm, 1/4\"–3/8\", Kv 0.2–0.27, zero min pressure differential. MOQ 1 pc.', name: 'IP65 Direct-Acting Solenoid Valve — Diaphragm, NC (SV Series)', shortDesc: 'A compact direct-acting solenoid valve with IP65 protection rating, the SV Series (Direct) covers port sizes from 1/4\" to 3/8\". Its direct-acting design ensures reliable operation even at zero pressure differential, making it suitable for small-capacity refrigeration systems.', description: '• Direct-operated solenoid valve designed for one-way flow control in refrigeration and air conditioning systems.\n• IP65 protection rating ensures reliable operation in humid and dusty environments.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "IP65 protection rating for harsh environment operation",
      "Direct-acting design works at zero pressure differential",
      "9W solenoid coil with MOPD up to 3.1 MPa",
      "Various AC and DC voltage options available",
      "Compact diaphragm structure for reliable sealing",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["SV3-2", "1/4\"", "0.2"],
      ["SV3-2T", "1/4\"", "0.2"],
      ["SV3-3", "3/8\"", "0.27"],
      ["SV3-3T", "3/8\"", "0.27"]
    ] }, specs: [
      { "label": "Series Code", "value": "SV (Direct)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Direct-Acting" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-6', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'ip65-servo-operated', images: ['/images/sv-ip65-servo-01.png'], metaTitle: 'IP65 Sealed Solenoid Valve, Servo Operated | Refrigeration', metaDescription: 'Servo NC solenoid valve with IP65 sealed coil, diaphragm, 3/8\"–7/8\", Kv 0.8–5.7, MWP 45 bar, maintenance-free. 9 models. MOQ 1 pc.', name: 'IP65 Servo-Operated Solenoid Valve — Diaphragm, NC (SV Series)', shortDesc: 'The servo-operated variant of the IP65 solenoid valve, covering larger port sizes from 1/2\" to 1-1/8\" with Kv values up to 4.5 m³/h. Ideal for medium-capacity refrigeration systems requiring higher flow rates.', description: '• Servo-operated solenoid valve designed for one-way flow control in refrigeration and air conditioning systems.\n• IP65 protection rating ensures reliable operation in humid and dusty environments.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "IP65 protection rating for harsh environment operation",
      "Servo-operated design for higher flow capacity",
      "9W solenoid coil with MOPD up to 3.1 MPa",
      "Various AC and DC voltage options available",
      "Compact diaphragm structure for reliable sealing",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["SV5-4", "1/2\"", "0.5"],
      ["SV5-4T", "1/2\"", "0.5"],
      ["SV8-6", "3/4\"", "1.2"],
      ["SV8-6T", "3/4\"", "1.2"],
      ["SV10-8", "7/8\"", "2.0"],
      ["SV10-8T", "7/8\"", "2.0"],
      ["SV15-10", "1-1/8\"", "4.5"],
      ["SV15-10T", "1-1/8\"", "4.5"]
    ] }, specs: [
      { "label": "Series Code", "value": "SV (Servo)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-7', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'low-power-8w-direct', images: ['/images/10-8w-direct-01.jpg'], metaTitle: 'Low Power Solenoid Valve 8W, Direct Operated | Refrigeration', metaDescription: 'Direct operated NC solenoid valve, 8W low power open coil, diaphragm, 1/4\"–3/8\", Kv 0.2–0.27, MWP 45 bar. Energy-efficient. MOQ 1 pc.', name: '8W Low Power Direct-Acting Solenoid Valve — Diaphragm, NC (10 Series)', shortDesc: 'An energy-efficient direct-acting solenoid valve with only 8W power consumption, the 10 Series (Direct) covers port sizes from 1/4\" to 3/8\". Its low power design reduces heat generation and extends coil life, making it ideal for continuous-operation refrigeration systems.', description: '• Direct-operated solenoid valve designed for one-way flow control in refrigeration and air conditioning systems.\n• Ultra-low 8W power consumption reduces heat generation and energy costs.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "Ultra-low 8W power consumption for energy efficiency",
      "Direct-acting design works at zero pressure differential",
      "Reduced heat generation extends coil service life",
      "Various AC and DC voltage options available",
      "Compact diaphragm structure for reliable sealing",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["10-3-2", "1/4\"", "0.2"],
      ["10-3-2T", "1/4\"", "0.2"],
      ["10-3-3", "3/8\"", "0.27"],
      ["10-3-3T", "3/8\"", "0.27"]
    ] }, specs: [
      { "label": "Series Code", "value": "10 (Direct)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Direct-Acting" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-8', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'low-power-8w-servo', images: ['/images/10-8w-servo-01.jpg'], metaTitle: 'Low Power Solenoid Valve 8W, Servo Operated | Refrigeration', metaDescription: 'Servo NC solenoid valve, 8W low power open coil, diaphragm, 3/8\"–3/4\", Kv 0.8–2.6, MWP 45 bar, energy-efficient. 8 models. MOQ 1 pc.', name: '8W Low Power Servo-Operated Solenoid Valve — Diaphragm, NC (10 Series)', shortDesc: 'The servo-operated variant of the 8W low power solenoid valve, covering larger port sizes from 1/2\" to 1-1/8\" with Kv values up to 4.5 m³/h. Combines energy efficiency with higher flow capacity for medium-capacity refrigeration systems.', description: '• Servo-operated solenoid valve designed for one-way flow control in refrigeration and air conditioning systems.\n• Ultra-low 8W power consumption reduces heat generation and energy costs.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "Ultra-low 8W power consumption for energy efficiency",
      "Servo-operated design for higher flow capacity",
      "Reduced heat generation extends coil service life",
      "Various AC and DC voltage options available",
      "Compact diaphragm structure for reliable sealing",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["10-5-4", "1/2\"", "0.5"],
      ["10-5-4T", "1/2\"", "0.5"],
      ["10-8-6", "3/4\"", "1.2"],
      ["10-8-6T", "3/4\"", "1.2"],
      ["10-10-8", "7/8\"", "2.0"],
      ["10-10-8T", "7/8\"", "2.0"],
      ["10-15-10", "1-1/8\"", "4.5"],
      ["10-15-10T", "1-1/8\"", "4.5"]
    ] }, specs: [
      { "label": "Series Code", "value": "10 (Servo)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-9', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'normally-open-small-port', images: ['/images/hvk-no-small-01.png'], metaTitle: 'Normally Open Solenoid Valve, Small Port | Refrigeration', metaDescription: 'Small port normally open (NO) solenoid valve, diaphragm, 1/4\"–3/8\", Kv 0.2–0.8, MWP 45 bar, fail-safe open, CE/UL. 6 models. MOQ 1 pc.', name: 'Normally Open Solenoid Valve — Small Port, Diaphragm (HVK Series)', shortDesc: 'A normally open (NO) solenoid valve that remains open when de-energized and closes when powered, the HVK Series (Small Port) covers port sizes from 1/4\" to 3/8\". Ideal for safety applications where flow must continue during power failure.', description: '• Direct-operated normally open solenoid valve designed for one-way flow control.\n• Remains open when de-energized, closes when powered — ideal for safety-critical applications.\n• Used on liquid lines, suction lines, and hot gas lines in refrigeration and air conditioning units.\n• Compatible with coils of various voltages for flexible electrical configuration.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "Normally Open (NO) configuration for safety applications",
      "Various port sizes available to suit different system requirements",
      "Coils of various power supply options available for selection",
      "9W solenoid coil with MOPD up to 3.1 MPa",
      "Clamping-type design enables tool-free disassembly using only a screwdriver",
      "Suitable for diverse applications in refrigeration, cold storage, and air conditioning",
      "Sealed coil with extended service life, suitable for harsh environments",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HVK3-2", "1/4\"", "0.2"],
      ["HVK3-2T", "1/4\"", "0.2"],
      ["HVK3-3", "3/8\"", "0.27"],
      ["HVK3-3T", "3/8\"", "0.27"]
    ] }, specs: [
      { "label": "Series Code", "value": "HVK (Small Port)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Direct-Acting" },
      { "label": "NO/NC", "value": "NO (Normally Open)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-10', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'normally-open-large-port', images: ['/images/hvk-no-large-01.png'], metaTitle: 'Normally Open Solenoid Valve, 1/2"-1-1/8" | Refrigeration', metaDescription: 'Large port normally open (NO) solenoid valve, diaphragm, 1/2\"–1-1/8\", Kv 0.8–10, MWP 45 bar, fail-safe open. 12 models. MOQ 1 pc.', name: 'Normally Open Solenoid Valve — Large Port, Diaphragm (HVK Series)', shortDesc: 'The large-port variant of the normally open solenoid valve, covering port sizes from 1/2\" to 1-1/8\" with Kv values up to 4.5 m³/h. Ideal for medium-capacity refrigeration systems requiring fail-open safety configuration.', description: '• Direct-operated normally open solenoid valve designed for one-way flow control.\n• Remains open when de-energized, closes when powered — ideal for safety-critical applications.\n• Used on liquid lines, suction lines, and hot gas lines in refrigeration and air conditioning units.\n• Compatible with coils of various voltages for flexible electrical configuration.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "Normally Open (NO) configuration for safety applications",
      "Various port sizes available to suit different system requirements",
      "Coils of various power supply options available for selection",
      "9W solenoid coil with MOPD up to 3.1 MPa",
      "Clamping-type design enables tool-free disassembly using only a screwdriver",
      "Suitable for diverse applications in refrigeration, cold storage, and air conditioning",
      "Sealed coil with extended service life, suitable for harsh environments",
      "Certifications: ISO 9001, CE, UL"
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HVK5-4", "1/2\"", "0.5"],
      ["HVK5-4T", "1/2\"", "0.5"],
      ["HVK8-6", "3/4\"", "1.2"],
      ["HVK8-6T", "3/4\"", "1.2"],
      ["HVK10-8", "7/8\"", "2.0"],
      ["HVK10-8T", "7/8\"", "2.0"],
      ["HVK15-10", "1-1/8\"", "4.5"],
      ["HVK15-10T", "1-1/8\"", "4.5"]
    ] }, specs: [
      { "label": "Series Code", "value": "HVK (Large Port)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / 220V / 110V / 24V 50/60Hz, DC12V" },
      { "label": "Connection Type", "value": "SAE Flare / Brazed (ODF)" },
      { "label": "Valve Type", "value": "Diaphragm" },
      { "label": "Opening Type", "value": "Direct-Acting" },
      { "label": "NO/NC", "value": "NO (Normally Open)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-11', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'compressor-unloading-flanged', images: ['/images/hv-unloading-flanged-01.png'], metaTitle: 'Compressor Unloading Solenoid Valve, Flanged | Refrigeration', metaDescription: 'Flanged NC unloading solenoid valve, piston direct operated, IP67 junction box, Kv 0.27, MWP 45 bar, compressor unloading. MOQ 1 pc.', name: 'Unloading Solenoid Valve — Flanged, Piston, NC (HV Series)', shortDesc: 'A high-capacity unloading solenoid valve with flanged connection, designed for large-diameter refrigeration systems. The HV Series (Unloading, Flanged) covers port sizes from 1-1/8\" to 2-1/8\" with Kv values up to 28 m³/h, ideal for industrial refrigeration compressor unloading applications.', description: '• Servo-operated solenoid valve designed for compressor unloading in large refrigeration systems.\n• Flanged connection ensures secure, leak-free installation on large-diameter pipelines.\n• Suitable for hot gas bypass and capacity control applications.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "High-capacity piston design for large-diameter applications",
      "Flanged connection for secure, leak-free installation",
      "24W high-power solenoid coil delivers strong valve opening capability",
      "Various AC and DC solenoid coil options available",
      "Suitable for compressor unloading and capacity control",
      "Maximum connection size: 2-1/8\""
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HV25F", "1-1/8\"", "10"],
      ["HV32F", "1-3/8\"", "16"],
      ["HV40F", "1-5/8\"", "25"],
      ["HV54F", "2-1/8\"", "28"]
    ] }, specs: [
      { "label": "Series Code", "value": "HV (Unloading, Flanged)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / AC220V / 50Hz" },
      { "label": "Connection Type", "value": "Flanged" },
      { "label": "Valve Type", "value": "Piston" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-12', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'compressor-unloading-odf', images: ['/images/hv-unloading-odf-01.png'], metaTitle: 'Compressor Unloading Solenoid Valve, ODF | Refrigeration', metaDescription: 'ODF brazed NC unloading solenoid valve, piston direct operated, 3/8\", Kv 0.2, MWP 45 bar, compressor unloading, compact design. MOQ 1 pc.', name: 'Unloading Solenoid Valve — Brazed ODF, Piston, NC (HV Series)', shortDesc: 'A high-capacity unloading solenoid valve with brazed ODF connection, designed for large-diameter refrigeration systems. The HV Series (Unloading, ODF) covers port sizes from 1-1/8\" to 2-1/8\" with Kv values up to 28 m³/h, ideal for industrial refrigeration compressor unloading applications.', description: '• Servo-operated solenoid valve designed for compressor unloading in large refrigeration systems.\n• Brazed ODF connection ensures secure, leak-free installation on large-diameter pipelines.\n• Suitable for hot gas bypass and capacity control applications.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "High-capacity piston design for large-diameter applications",
      "Brazed ODF connection for secure, leak-free installation",
      "24W high-power solenoid coil delivers strong valve opening capability",
      "Various AC and DC solenoid coil options available",
      "Suitable for compressor unloading and capacity control",
      "Maximum connection size: 2-1/8\""
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HV25T", "1-1/8\"", "10"],
      ["HV32T", "1-3/8\"", "16"],
      ["HV40T", "1-5/8\"", "25"],
      ["HV54T", "2-1/8\"", "28"]
    ] }, specs: [
      { "label": "Series Code", "value": "HV (Unloading, ODF)" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / AC220V / 50Hz" },
      { "label": "Connection Type", "value": "Brazed (ODF)" },
      { "label": "Valve Type", "value": "Piston" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-13', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'hot-gas-defrost-3-way', images: ['/images/hvs-hot-gas-01.png'], metaTitle: 'Hot Gas Defrost Solenoid Valve, 3-Way | Refrigeration', metaDescription: '3-way hot gas defrost solenoid valve, piston servo NC, MWP 30 bar, dual Kv, −35°C~+105°C. Switches cooling/defrost modes. MOQ 1 pc.', name: 'Hot Gas Defrost Solenoid Valve — Piston, NC, Brazed ODF (HVS Series)', shortDesc: 'A specialized solenoid valve designed for hot gas defrost applications in refrigeration systems, the HVS Series features a piston structure and brazed ODF connection. With models covering port sizes from 1/2\" to 1-5/8\", it enables efficient defrost cycles in cold storage and commercial refrigeration systems.', description: '• Servo-operated solenoid valve specifically designed for hot gas defrost in refrigeration systems.\n• Enables efficient defrost cycles by redirecting hot discharge gas to the evaporator.\n• Suitable for installation on hot gas defrost lines in cold storage and commercial refrigeration.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "Specialized design for hot gas defrost applications",
      "Piston structure for reliable high-pressure operation",
      "24W high-power solenoid coil delivers strong valve opening capability",
      "Various AC and DC solenoid coil options available",
      "Brazed ODF connection for secure, leak-free installation",
      "Maximum connection size: 1-5/8\""
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HVS15-6T", "1/2\"", "2.6"],
      ["HVS15-7T", "5/8\"", "2.8"],
      ["HVS25-9T", "3/4\"", "5.0"],
      ["HVS32-11T", "1-1/8\"", "10"],
      ["HVS40-13T", "1-3/8\"", "16"],
      ["HVS50-15T", "1-5/8\"", "25"]
    ] }, specs: [
      { "label": "Series Code", "value": "HVS" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / AC220V / 50Hz" },
      { "label": "Connection Type", "value": "Brazed (ODF)" },
      { "label": "Valve Type", "value": "Piston" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-14', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'high-flow-piston-odf', images: ['/images/hvdf-high-flow-01.png'], metaTitle: 'High Flow Piston Solenoid Valve, ODF | Refrigeration', metaDescription: 'High flow NC piston solenoid valve, ODF brazed, 28.2–59.3mm, Kv 10–28, MWP 45 bar, industrial refrigeration. 5 models. MOQ 1 pc.', name: 'High Flow Solenoid Valve — Brazed ODF, Piston, NC (HVDF Series)', shortDesc: 'A high-flow solenoid valve with brazed ODF connection, the HVDF Series covers port sizes from 1-1/8\" to 2-1/8\" with Kv values up to 28 m³/h. Designed for large-capacity refrigeration systems requiring maximum flow performance.', description: '• Servo-operated solenoid valve designed for high-flow applications in large refrigeration systems.\n• Brazed ODF connection ensures secure, leak-free installation on large-diameter pipelines.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "High-capacity piston design for large-diameter applications",
      "Brazed ODF connection for secure, leak-free installation",
      "24W high-power solenoid coil delivers strong valve opening capability",
      "Various AC and DC solenoid coil options available",
      "Maximum flow capacity: Kv 28 m³/h",
      "Maximum connection size: 2-1/8\""
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HVDF25", "1-1/8\"", "10"],
      ["HVDF32", "1-3/8\"", "16"],
      ["HVDF40", "1-5/8\"", "25"],
      ["HVDF54", "2-1/8\"", "28"]
    ] }, specs: [
      { "label": "Series Code", "value": "HVDF" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / AC220V / 50Hz" },
      { "label": "Connection Type", "value": "Brazed (ODF)" },
      { "label": "Valve Type", "value": "Piston" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'v-15', categoryId: 'valves', subCategoryId: 'solenoid-valves', thirdCategoryId: 'high-flow-piston-flanged', images: ['/images/hvpf-high-flow-01.png'], metaTitle: 'High Flow Piston Solenoid Valve, Flanged | Refrigeration', metaDescription: 'High flow NC piston solenoid valve with flanged ODF, 35–60.3mm, Kv 10–30, MWP 45 bar, built-in filter. Highest Kv in lineup. MOQ 1 pc.', name: 'High Flow Solenoid Valve — Flanged, Piston, NC (HVPF Series)', shortDesc: 'A high-flow solenoid valve with flanged connection, the HVPF Series covers port sizes from 1-1/8\" to 2-1/8\" with Kv values up to 28 m³/h. Designed for large-capacity industrial refrigeration systems requiring maximum flow performance with flanged pipeline connection.', description: '• Servo-operated solenoid valve designed for high-flow applications in large industrial refrigeration systems.\n• Flanged connection ensures secure, leak-free installation on large-diameter pipelines.\n• Suitable for installation on liquid lines, suction lines, and hot gas lines.\n• Compatible with coils of various voltages through a universal valve body design.\n• Available as a complete assembly or as split supply (valve body and coil supplied separately).', features: [
      "High-capacity piston design for large-diameter applications",
      "Flanged connection for secure, leak-free installation",
      "24W high-power solenoid coil delivers strong valve opening capability",
      "Various AC and DC solenoid coil options available",
      "Maximum flow capacity: Kv 28 m³/h",
      "Maximum connection size: 2-1/8\""
    ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m\u00b3/h)"], rows: [
      ["HVPF25", "1-1/8\"", "10"],
      ["HVPF32", "1-3/8\"", "16"],
      ["HVPF40", "1-5/8\"", "25"],
      ["HVPF54", "2-1/8\"", "28"]
    ] }, specs: [
      { "label": "Series Code", "value": "HVPF" },
      { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
      { "label": "Rated Voltage", "value": "AC380V / AC220V / 50Hz" },
      { "label": "Connection Type", "value": "Flanged" },
      { "label": "Valve Type", "value": "Piston" },
      { "label": "Opening Type", "value": "Servo-Operated" },
      { "label": "NO/NC", "value": "NC (Normally Closed)" },
      { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
      { "label": "Medium Temperature Range", "value": "−30 °C ~ +105 °C" },
      { "label": "Ambient Temperature", "value": "−40 °C ~ +65 °C" },
      { "label": "Voltage Fluctuation", "value": "+10% / −15%" },
      { "label": "Coil Connection", "value": "Standard 3-wire insert connector" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'bv-1', categoryId: 'valves', subCategoryId: 'ball-valves', thirdCategoryId: 'electric-ball-valve-full-bore', images: ['/images/dqf-electric-01.jpg'], metaTitle: "Electric Ball Valve (Full Bore, ODF) | Refrigeration", metaDescription: "Electric ball valve with full bore ODF connection, 3/8\"–3-1/8\", Kv 5.7–200, MWP 45 bar, AC/DC 24V actuator, IP54. 11 models. MOQ 1 pc.", name: "Electric Ball Valve — Full Bore, Brazed ODF, AC/DC 24V Actuator (DQF Series)", shortDesc: "The only electrically actuated ball valve in this range, the DQF Series combines full bore flow design with automatic 90° rotation control. With 11 models covering port sizes from 3/8\" to 3-1/8\" and Kv values from 5.7 to 200 m³/h, it provides reliable remote shut-off for commercial and industrial refrigeration systems requiring automated flow control.", description: "• Electric ball valve designed for automatic shut-off control in refrigeration, cold storage, and air conditioning systems.\n• Suitable for installation on liquid lines, suction lines, and discharge lines where remote or automated flow control is required.\n• Electric actuator enables automatic full-open and full-close operation; manual override is available during power failure for emergency maintenance.\n• TIG welded copper valve body ensures high structural strength and corrosion resistance compatible with refrigeration environments.\n• Full bore design ensures flow without pressure drop, maintaining system efficiency.\n• Supplied as a complete assembly (valve body + electric actuator).", features: [
        "Automatic full-open and full-close operation via electric actuator",
        "Bidirectional flow capability — can be installed in either direction",
        "Manual override available during power failure for emergency operation",
        "Ultra-low operating noise (55 dB) suitable for noise-sensitive environments",
        "Full bore design — flow without pressure drop",
        "Only 1/4 turn (90°) from full open to full close",
        "TIG welded structure ensures high structural strength",
        "Anti-blowout valve stem design for operational safety",
        "Modified PTFE seal for reliable long-term sealing performance"
      ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m³/h)", "Actuator Model"], rows: [
        ["DQF10", "3/8 (φ10)", "5.7", "HS/HVD24-5Q"],
        ["DQF12", "1/2 (φ12)", "10.6", "HS/HVD24-10Q"],
        ["DQF16", "5/8 (φ16)", "14.1", "HS/HVD24-10Q"],
        ["DQF19", "3/4 (φ19)", "20.4", "HS/HVD24-10Q"],
        ["DQF22", "7/8 (φ22)", "28.2", "HS/HVD24-10Q"],
        ["DQF28", "1-1/8 (φ28)", "52", "HS/HVD24-10Q"],
        ["DQF35", "1-3/8 (φ35)", "80", "HS/HVD24-20Q"],
        ["DQF42", "1-5/8 (φ42)", "121", "HS/HVD24-40Q"],
        ["DQF54", "2-1/8 (φ54)", "200", "HS/HVD24-40Q"],
        ["DQF67", "2-5/8 (φ67)", "200", "HS/HVD24-40Q"],
        ["DQF79", "3-1/8 (φ79)", "200", "HS/HVD24-40Q"]
      ] }, specs: [
        { "label": "Series Code", "value": "DQF" },
        { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
        { "label": "Connection Type", "value": "Brazed (ODF)" },
        { "label": "Bore Type", "value": "Full Bore" },
        { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
        { "label": "Medium Temperature Range", "value": "−40 °C ~ +120 °C" },
        { "label": "Handle Type", "value": "Electric Actuator" },
        { "label": "Valve Body Material", "value": "Copper (TIG Welded)" },
        { "label": "Sealing Material", "value": "Modified PTFE" },
        { "label": "Actuator Voltage", "value": "AC/DC 24V 50/60Hz" },
        { "label": "Actuator Torque", "value": "5 ~ 40 N·m" },
        { "label": "Rotation Angle", "value": "90°" },
        { "label": "Running Time", "value": "20 s" },
        { "label": "Actuator Power (Run/Standby)", "value": "3.0 ~ 15 W / 0.5 ~ 3.0 W" },
        { "label": "Protection Rating", "value": "IP54" },
        { "label": "Noise Level", "value": "55 dB" },
        { "label": "Mounting Direction", "value": "Bidirectional flow, any direction" }
      ], applications: 'Refrigeration, cold storage, air conditioning systems requiring automated flow control' },
      { id: 'bv-2', categoryId: 'valves', subCategoryId: 'ball-valves', thirdCategoryId: 'manual-ball-valve-full-bore', images: ['/images/hbc-no-charge-01.jpg', '/images/hbc-with-charge-02.jpg'], metaTitle: "Manual Ball Valve (Full Bore, ODF) | Refrigeration", metaDescription: "Manual full bore ball valve with brazed ODF, 1/4\"–3-1/8\", Kv 2–700, MWP 45 bar, with/without charging port. 16 models. MOQ 1 pc.", name: "Manual Ball Valve — Full Bore, Brazed ODF (HBC Series)", shortDesc: "Offering the widest port size range in this catalog, the HBC Series features a full bore design with TIG welded copper body and bidirectional flow capability. With 16 models covering 1/4\" to 3-1/8\" and Kv values up to 700 m³/h, it is available with or without a charging port for flexible system integration across commercial and industrial refrigeration applications.", description: "• Manual ball valve designed for shut-off control in refrigeration, cold storage, and air conditioning systems.\n• Suitable for installation on liquid lines, suction lines, and discharge lines.\n• Bidirectional flow design allows installation in any direction without flow direction restriction.\n• TIG welded copper valve body with full bore design ensures flow without pressure drop.\n• Available with or without charging port for system service and refrigerant charging convenience.\n• Can be mounted on control panels for easy installation and fixation.\n• Valve stem top mark indicates full open and full close positions for visual confirmation.", features: [
        "Flow without pressure drop — full bore design matches pipe internal diameter",
        "Only 1/4 turn (90°) from full open to full close",
        "Rotation limiters at both full open and full close positions",
        "Valve stem top mark indicates full open and full close positions",
        "Bidirectional flow capability",
        "TIG welded structure for high structural strength",
        "Anti-blowout valve stem design for operational safety",
        "Modified PTFE seal for reliable long-term sealing performance",
        "Prevents internal liquid accumulation",
        "Can be mounted on control panels"
      ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m³/h)"], rows: [
        ["HBC-6S", "1/4 (φ6)", "2"],
        ["HBC-10S", "3/8 (φ10)", "5.7"],
        ["HBC-12S", "1/2 (φ12)", "5.7"],
        ["HBC-10", "3/8 (φ10)", "5.7"],
        ["HBC-12", "1/2 (φ12)", "10.6"],
        ["HBC-16", "5/8 (φ16)", "14.1"],
        ["HBC-19", "3/4 (φ19)", "20.4"],
        ["HBC-22", "7/8 (φ22)", "28.2"],
        ["HBC-28", "1-1/8 (φ28)", "52"],
        ["HBC-35", "1-3/8 (φ35)", "80"],
        ["HBC-42", "1-5/8 (φ42)", "121"],
        ["HBC-54", "2-1/8 (φ54)", "200"],
        ["HBC-67", "2-5/8 (φ67)", "200"],
        ["HBC-79", "3-1/8 (φ79)", "200"],
        ["HBC-67A", "2-5/8 (φ67)", "310"],
        ["HBC-79A", "3-1/8 (φ79)", "700"]
      ] }, specs: [
        { "label": "Series Code", "value": "HBC" },
        { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa)" },
        { "label": "Connection Type", "value": "Brazed (ODF)" },
        { "label": "Bore Type", "value": "Full Bore" },
        { "label": "Refrigerant Compatibility", "value": "HCFC, HFC" },
        { "label": "Medium Temperature Range", "value": "−40 °C ~ +120 °C" },
        { "label": "Handle Type", "value": "Manual Lever" },
        { "label": "Valve Body Material", "value": "Copper (TIG Welded)" },
        { "label": "Sealing Material", "value": "Modified PTFE" },
        { "label": "Charging Port", "value": "Available with/without" },
        { "label": "Mounting Direction", "value": "Bidirectional flow, any direction" },
        { "label": "Panel Mounting", "value": "Yes" }
      ], applications: 'Commercial and industrial refrigeration, cold storage, air conditioning systems' },
      { id: 'bv-3', categoryId: 'valves', subCategoryId: 'ball-valves', thirdCategoryId: 'manual-ball-valve-reduced-bore', images: ['/images/qft-no-charge-01.jpg', '/images/qft-with-charge-02.jpg'], metaTitle: "Manual Ball Valve (Reduced Bore, ODF) | Refrigeration", metaDescription: "Manual reduced bore ball valve, brazed ODF, 1/4\"–2-1/8\", MWP 45 bar, with/without charging port, forged copper body. 10 models. MOQ 1 pc.", name: "Manual Ball Valve — Reduced Bore, Brazed ODF (QFT Series)", shortDesc: "A precision-forged copper ball valve with reduced bore design, the QFT Series offers 10 models covering port sizes from 1/4\" to 2-1/8\". Available with or without a charging port (designated by the V suffix), it features specially selected seals compatible with common refrigerants and a secondary reliable sealing structure at the valve stem for enhanced leak prevention.", description: "• Manual ball valve with reduced bore design for shut-off control in refrigeration and air conditioning systems.\n• Suitable for installation on liquid lines, suction lines, and discharge lines.\n• Precision forged high-quality copper valve body ensures structural integrity and corrosion resistance.\n• Bidirectional flow design allows installation in any direction.\n• Available with or without charging port — models with the V suffix (e.g., QFT-6V) include an integrated charging port with valve core for system service access.\n• Specially selected seals compatible with common refrigerant operating environments.\n• Can be mounted on control panels for easy installation and fixation.", features: [
        "Bidirectional flow — can be installed in any direction",
        "Precision forged high-quality copper valve body",
        "Minimal pressure drop in medium flow (reduced bore design)",
        "Anti-blowout valve stem design for operational safety",
        "Specially selected seals compatible with common refrigerants",
        "Rotation limiters at both full open and full close positions",
        "Secondary reliable sealing structure at valve stem for enhanced leak prevention",
        "Can be mounted on control panels for easy fixation"
      ], availableModels: { headers: ["Model", "Port Size (Inch)", "Welding Port ID (mm)"], rows: [
        ["QFT-6 / QFT-6V", "1/4 (φ6)", "6.5"],
        ["QFT-10 / QFT-10V", "3/8 (φ10)", "10.1"],
        ["QFT-12 / QFT-12V", "1/2 (φ12)", "12.8"],
        ["QFT-16 / QFT-16V", "5/8 (φ16)", "16.1"],
        ["QFT-19 / QFT-19V", "3/4 (φ19)", "19.2"],
        ["QFT-22 / QFT-22V", "7/8 (φ22)", "22.3"],
        ["QFT-28 / QFT-28V", "1-1/8 (φ28)", "28.7"],
        ["QFT-35 / QFT-35V", "1-3/8 (φ35)", "35.2"],
        ["QFT-42 / QFT-42V", "1-5/8 (φ42)", "41.5"],
        ["QFT-54 / QFT-54V", "2-1/8 (φ54)", "54.2"]
      ] }, specs: [
        { "label": "Series Code", "value": "QFT" },
        { "label": "MWP (Maximum Working Pressure)", "value": "45 bar (4.5 MPa / 650 PSI)" },
        { "label": "Connection Type", "value": "Brazed (ODF)" },
        { "label": "Bore Type", "value": "Reduced Bore" },
        { "label": "Refrigerant Compatibility", "value": "R22, R134a, R404A, R407C, R410A, etc." },
        { "label": "Medium Temperature Range", "value": "−40 °C ~ +120 °C" },
        { "label": "Handle Type", "value": "Manual Lever" },
        { "label": "Valve Body Material", "value": "Copper (Precision Forged)" },
        { "label": "Sealing Material", "value": "Refrigerant-compatible seals" },
        { "label": "Charging Port", "value": "Available with/without (V suffix)" },
        { "label": "Mounting Direction", "value": "Bidirectional flow, any direction" },
        { "label": "Panel Mounting", "value": "Yes" }
      ], applications: 'Refrigeration and air conditioning systems, service and maintenance applications' },
      { id: 'bv-4', categoryId: 'valves', subCategoryId: 'ball-valves', thirdCategoryId: 'co2-ball-valve-120bar', images: ['/images/qf-co2-01.jpg'], metaTitle: "CO₂ Ball Valve (Full Bore, 120 bar) | Refrigeration", metaDescription: "CO₂ refrigerant ball valve, full bore ODF, 1/2\"–2-1/8\", Kv 10–200, MWP 120 bar, −50°C~+150°C, stainless steel valve body. 8 models. MOQ 1 pc.", name: "CO₂ Ball Valve — Full Bore, Brazed ODF, 120 bar (QF-CO2 Series)", shortDesc: "Engineered specifically for transcritical CO₂ refrigeration systems, the QF-CO2 Series features a precision-cast valve body with integrated stainless steel tube and full bore design for flow without pressure drop. With 8 models covering port sizes from 1/2\" to 2-1/8\" and a maximum working pressure of 120 bar, it uses specially selected CO₂-compatible seals for reliable operation at extreme pressures and temperatures.", description: "• CO₂-specific ball valve designed for transcritical CO₂ refrigeration systems operating at high pressures.\n• Suitable for installation on CO₂ liquid lines, suction lines, and discharge lines in commercial and industrial refrigeration.\n• Precision cast valve body with integrated stainless steel tube ensures CO₂ compatibility and structural integrity under high pressure.\n• Full bore design — valve port structure matches pipe internal diameter for flow without pressure drop.\n• Specially selected seals compatible with CO₂ operating environments.\n• Bidirectional flow design allows installation in any direction.\n• TIG welded connection structure for permanent, leak-free installations.", features: [
        "Flow without pressure drop — full bore design",
        "Only 1/4 turn (90°) from full open to full close",
        "Rotation limiters at both full open and full close positions",
        "Valve stem top mark indicates full open and full close positions",
        "Bidirectional flow capability",
        "TIG welded connection structure for high strength",
        "Anti-blowout valve stem design for operational safety",
        "Modified PTFE seal for reliable long-term sealing performance",
        "Prevents internal liquid accumulation",
        "Can be mounted on control panels",
        "Specially selected CO₂-compatible seals for high-pressure CO₂ environments",
        "Secondary reliable sealing structure at valve stem"
      ], availableModels: { headers: ["Model", "Port Size (Inch)", "Kv (m³/h)"], rows: [
        ["QF12-CO2", "1/2 (φ12)", "10"],
        ["QF16-CO2", "5/8 (φ16)", "14"],
        ["QF19-CO2", "3/4 (φ19)", "20"],
        ["QF22-CO2", "7/8 (φ22)", "28"],
        ["QF28-CO2", "1-1/8 (φ28)", "52"],
        ["QF35-CO2", "1-3/8 (φ35)", "80"],
        ["QF42-CO2", "1-5/8 (φ42)", "121"],
        ["QF54-CO2", "2-1/8 (φ54)", "200"]
      ] }, specs: [
        { "label": "Series Code", "value": "QF-CO2" },
        { "label": "MWP (Maximum Working Pressure)", "value": "120 bar (12 MPa)" },
        { "label": "Connection Type", "value": "Brazed (ODF)" },
        { "label": "Bore Type", "value": "Full Bore" },
        { "label": "Refrigerant Compatibility", "value": "CO₂ (R744)" },
        { "label": "Medium Temperature Range", "value": "−50 °C ~ +150 °C" },
        { "label": "Handle Type", "value": "Manual Lever" },
        { "label": "Valve Body Material", "value": "Copper + Stainless Steel (Precision Cast)" },
        { "label": "Sealing Material", "value": "CO₂-compatible seals" },
        { "label": "Mounting Direction", "value": "Bidirectional flow, any direction" },
        { "label": "Panel Mounting", "value": "Yes" }
      ], applications: 'Transcritical CO₂ refrigeration systems, commercial and industrial CO₂ applications' },
      { id: 'bv-5', categoryId: 'valves', subCategoryId: 'ball-valves', thirdCategoryId: 'threaded-ball-valve-npt', images: ['/images/gfm-s-01.jpg', '/images/gfm-s-02.jpg'], metaTitle: "Threaded Ball Valve (NPT Connection) | Refrigeration", metaDescription: "NPT threaded ball valve for refrigeration, 1/4\"–1\", MWP 120 bar, forged copper body, bidirectional flow, tool-free installation. 5 models. MOQ 1 pc.", name: "Threaded Ball Valve — NPT Connection, Forged Copper (GFM-S Series)", shortDesc: "The only NPT threaded ball valve in this range, the GFM-S Series features a precision-forged copper body with NPT threaded connections that enable tool-free installation and removal without welding. With 5 models covering NPT 1/4\" to 1\" and bidirectional flow capability, it is compatible with most common refrigerants and suitable for applications where brazed connections are impractical.", description: "• Threaded ball valve with NPT connection for shut-off control in refrigeration and air conditioning systems.\n• Suitable for installation on liquid lines, suction lines, and discharge lines.\n• NPT threaded connection enables easy installation and removal using only a wrench — no welding required, making it ideal for field service and maintenance.\n• Precision forged high-quality copper valve body ensures structural integrity and corrosion resistance.\n• Bidirectional flow design allows installation in any direction.\n• Compatible with most common refrigerants.", features: [
        "Bidirectional flow — can be installed in any direction",
        "Precision forged high-quality copper valve body",
        "Anti-blowout valve stem design for operational safety",
        "Rotation limiters at both full open and full close positions",
        "Secondary reliable sealing structure at valve stem for enhanced leak prevention",
        "Compatible with most common refrigerants",
        "NPT threaded connection — no welding required, tool-free installation and removal"
      ], availableModels: { headers: ["Model", "Port Size (NPT)", "Overall Size L×H (mm)"], rows: [
        ["GFM-S-NPT 1/4", "NPT 1/4", "64.5 × 43"],
        ["GFM-S-NPT 3/8", "NPT 3/8", "64.5 × 43"],
        ["GFM-S-NPT 1/2", "NPT 1/2", "77.5 × 53"],
        ["GFM-S-NPT 3/4", "NPT 3/4", "86.5 × 57"],
        ["GFM-S-NPT 1", "NPT 1", "96 × 61"]
      ] }, specs: [
        { "label": "Series Code", "value": "GFM-S" },
        { "label": "MWP (Maximum Working Pressure)", "value": "120 bar (12 MPa)" },
        { "label": "Connection Type", "value": "NPT Threaded" },
        { "label": "Bore Type", "value": "N/A" },
        { "label": "Refrigerant Compatibility", "value": "R22, R134a, R404A, R407C, R410A" },
        { "label": "Medium Temperature Range", "value": "−40 °C ~ +120 °C" },
        { "label": "Handle Type", "value": "Manual Lever" },
        { "label": "Valve Body Material", "value": "Copper (Precision Forged)" },
        { "label": "Sealing Material", "value": "Secondary reliable sealing structure at valve stem" },
        { "label": "Mounting Direction", "value": "Bidirectional flow, any direction" }
      ], applications: 'Refrigeration and air conditioning systems where brazed connections are impractical, field service and maintenance' },
      // Sight Glasses - Moisture Indicator & Oil Level
      { id: 'sg-1', categoryId: 'valves', subCategoryId: 'sight-glasses', thirdCategoryId: 'moisture-indicator-brazed-odf', images: ['/images/sight-glass-brazed-odf.jpg'], metaTitle: "Moisture Indicator Sight Glass, Brazed ODF | Refrigeration", metaDescription: "Brazed ODF moisture indicator sight glass for refrigeration liquid lines. Color-changing element detects water content. 7 models, 1/4\"–1-1/8\". 45 bar. MOQ 1 pc.", name: "Moisture Indicator Sight Glass — Brazed ODF Connection (SGN Series)", shortDesc: "Brazed ODF moisture indicator sight glass for permanent installation on refrigeration liquid lines. Color-changing element provides instant visual diagnosis of refrigerant water content. Available in 7 sizes from 1/4\" to 1-1/8\".", description: "• Moisture indicator sight glass designed for installation on refrigeration liquid lines\n• Brazed ODF (solder cup) connection provides a permanent, leak-free joint\n• Visual indicator shows refrigerant flow status, water content, and lubricant oil flow\n• Color-changing moisture indicator: green = dry (safe), yellow = wet (moisture alert)\n• Also detects refrigerant subcooling and insufficient system charging\n• Explosion-proof press-fit structure with a clear, safe observation window\n• Forged copper bar body for strength and corrosion resistance; modified PTFE seal\n• Bidirectional flow — install in either direction; compatible with HCFC and HFC", features: [
        "Moisture indicator for refrigeration liquid lines",
        "Brazed ODF connection for permanent, leak-free joint",
        "Visual indicator shows flow status, water content, and oil flow",
        "Color-changing element: green = dry, yellow = wet",
        "Detects subcooling and insufficient charging",
        "Explosion-proof press-fit structure",
        "Forged copper bar body with modified PTFE seal",
        "Bidirectional flow, compatible with HCFC/HFC"
      ], availableModels: { headers: ["Model", "Port Size (inch)", "Overall Size L×H (mm)"], rows: [
        ["SGN-1/4 ODF", "1/4", "102×21.5"],
        ["SGN-3/8 ODF", "3/8", "119×22.5"],
        ["SGN-1/2 ODF", "1/2", "146×26.5"],
        ["SGN-5/8 ODF", "5/8", "152×29.5"],
        ["SGN-3/4 ODF", "3/4", "167×35"],
        ["SGN-7/8 ODF", "7/8", "173×39"],
        ["SGN-1-1/8 ODF", "1-1/8", "216×44.5"]
      ] }, specs: [
        { label: "Series", value: "SGN" },
        { label: "Moisture Indicator", value: "Yes" },
        { label: "Connection", value: "Brazed (ODF)" },
        { label: "MWP", value: "4.5 MPa (45 bar)" },
        { label: "Burst Pressure", value: "6.8 MPa (68 bar)" },
        { label: "Temperature Range", value: "-40°C ~ +80°C" },
        { label: "Seal", value: "Modified PTFE" },
        { label: "Body", value: "Forged Copper Bar" },
        { label: "Leakage", value: "≤2g/a" },
        { label: "Mounting", value: "Refrigerant liquid line" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" }
      ], applications: 'Refrigeration liquid lines for monitoring moisture content, refrigerant flow, and lubricant oil return' },
      { id: 'sg-2', categoryId: 'valves', subCategoryId: 'sight-glasses', thirdCategoryId: 'moisture-indicator-sae-flare', images: ['/images/sight-glass-sae-flare.jpg'], metaTitle: "Moisture Indicator Sight Glass, SAE Flare | Refrigeration", metaDescription: "SAE flare moisture indicator sight glass for refrigeration. UNF threaded connection. Color-changing moisture element. 5 models, 1/4\"–3/4\". 45 bar. MOQ 1 pc.", name: "Moisture Indicator Sight Glass — SAE Flare Connection (SGN Series)", shortDesc: "SAE flare moisture indicator sight glass with UNF threaded connection for serviceable installation on refrigeration liquid lines. Color-changing element detects moisture in HCFC/HFC systems. Available in 5 sizes from 1/4\" to 3/4\".", description: "• Moisture indicator sight glass for refrigeration liquid lines with SAE flare connection\n• SAE flare (UNF threaded) connection allows disassembly for service and maintenance\n• Visual indicator shows refrigerant flow, water content, and oil return status\n• Color-changing element: green = dry, yellow = wet\n• Detects excessive moisture, subcooling conditions, and undercharging\n• Explosion-proof press-fit window; forged copper bar body; modified PTFE seal\n• Compatible with HCFC and HFC systems\n• Note: Sight glass body ships with dual male flare; flare nuts included", features: [
        "Moisture indicator for refrigeration liquid lines",
        "SAE flare (UNF) connection for serviceable installation",
        "Visual indicator shows flow, water content, and oil return",
        "Color-changing element: green = dry, yellow = wet",
        "Detects moisture, subcooling, and undercharging",
        "Explosion-proof press-fit window",
        "Forged copper bar body with modified PTFE seal",
        "Compatible with HCFC/HFC systems"
      ], availableModels: { headers: ["Model", "Port Size (inch)", "Thread Spec", "Overall Size L×H (mm)"], rows: [
        ["SGN-1/4 SAE", "1/4", "7/16-20UNF", "64×21.5"],
        ["SGN-3/8 SAE", "3/8", "5/8-18UNF", "70×25"],
        ["SGN-1/2 SAE", "1/2", "3/4-16UNF", "75×26.5"],
        ["SGN-5/8 SAE", "5/8", "7/8-14UNF", "80×29.5"],
        ["SGN-3/4 SAE", "3/4", "1-1/16-14UNS", "90×35"]
      ] }, specs: [
        { label: "Series", value: "SGN" },
        { label: "Moisture Indicator", value: "Yes" },
        { label: "Connection", value: "SAE Flare (UNF)" },
        { label: "MWP", value: "4.5 MPa (45 bar)" },
        { label: "Burst Pressure", value: "6.8 MPa (68 bar)" },
        { label: "Temperature Range", value: "-40°C ~ +80°C" },
        { label: "Seal", value: "Modified PTFE" },
        { label: "Body", value: "Forged Copper Bar" },
        { label: "Leakage", value: "≤2g/a" },
        { label: "Mounting", value: "Refrigerant liquid line" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" }
      ], applications: 'Refrigeration liquid lines for monitoring moisture content, refrigerant flow, and lubricant oil return' },
      { id: 'sg-3', categoryId: 'valves', subCategoryId: 'sight-glasses', thirdCategoryId: 'moisture-indicator-sae-flare-mf', images: ['/images/sight-glass-sae-flare-mf.jpg'], metaTitle: "Moisture Indicator Sight Glass, SAE Flare M/F | Refrigeration", metaDescription: "Male/female SAE flare sight glass with moisture indicator. Dual-end flare for direct tube connection. 4 models, 1/4\"–5/8\". UNF threads. 45 bar. MOQ 1 pc.", name: "Moisture Indicator Sight Glass — SAE Flare, Male/Female (SGN-MF Series)", shortDesc: "Male/female dual-end SAE flare sight glass with built-in moisture indicator. One male and one female flare end enable direct tube-to-tube connection without additional fittings. Available in 4 sizes from 1/4\" to 5/8\".", description: "• Male/female dual-end SAE flare sight glass for refrigeration liquid lines\n• One male flare end and one female flare end enable direct tube-to-tube connection without additional fittings\n• Color-changing moisture indicator: green = dry, yellow = wet\n• Visual monitoring of refrigerant flow, water content, and oil circulation\n• Explosion-proof press-fit window; forged copper bar body; modified PTFE seal\n• Detects excessive moisture, refrigerant subcooling, and insufficient charging\n• Compatible with HCFC and HFC systems\n• Structure: One end SAE male, one end SAE female", features: [
        "Male/female dual-end SAE flare for direct tube connection",
        "Moisture indicator with color-changing element",
        "Visual monitoring of flow, water content, and oil circulation",
        "Color-changing element: green = dry, yellow = wet",
        "Detects moisture, subcooling, and undercharging",
        "Explosion-proof press-fit window",
        "Forged copper bar body with modified PTFE seal",
        "Compatible with HCFC/HFC systems"
      ], availableModels: { headers: ["Model", "Port Size (inch)", "Thread Spec", "Overall Size L×H (mm)"], rows: [
        ["SGN-MF-04", "1/4", "7/16-20UNF", "76×21.5"],
        ["SGN-MF-06", "3/8", "5/8-18UNF", "82×25"],
        ["SGN-MF-08", "1/2", "3/4-16UNF", "87×26.5"],
        ["SGN-MF-10", "5/8", "7/8-14UNF", "92×29.5"]
      ] }, specs: [
        { label: "Series", value: "SGN-MF" },
        { label: "Moisture Indicator", value: "Yes" },
        { label: "Connection", value: "SAE Flare Male/Female" },
        { label: "MWP", value: "4.5 MPa (45 bar)" },
        { label: "Burst Pressure", value: "6.8 MPa (68 bar)" },
        { label: "Temperature Range", value: "-40°C ~ +80°C" },
        { label: "Seal", value: "Modified PTFE" },
        { label: "Body", value: "Forged Copper Bar" },
        { label: "Leakage", value: "≤2g/a" },
        { label: "Mounting", value: "Refrigerant liquid line" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" }
      ], applications: 'Refrigeration liquid lines for direct tube-to-tube connection with moisture monitoring' },
      {
        id: 'tx-1', categoryId: 'valves', subCategoryId: 'thermal-expansion-valves', thirdCategoryId: 'trf-heavy-duty-txv', images: ['/images/tx-trf-01.png'],
        metaTitle: 'Heavy-Duty Thermostatic Expansion Valve | TRF Series | HVACR NET',
        metaDescription: 'HVACR NET TRF heavy-duty TXV for R22/R404A/R134a/R410A, 1.5–52 TR, SAE flare, external equalization. 82 models. MOQ 1 pc.',
        name: 'Heavy-Duty Thermostatic Expansion Valve — TRF Series (SAE Flare)',
        shortDesc: 'TRF series heavy-duty thermostatic expansion valves are engineered for high-capacity commercial and industrial refrigeration systems. Available for R22, R404A/R507, R134a and R410A refrigerants with capacity range from 1.5 TR to 52 TR, SAE flare connections with external equalization provide reliable performance in demanding applications.',
        description: "• Designed for high-capacity commercial and industrial refrigeration applications.\n• Covers R22, R404A/R507, R134a and R410A refrigerants with dedicated charge formulations.\n• Capacity range: 1.5 TR (R134a) to 52 TR (R410A).\n• SAE flare connection for easy installation and maintenance.\n• External equalization for systems with significant pressure drop across evaporator.\n• Replaceable power element for field serviceability.\n• Standard 1.5m capillary tube length.\n• Operating temperature: power element ≤100°C (N charge) / ≤150°C (K/MAH charge), valve body ≤110°C.",
        features: [
          'Heavy-duty construction for industrial refrigeration applications',
          'Four refrigerant variants: TRF22W (R22), TRF404W (R404A/R507), TRF134W (R134a), TRF410W (R410A)',
          'External equalization standard for all models',
          'SAE flare inlet/outlet connections (3/8" to 1-1/8")',
          'Static superheat: 4K default (adjustable)',
          'Max working pressure: 4.6 MPa (all variants)',
          'Charge types: N / K / MAH (optional) for temperature range flexibility',
          'Bi-directional flow capability for heat pump applications (TQR variant sold separately)',
          'Compatible with HCFC, HFC and HFO refrigerants',
          'Factory-tested and individually packaged'
        ],
        availableModels: { headers: ['Model', 'Refrigerant', 'Capacity Range', 'Connection', 'Equalization'], rows: [
          ['TRF22W-3-3-5 to TRF22W-42-9-11', 'R22/R407C', '3–42 TR (10–148 kW)', 'SAE Flare', 'External'],
          ['TRF404W-2-3-5 to TRF404W-26-9-11', 'R404A/R507', '2–26 TR (7–92 kW)', 'SAE Flare', 'External'],
          ['TRF134W-1.5-3-5 to TRF134W-25-9-11', 'R134a', '1.5–25 TR (6–87 kW)', 'SAE Flare', 'External'],
          ['TRF410W-3.5-3-5 to TRF410W-52-9-11', 'R410A', '3.5–52 TR (12–182 kW)', 'SAE Flare', 'External']
        ] },
        specs: [
          { label: 'Refrigerant', value: 'R22/R407C, R404A/R507, R134a, R410A' },
          { label: 'Nominal Capacity', value: '1.5–52 TR (5–182 kW)' },
          { label: 'Max Working Pressure', value: '4.6 MPa' },
          { label: 'Connection Type', value: 'SAE Flare' },
          { label: 'Inlet/Outlet Size', value: '3/8"–1-1/8" (varies by model)' },
          { label: 'Equalization', value: 'External' },
          { label: 'Static Superheat', value: '4K (default, adjustable)' },
          { label: 'Charge Type', value: 'N / K / MAH (optional)' },
          { label: 'Capillary Length', value: '1.5m' },
          { label: 'Power Element Temp', value: '≤100°C (N) / ≤150°C (K/MAH)' },
          { label: 'Valve Body Temp', value: '≤110°C' },
          { label: 'Evaporating Temp Range', value: '-40°C to +10°C (N charge)' }
        ],
        applications: 'Commercial and industrial refrigeration, cold storage, large commercial systems'
      },
      {
        id: 'tx-2', categoryId: 'valves', subCategoryId: 'thermal-expansion-valves', thirdCategoryId: 'ter-universal-txv', images: ['/images/tx-ter-01.png'],
        metaTitle: 'Universal Thermostatic Expansion Valve | TER Series | HVACR NET',
        metaDescription: 'HVACR NET TER universal TXV for R22/R404A/R134a/R410A, 1.5–13 TR, ODF solder & SAE flare, internal/external equalization. 37 models. MOQ 1 pc.',
        name: 'Universal Thermostatic Expansion Valve — TER Series (ODF Solder & SAE Flare)',
        shortDesc: 'TER series universal thermostatic expansion valves provide reliable superheat control for commercial refrigeration and air conditioning systems. Available in two configurations — TER (ODF solder, internal equalization) for fixed installations and TERW (SAE flare, external equalization) for serviceable applications. Covers R22, R404A/R507, R134a and R410A refrigerants with capacity range from 1.5 TR to 13 TR.',
        description: "• Universal application for commercial refrigeration and air conditioning.\n• Two connection options: TER (ODF solder, internal equalization) and TERW (SAE flare, external equalization).\n• Covers R22, R404A/R507, R134a and R410A refrigerants.\n• Capacity range: 1.5 TR to 13 TR per refrigerant variant.\n• Compact design suitable for small to medium commercial systems.\n• Internal equalization for single-circuit evaporators (TER).\n• External equalization for multi-circuit or high-pressure-drop evaporators (TERW).\n• Standard 1.5m capillary tube length.\n• Operating temperature: power element ≤100°C (N charge) / ≤150°C (K/MAH charge), valve body ≤110°C.",
        features: [
          'Dual configuration: TER (ODF/internal) and TERW (SAE/external)',
          'Four refrigerant variants: TER22/TER22W (R22), TER404/TER404W (R404A/R507), TER134/TER134W (R134a), TER410/TER410W (R410A)',
          'ODF solder connection for permanent installation (TER)',
          'SAE flare connection for easy maintenance (TERW)',
          'Internal equalization standard on TER models',
          'External equalization standard on TERW models',
          'Static superheat: 4K default (adjustable)',
          'Max working pressure: 4.6 MPa (all variants)',
          'Charge types: N / K / MAH (optional)',
          'Factory-tested and individually packaged'
        ],
        availableModels: { headers: ['Model', 'Refrigerant', 'Capacity Range', 'Connection', 'Equalization'], rows: [
          ['TER22-3 to TER22-11', 'R22/R407C', '3–11 TR (10–38 kW)', 'ODF Solder', 'Internal'],
          ['TER22W-3 to TER22W-11', 'R22/R407C', '3–11 TR (10–38 kW)', 'SAE Flare', 'External'],
          ['TER404-2 to TER404-7.5', 'R404A/R507', '2–7.5 TR (7–26 kW)', 'ODF Solder', 'Internal'],
          ['TER404W-2 to TER404W-7.5', 'R404A/R507', '2–7.5 TR (7–26 kW)', 'SAE Flare', 'External'],
          ['TER134-1.5 to TER134-7', 'R134a', '1.5–7 TR (6–24 kW)', 'ODF Solder', 'Internal'],
          ['TER134W-1.5 to TER134W-7', 'R134a', '1.5–7 TR (6–24 kW)', 'SAE Flare', 'External'],
          ['TER410-3.5 to TER410-13', 'R410A', '3.5–13 TR (12–45 kW)', 'ODF Solder', 'Internal'],
          ['TER410W-3.5 to TER410W-13', 'R410A', '3.5–13 TR (12–45 kW)', 'SAE Flare', 'External']
        ] },
        specs: [
          { label: 'Refrigerant', value: 'R22/R407C, R404A/R507, R134a, R410A' },
          { label: 'Nominal Capacity', value: '1.5–13 TR (5–45 kW)' },
          { label: 'Max Working Pressure', value: '4.6 MPa' },
          { label: 'Connection Type', value: 'ODF Solder (TER) / SAE Flare (TERW)' },
          { label: 'Inlet/Outlet Size', value: '3/8"–7/8" (varies by model)' },
          { label: 'Equalization', value: 'Internal (TER) / External (TERW)' },
          { label: 'Static Superheat', value: '4K (default, adjustable)' },
          { label: 'Charge Type', value: 'N / K / MAH (optional)' },
          { label: 'Capillary Length', value: '1.5m' },
          { label: 'Power Element Temp', value: '≤100°C (N) / ≤150°C (K/MAH)' },
          { label: 'Valve Body Temp', value: '≤110°C' },
          { label: 'Evaporating Temp Range', value: '-40°C to +10°C (N charge)' }
        ],
        applications: 'Commercial refrigeration and air conditioning, small to medium systems'
      },
      {
        id: 'tx-3', categoryId: 'valves', subCategoryId: 'thermal-expansion-valves', thirdCategoryId: 'tf-replaceable-orifice', images: ['/images/tx-tf-01.png', '/images/tx-tfw-02.png'],
        metaTitle: 'Thermostatic Expansion Valve Replaceable Orifice | TF Series | HVACR NET',
        metaDescription: 'HVACR NET TF universal TXV with replaceable orifice for R22/R404A/R134a/R410A, 0.18–5.6 TR, SAE flare/ODF, internal/external equalization. 8 models + 7 orifice sizes. MOQ 1 pc.',
        name: 'Universal Thermostatic Expansion Valve, Replaceable Orifice — TF Series',
        shortDesc: 'TF series thermostatic expansion valves feature replaceable orifice assemblies, allowing capacity adjustment without replacing the entire valve body. Ideal for service technicians and OEMs who need flexibility across multiple refrigerants and capacities. Covers R22, R404A/R507, R134a and R410A with capacity range from 0.18 TR to 5.6 TR using seven interchangeable orifice sizes (0#–6#).',
        description: "• Replaceable orifice design for capacity flexibility and field serviceability.\n• A single valve body serves multiple refrigerants with different orifice sizes.\n• Covers R22, R404A/R507, R134a and R410A refrigerants.\n• Capacity range: 0.18 TR to 5.6 TR (varies by refrigerant and orifice size).\n• Two configurations: TF (SAE flare or ODF, internal equalization) and TFW (SAE flare, external equalization).\n• Seven interchangeable orifice sizes: 0# through 6#.\n• Standard 1.5m capillary tube length.\n• Operating temperature: power element ≤100°C (N charge) / ≤150°C (K/MAH charge), valve body ≤110°C.",
        features: [
          'Replaceable orifice assembly (0#–6#) for capacity adjustment',
          'Four refrigerant variants: TF22/TF22W (R22), TF134/TF134W (R134a), TF404/TF404W (R404A/R507), TF410/TF410W (R410A)',
          'Internal equalization standard on TF models',
          'External equalization standard on TFW models',
          'SAE flare or ODF connection options',
          'Static superheat: 4K default (adjustable)',
          'Max working pressure: 3.4–4.6 MPa (varies by refrigerant)',
          'Charge types: N / NM / NL / B (optional)',
          'Orifice sizes: 0# (0.25–1.48 TR R22) to 6# (2.05–5.60 TR R22)',
          'Factory-tested and individually packaged'
        ],
        availableModels: { headers: ['Model', 'Refrigerant', 'Capacity Range', 'Connection', 'Equalization'], rows: [
          ['TF22 / TF22W', 'R22/R407C', '0.25–5.60 TR (0.90–19.70 kW)', 'SAE Flare / ODF', 'Internal / External'],
          ['TF134 / TF134W', 'R134a', '0.19–2.90 TR (0.68–10.10 kW)', 'SAE Flare / ODF', 'Internal / External'],
          ['TF404 / TF404W', 'R404A/R507', '0.18–4.40 TR (0.64–15.50 kW)', 'SAE Flare / ODF', 'Internal / External'],
          ['TF410 / TF410W', 'R410A', '0.35–5.39 TR (1.26–18.79 kW)', 'SAE Flare / ODF', 'Internal / External']
        ] },
        specs: [
          { label: 'Refrigerant', value: 'R22/R407C, R404A/R507, R134a, R410A' },
          { label: 'Nominal Capacity', value: '0.18–5.60 TR (0.64–19.72 kW)' },
          { label: 'Max Working Pressure', value: '3.4–4.6 MPa (varies by refrigerant)' },
          { label: 'Connection Type', value: 'SAE Flare / ODF' },
          { label: 'Equalization', value: 'Internal (TF) / External (TFW)' },
          { label: 'Static Superheat', value: '4K (default, adjustable)' },
          { label: 'Charge Type', value: 'N / NM / NL / B (optional)' },
          { label: 'Orifice Sizes', value: '0#–6# (7 sizes)' },
          { label: 'Capillary Length', value: '1.5m' },
          { label: 'Power Element Temp', value: '≤100°C (N) / ≤150°C (K/MAH)' },
          { label: 'Valve Body Temp', value: '≤110°C' },
          { label: 'Evaporating Temp Range', value: '-40°C to +10°C (N charge)' }
        ],
        applications: 'Commercial refrigeration and air conditioning, service technicians, OEM applications'
      },
      {
        id: 'tx-4', categoryId: 'valves', subCategoryId: 'thermal-expansion-valves', thirdCategoryId: 'tf-core-replaceable-orifice', images: ['/images/tx-core-01.png'],
        metaTitle: 'Replaceable TXV Orifice | TF Series Valve Core | HVACR NET',
        metaDescription: 'HVACR NET replaceable TXV orifice for TF series expansion valves, 7 sizes (0#–6#), universal refrigerant compatibility. 7 models. MOQ 1 pc.',
        name: 'Replaceable TXV Orifice — TF Series Valve Core (0#–6#)',
        shortDesc: 'Replacement orifice assemblies for TF series thermostatic expansion valves. Seven sizes (0# through 6#) allow precise capacity matching across R22, R404A/R507, R134a and R410A refrigerants. Essential for service technicians and OEMs who need to adjust valve capacity without replacing the entire valve body.',
        description: "• Replacement orifice assembly for TF series TXV valve bodies.\n• Seven sizes: 0# through 6# for precise capacity selection.\n• Universal compatibility with TF22, TF134, TF404 and TF410 valve bodies.\n• Capacity range: 0.25 TR to 5.60 TR (R22 reference).\n• Allows field capacity adjustment without valve body replacement.\n• Reduces inventory costs for service organizations.\n• Factory-calibrated and individually packaged.",
        features: [
          '7 orifice sizes: 0#, 1#, 2#, 3#, 4#, 5#, 6#',
          'Universal refrigerant compatibility (R22, R404A/R507, R134a, R410A)',
          'Capacity varies by refrigerant type and orifice size',
          'Easy field replacement with standard tools',
          'Reduces spare parts inventory requirements',
          'Factory-tested and calibrated',
          'Individually packaged for protection'
        ],
        availableModels: { headers: ['Model', 'Orifice Size', 'R22 Capacity Range'], rows: [
          ['TXV-Core-0#', '0#', '0.25–1.48 TR (0.90–5.20 kW)'],
          ['TXV-Core-1#', '1#', '0.35–2.10 TR (1.24–7.40 kW)'],
          ['TXV-Core-2#', '2#', '0.50–3.03 TR (1.76–10.67 kW)'],
          ['TXV-Core-3#', '3#', '0.71–4.31 TR (2.50–15.18 kW)'],
          ['TXV-Core-4#', '4#', '1.01–5.60 TR (3.55–19.72 kW)'],
          ['TXV-Core-5#', '5#', '1.44–5.60 TR (5.07–19.72 kW)'],
          ['TXV-Core-6#', '6#', '2.05–5.60 TR (7.22–19.72 kW)']
        ] },
        specs: [
          { label: 'Compatibility', value: 'TF series TXV valve bodies' },
          { label: 'Orifice Sizes', value: '0#–6# (7 sizes)' },
          { label: 'Refrigerant Compatibility', value: 'R22, R404A/R507, R134a, R410A' },
          { label: 'Capacity Range (R22)', value: '0.25–5.60 TR (0.90–19.72 kW)' },
          { label: 'Material', value: 'Brass / stainless steel (manufacturer specification)' },
          { label: 'Replacement Interval', value: 'As needed based on system requirements' },
          { label: 'Installation', value: 'Field-replaceable with standard tools' }
        ],
        applications: 'Service technicians, OEMs, refrigeration and air conditioning maintenance'
      },
      { id: 'sv-1', categoryId: 'valves', subCategoryId: 'safety-valves', thirdCategoryId: 'fs-inline-npt', images: ['/images/safety-valve-fs-inline-npt.png'], metaTitle: 'NPT Safety Valve | Inline Spring-Loaded, 3/4"-1" | HVACR NET', metaDescription: 'Inline spring-loaded refrigeration safety valve, NPT inlet & NPT outlet, 3/4"-1", set pressure 2.0-3.4 MPa, brass body. 2 models. MOQ 1 pc.', name: 'NPT/NPT Safety Valve', shortDesc: 'A straight, full in-line spring-loaded safety valve built to protect larger refrigeration and air-conditioning pressure vessels from overpressure. It opens automatically the moment internal thrust exceeds the spring force, then re-seats as pressure falls. Two models cover DN20-DN25 with 3/4" and 1" NPT connections, brass bodies, and five standard set pressures from 2.0 to 3.4 MPa.', description: "• Spring direct-loaded safety valve for civil and industrial refrigeration and air-conditioning regulatory equipment.\n• Used to protect evaporators, condensers, positive-displacement compressors, liquid receivers, liquid energy storage tanks, heat exchangers, oil separators, pipelines and simple unfired pressure vessels.\n• Under set conditions the valve opens when the thrust exceeds the reaction force of the spring acting on the closure, discharging the overpressure fluid.\n• Straight in-line body with threaded NPT inlet and NPT outlet for simple pipe installation.\n• Hongsen standard set pressures apply; set pressure can be customized against customer requirements.\n• Connection size is selected by equipment volume — valves of 3/4\"-1\" NPT are specified for vessels of roughly 500 L and above.", features: [
        "Spring direct-loaded operation — opens automatically at the factory-set pressure.",
        "Spring force returns the closure as pressure falls, restoring the seal after venting.",
        "Factory set and lead-sealed; the setting is protected against accidental change.",
        "Five standard set pressures: 2.0, 2.4, 2.8, 3.1 and 3.4 MPa; customization applicable.",
        "Forged and precision-machined brass valve body with hex flats for wrench installation.",
        "Straight in-line configuration with matched NPT inlet and outlet.",
        "Compatible with CFC, HCFC and HFC refrigerants across −50 °C to +150 °C."
      ], availableModels: { headers: ["Model", "Nominal Diameter DN", "Throat Diameter (Flow Aperture)", "Inlet", "Outlet"], rows: [
        ["DN25 FS-A8N8", "DN25", "Φ18 mm", "1\" NPT", "1\" NPT"],
        ["DN20 FS-A6N6", "DN20", "Φ11 mm", "3/4\" NPT", "3/4\" NPT"]
      ] }, specs: [
        { label: "Series Code", value: "FS" },
        { label: "Valve Type", value: "Spring Direct-Loaded Safety Valve" },
        { label: "Configuration", value: "Inline (Straight)" },
        { label: "Set Pressure", value: "2.0 / 2.4 / 2.8 / 3.1 / 3.4 MPa (standard); customizable" },
        { label: "Refrigerant Compatibility", value: "CFC, HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−50 °C ~ +150 °C" },
        { label: "Connection", value: "Male NPT Inlet, Female NPT Outlet" },
        { label: "Connection Size", value: "3/4\" NPT, 1\" NPT" },
        { label: "Nominal Diameter", value: "DN20, DN25" },
        { label: "Throat (Flow Aperture)", value: "Φ11, Φ18 mm" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Sealing Method", value: "Spring-loaded closure on valve seat" },
        { label: "Setting Protection", value: "Factory lead seal" },
        { label: "Mounting Direction", value: "Inline in protected pressure line" }
      ], faq: [
        { question: "What does an NPT safety valve do in a refrigeration system?", answer: "It protects pressure vessels and components from overpressure. When internal pressure reaches the set value, the spring-loaded closure opens and discharges refrigerant; once pressure falls, spring force re-seats the valve. The NPT/NPT inline design is made for larger vessels (DN20-DN25)." },
        { question: "How do I choose the set pressure?", answer: "Select a set pressure above the normal operating pressure but at or below the design pressure of the protected equipment. Five standard settings from 2.0 to 3.4 MPa are available, and the valve can be factory-customized to your required value." },
        { question: "How are the NPT connections sealed?", answer: "NPT is a tapered pipe thread that seals on the threads themselves. Apply PTFE tape or approved thread sealant to the male NPT threads before tightening to ensure a leak-free joint." },
        { question: "Which connection size fits my vessel volume?", answer: "Per the Hongsen standard, vessels under 50 L use 3/8\"-1/8\" NPT, 50-500 L use 1/2\"-1/4\" NPT, 500-1,000 L use 3/4\"-1/4\" NPT, and vessels of 1,000 L and above use 1\"-11.5 NPT. This series covers the 3/4\" and 1\" end of that range." }
      ] },
      { id: 'sv-2', categoryId: 'valves', subCategoryId: 'safety-valves', thirdCategoryId: 'fs-inline-npt-flare', images: ['/images/safety-valve-fs-inline-npt-flare.png'], metaTitle: 'Refrigeration Safety Valve | NPT-SAE Flare | HVACR NET', metaDescription: 'Inline refrigeration safety valve, NPT inlet & SAE flare outlet, 1/4"-1/2", set pressure 2.0-3.4 MPa, brass, CFC/HCFC/HFC. 4 models. MOQ 1 pc.', name: 'NPT/SAE Safety Valve', shortDesc: 'A compact straight safety valve that combines a threaded NPT inlet with a 45° SAE flare outlet, giving service teams a metal-to-metal flare joint that can be disconnected without cutting or brazing. Four models span DN8-DN15 with inlets from 1/4" to 1/2" NPT. Like the rest of the FS range, each valve is spring direct-loaded, factory set and lead-sealed, with five standard set pressures from 2.0 to 3.4 MPa.', description: "• Spring direct-loaded safety valve for refrigeration and air-conditioning equipment such as evaporators, condensers, liquid receivers, heat exchangers and oil separators.\n• Opens automatically when pressure thrust exceeds the reaction force of the spring on the closure, venting overpressure fluid.\n• Straight inline body with male NPT inlet for threaded mounting and SAE 45° flare outlet for the discharge connection.\n• SAE flare connection seals on the mating 45° cone rather than on the threads, allowing repeated disassembly for service.\n• Hongsen standard set pressures of 2.0-3.4 MPa apply; set pressure is customizable on request.\n• Suited to smaller vessels and lines — 1/4\"-1/2\" connections match equipment volumes from below 50 L up to around 500 L.", features: [
        "Spring direct-loaded — automatic opening at the set pressure and re-seating as pressure falls.",
        "Combination NPT inlet and SAE 45° flare outlet.",
        "Flare outlet seals on a 45° metal cone; no thread sealant needed on the flare joint.",
        "Factory set and lead-sealed to protect the calibration.",
        "Five standard set pressures: 2.0, 2.4, 2.8, 3.1, 3.4 MPa; customization applicable.",
        "Precision-machined brass body with hex flats for secure wrench tightening.",
        "Compact inline size for small vessels and crowded equipment panels.",
        "Works with CFC, HCFC and HFC refrigerants from −50 °C to +150 °C."
      ], availableModels: { headers: ["Model", "Nominal Diameter DN", "Throat Diameter (Flow Aperture)", "Inlet", "Outlet"], rows: [
        ["DN15 FS-A4B5", "DN15", "Φ7.5 mm", "1/2\" NPT", "5/8\" SAE"],
        ["DN15 FS-A4B4", "DN15", "Φ7.5 mm", "1/2\" NPT", "1/2\" SAE"],
        ["DN10 FS-A3B3", "DN10", "Φ7 mm", "3/8\" NPT", "3/8\" SAE"],
        ["DN8 FS-A2B3", "DN8", "Φ6 mm", "1/4\" NPT", "3/8\" SAE"]
      ] }, specs: [
        { label: "Series Code", value: "FS" },
        { label: "Valve Type", value: "Spring Direct-Loaded Safety Valve" },
        { label: "Configuration", value: "Inline (Straight)" },
        { label: "Set Pressure", value: "2.0 / 2.4 / 2.8 / 3.1 / 3.4 MPa (standard); customizable" },
        { label: "Refrigerant Compatibility", value: "CFC, HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−50 °C ~ +150 °C" },
        { label: "Connection", value: "Male NPT Inlet, SAE 45° Flare Outlet" },
        { label: "Connection Size", value: "1/4\" ~ 1/2\" NPT inlet; 3/8\" ~ 5/8\" SAE outlet" },
        { label: "Nominal Diameter", value: "DN8, DN10, DN15" },
        { label: "Throat (Flow Aperture)", value: "Φ6, Φ7, Φ7.5 mm" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Sealing Method", value: "Spring-loaded seat; 45° flare cone at outlet" },
        { label: "Setting Protection", value: "Factory lead seal" },
        { label: "Mounting Direction", value: "Inline in protected pressure line" }
      ], faq: [
        { question: "Why choose an SAE flare outlet instead of NPT?", answer: "An SAE 45° flare seals on a metal cone and can be disconnected and reconnected repeatedly with a wrench, making field service easier. NPT seals on tapered threads and is better suited to a permanent joint. This valve gives you both — an NPT inlet and a flare outlet." },
        { question: "How do I read the model code FS-A4B5?", answer: "\"A4\" indicates a 1/2\" NPT inlet and \"B5\" indicates a 5/8\" SAE flare outlet. A = NPT inlet, B = SAE flare outlet, with the number encoding the size." },
        { question: "Can the set pressure be customized?", answer: "Yes. Five standard settings — 2.0, 2.4, 2.8, 3.1 and 3.4 MPa — are available, and the valve can be factory-set to a customer-specified pressure. Every valve is lead-sealed after setting." },
        { question: "Which refrigerants is this safety valve compatible with?", answer: "The FS series is rated for CFC, HCFC and HFC refrigerants and operates at medium temperatures from −50 °C to +150 °C, covering standard air-conditioning and commercial refrigeration duties." }
      ] },
      { id: 'sv-3', categoryId: 'valves', subCategoryId: 'safety-valves', thirdCategoryId: 'fl-angle-npt-flare', images: ['/images/safety-valve-fl-angle-npt-flare.png'], metaTitle: 'Angle Safety Valve | NPT Inlet, SAE Flare Outlet | HVACR NET', metaDescription: 'Angle refrigeration safety valve, NPT inlet & SAE flare outlet, 1/4"-1/2", set pressure 2.0-3.4 MPa, brass body. 5 models. MOQ 1 pc.', name: 'Angle SAE Safety Valve', shortDesc: 'A 90° angle-body safety valve that routes discharged refrigerant out to the side, saving vertical space and simplifying piping on compact chillers and packaged units. Five models cover DN8-DN15 with NPT inlets from 1/4" to 1/2" and SAE flare outlets from 3/8" to 5/8". Each valve is spring direct-loaded, factory set and lead-sealed, with five standard set pressures between 2.0 and 3.4 MPa and custom settings available.', description: "• Spring direct-loaded angle safety valve for civil and industrial refrigeration and air-conditioning regulatory equipment.\n• Protects evaporators, condensers, compressors, liquid receivers, heat exchangers, oil separators, pipelines and pressure vessels from overpressure.\n• The valve opens when pressure thrust exceeds the spring reaction force on the closure; spring force re-seats it after venting.\n• Angle (90°) body with a male NPT inlet at the bottom and an SAE 45° flare outlet at the side.\n• SAE flare joint seals on a 45° metal cone and can be removed and refitted during servicing.\n• Hongsen standard set pressures apply; customer-specific set pressure can be produced on request.", features: [
        "Spring direct-loaded operation with automatic opening and re-seating.",
        "90° angle body places the outlet to the side — compact installation where inline valves will not fit.",
        "Male NPT inlet combined with SAE 45° flare outlet.",
        "Factory set and lead-sealed to lock the calibration.",
        "Five standard set pressures: 2.0, 2.4, 2.8, 3.1, 3.4 MPa; customization applicable.",
        "Forged and machined brass body with hex flats and a protected spring bonnet.",
        "Flare cone sealing — no sealant required on the outlet joint.",
        "Compatible with CFC, HCFC and HFC refrigerants, −50 °C to +150 °C."
      ], availableModels: { headers: ["Model", "Nominal Diameter DN", "Throat Diameter (Flow Aperture)", "Inlet", "Outlet"], rows: [
        ["DN15 FL-A4B5", "DN15", "Φ7.5 mm", "1/2\" NPT", "5/8\" SAE"],
        ["DN15 FL-A4B4", "DN15", "Φ7.5 mm", "1/2\" NPT", "1/2\" SAE"],
        ["DN10 FL-A3B4", "DN10", "Φ7 mm", "3/8\" NPT", "1/2\" SAE"],
        ["DN10 FL-A3B3", "DN10", "Φ7 mm", "3/8\" NPT", "3/8\" SAE"],
        ["DN8 FL-A2B3", "DN8", "Φ6 mm", "1/4\" NPT", "3/8\" SAE"]
      ] }, specs: [
        { label: "Series Code", value: "FL" },
        { label: "Valve Type", value: "Spring Direct-Loaded Safety Valve" },
        { label: "Configuration", value: "Angle (90°)" },
        { label: "Set Pressure", value: "2.0 / 2.4 / 2.8 / 3.1 / 3.4 MPa (standard); customizable" },
        { label: "Refrigerant Compatibility", value: "CFC, HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−50 °C ~ +150 °C" },
        { label: "Connection", value: "Male NPT Inlet, SAE 45° Flare Side Outlet" },
        { label: "Connection Size", value: "1/4\" ~ 1/2\" NPT inlet; 3/8\" ~ 5/8\" SAE outlet" },
        { label: "Nominal Diameter", value: "DN8, DN10, DN15" },
        { label: "Throat (Flow Aperture)", value: "Φ6, Φ7, Φ7.5 mm" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Sealing Method", value: "Spring-loaded seat; 45° flare cone at outlet" },
        { label: "Setting Protection", value: "Factory lead seal" },
        { label: "Mounting Direction", value: "NPT inlet vertical; side discharge outlet" }
      ], faq: [
        { question: "When should I use an angle safety valve instead of an inline one?", answer: "Use the angle (FL) design where vertical space is limited or the discharge pipe runs to the side. The 90° body turns the outlet sideways, making piping simpler on packaged units and compact chillers; the valve action and set-pressure options are the same as the inline FS." },
        { question: "How does the SAE flare outlet seal?", answer: "The flare nut squeezes a 45° male cone against a matching seat, creating a metal-to-metal seal. The threads only provide clamping force — they do not carry the seal — so no PTFE tape is used on a flare joint." },
        { question: "What set pressures are available?", answer: "Five standard settings — 2.0, 2.4, 2.8, 3.1 and 3.4 MPa — are listed in the catalog, and custom set pressure can be produced against your equipment requirements. The valve is lead-sealed after setting." },
        { question: "Where is this valve installed?", answer: "On the pressure side of protected refrigeration equipment — receivers, condensers, compressors and other vessels — with the NPT inlet connected to the vessel and the SAE side outlet running to the discharge line." }
      ] },
      { id: 'sv-4', categoryId: 'valves', subCategoryId: 'safety-valves', thirdCategoryId: 'fl-angle-npt-g', images: ['/images/safety-valve-fl-angle-npt-g.png'], metaTitle: 'Angle Safety Valve | NPT Inlet, G-Thread Outlet | HVACR NET', metaDescription: 'Angle refrigeration safety valve, NPT inlet & parallel G-thread outlet, 3/8"-1/2", set pressure 2.0-3.4 MPa, brass. 2 models. MOQ 1 pc.', name: 'Angle G-Thread Safety Valve', shortDesc: 'An angle-body safety valve made for systems that use parallel G (BSPP) pipe threads on the discharge side. It keeps the familiar spring direct-loaded action and lead-sealed factory setting, while a male NPT inlet at the bottom feeds a G-thread side outlet. Two models cover DN10-DN15 with 3/8" and 1/2" NPT inlets and G1/2 outlets, for export equipment built around European-style parallel pipe threads.', description: "• Spring direct-loaded angle safety valve for refrigeration and air-conditioning pressure equipment.\n• Protects receivers, condensers, compressors, heat exchangers, oil separators and connected pressure vessels from overpressure.\n• Opens automatically when the pressure thrust exceeds the spring reaction force and re-seats as pressure returns to normal.\n• Angle body with male NPT bottom inlet and parallel G-thread side outlet.\n• G-thread (BSPP, G1/2) is a straight parallel pipe thread typically sealed with a bonded washer or external gasket rather than on the threads.\n• Hongsen standard set pressures of 2.0-3.4 MPa apply; set pressure is customizable on request.", features: [
        "Spring direct-loaded action — automatic opening and re-seating.",
        "90° angle body with side-facing discharge outlet.",
        "Male NPT inlet combined with parallel G-thread (BSPP) outlet.",
        "Five standard set pressures: 2.0, 2.4, 2.8, 3.1, 3.4 MPa; customization applicable.",
        "Factory set and lead-sealed to preserve calibration.",
        "Forged, precision-machined brass body with protected spring bonnet.",
        "Designed for equipment built around G1/2 parallel pipe connections.",
        "Compatible with CFC, HCFC and HFC refrigerants, −50 °C to +150 °C."
      ], availableModels: { headers: ["Model", "Nominal Diameter DN", "Throat Diameter (Flow Aperture)", "Inlet", "Outlet"], rows: [
        ["DN15 FL-A4G4", "DN15", "Φ7.5 mm", "1/2\" NPT", "G1/2"],
        ["DN10 FL-A3G4", "DN10", "Φ7.5 mm", "3/8\" NPT", "G1/2"]
      ] }, specs: [
        { label: "Series Code", value: "FL" },
        { label: "Valve Type", value: "Spring Direct-Loaded Safety Valve" },
        { label: "Configuration", value: "Angle (90°)" },
        { label: "Set Pressure", value: "2.0 / 2.4 / 2.8 / 3.1 / 3.4 MPa (standard); customizable" },
        { label: "Refrigerant Compatibility", value: "CFC, HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−50 °C ~ +150 °C" },
        { label: "Connection", value: "Male NPT Inlet, G-Thread (BSPP) Side Outlet" },
        { label: "Connection Size", value: "3/8\", 1/2\" NPT inlet; G1/2 outlet" },
        { label: "Nominal Diameter", value: "DN10, DN15" },
        { label: "Throat (Flow Aperture)", value: "Φ7.5 mm" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Sealing Method", value: "Spring-loaded seat; G-thread sealed by gasket/bonded washer" },
        { label: "Setting Protection", value: "Factory lead seal" },
        { label: "Mounting Direction", value: "NPT inlet vertical; side G-thread outlet" }
      ], faq: [
        { question: "What is a G-thread outlet?", answer: "G denotes a parallel (straight) BSPP pipe thread common on European and export equipment, such as G1/2. Unlike tapered NPT, a parallel thread does not seal on the threads — it normally seals against a gasket or bonded washer at the fitting face." },
        { question: "What is the difference between G-thread and NPT?", answer: "NPT is a tapered thread that seals as the threads wedge together; G (BSPP) is parallel and seals on a gasket face. The two threads also differ in pitch and flank angle, so they are not interchangeable — this valve bridges them with an NPT inlet and a G1/2 outlet." },
        { question: "Can the set pressure be ordered to a custom value?", answer: "Yes. The catalog lists 2.0, 2.4, 2.8, 3.1 and 3.4 MPa standard settings, and the factory can set a customer-specified pressure. Each valve is lead-sealed after setting to prevent accidental adjustment." },
        { question: "What does the model code FL-A3G4 mean?", answer: "\"FL\" is the angle body, \"A3\" is a 3/8\" NPT inlet, and \"G4\" is a G1/2 parallel-thread outlet. A = NPT inlet and G = G-thread outlet in the Hongsen coding." }
      ] },
      { id: 'sv-5', categoryId: 'valves', subCategoryId: 'safety-valves', thirdCategoryId: 'hs-2f-dual-outlet', images: ['/images/safety-valve-hs-2f-dual-outlet.png'], metaTitle: 'Dual Outlet Relief Valve | NPT, 1/4"-1-1/4" | HVACR NET', metaDescription: 'Two-outlet refrigeration pressure relief valve, one NPT inlet & twin discharge ports, 1/4"-1-1/4", 42 bar MWP, −40 to 150°C. 6 models. MOQ 1 pc.', name: 'Dual Outlet Relief Valve', shortDesc: 'A manifold-style pressure relief valve with a single NPT inlet and two parallel discharge ports, allowing vented refrigerant to leave through twin outlets on larger receivers and pressure vessels. Six models cover NPT 1/4" through 1-1/4", DN8-DN32, with a maximum working pressure of 4.2 MPa and a maximum compression pressure of 6.3 MPa. The brass valve is rated for the main HCFC, HFC and HFO refrigerants from −40 °C to +150 °C.', description: "• Two-outlet pressure relief valve designed for overpressure protection of refrigeration and air-conditioning equipment.\n• One NPT inlet at the bottom feeds two parallel NPT discharge ports at the top, giving a twin-outlet venting arrangement.\n• Rated maximum working pressure of 4.2 MPa (42 bar); maximum compression pressure 6.3 MPa.\n• Applicable medium temperature range −40 °C to +150 °C.\n• Applicable refrigerants: R22, R134a, R410A, R507A, R448A, R449A and R404A.\n• Six models with NPT connections from 1/4\" to 1-1/4\", covering DN8 through DN32.", features: [
        "One NPT inlet and two parallel discharge ports on a single valve body.",
        "Six connection sizes: NPT 1/4\", 3/8\", 1/2\", 3/4\", 1\" and 1-1/4\".",
        "Maximum working pressure 4.2 MPa (42 bar).",
        "Maximum compression pressure 6.3 MPa.",
        "Wide refrigerant coverage including R22, R134a, R410A, R507A, R448A, R449A and R404A.",
        "Operating range −40 °C to +150 °C.",
        "Brass valve body with machined hex sections and twin-port manifold.",
        "Each size has documented inlet (Ø0) and outlet (Ø1) bore dimensions for installation checks."
      ], availableModels: { headers: ["Model", "NPT Connection", "Nominal Diameter DN", "Inlet Bore Ø0", "Outlet Bore Ø1", "Valve Body (hex)"], rows: [
        ["HS-2F-NPT1/4", "NPT 1/4\"", "DN8", "Ø8.5 mm", "Ø8.5 mm", "□22"],
        ["HS-2F-NPT3/8", "NPT 3/8\"", "DN10", "Ø11 mm", "Ø11.5 mm", "□22"],
        ["HS-2F-NPT1/2", "NPT 1/2\"", "DN15", "Ø13 mm", "Ø13 mm", "□22"],
        ["HS-2F-NPT3/4", "NPT 3/4\"", "DN20", "Ø19 mm", "Ø19 mm", "□30"],
        ["HS-2F-NPT1", "NPT 1\"", "DN25", "Ø24 mm", "Ø25 mm", "□36"],
        ["HS-2F-NPT1-1/4", "NPT 1-1/4\"", "DN32", "Ø27 mm", "Ø27 mm", "□36"]
      ] }, specs: [
        { label: "Series Code", value: "HS-2F" },
        { label: "Valve Type", value: "Two-Outlet Pressure Relief Valve" },
        { label: "Configuration", value: "One Inlet, Twin Parallel Discharge Ports" },
        { label: "Maximum Working Pressure (MWP)", value: "4.2 MPa (42 bar)" },
        { label: "Maximum Compression Pressure", value: "6.3 MPa (63 bar)" },
        { label: "Refrigerant Compatibility", value: "R22, R134a, R410A, R507A, R448A, R449A, R404A" },
        { label: "Applicable Medium Temperature", value: "−40 °C ~ +150 °C" },
        { label: "Connection", value: "NPT — one inlet, two outlets" },
        { label: "Connection Size", value: "NPT 1/4\" ~ 1-1/4\"" },
        { label: "Nominal Diameter", value: "DN8 ~ DN32" },
        { label: "Inlet Bore Ø0", value: "Ø8.5 ~ Ø27 mm (by model)" },
        { label: "Outlet Bore Ø1", value: "Ø8.5 ~ Ø27 mm (by model)" },
        { label: "Valve Body Material", value: "Brass" }
      ], faq: [
        { question: "What is the difference between a pressure relief valve and a safety valve in HVAC?", answer: "Both protect equipment from overpressure. A spring-loaded safety valve typically opens rapidly to full lift for gas or refrigerant discharge, while a relief valve tends to open in proportion to the pressure rise. In practice the terms overlap; the HS-2F is cataloged as a two-outlet pressure relief valve within the safety valve family." },
        { question: "Why does this valve have two outlets?", answer: "The manifold body splits the discharge flow across two parallel ports, which suits larger vessels and receiver installations that vent through twin lines. Only one inlet connection to the vessel is needed, keeping mounting simple." },
        { question: "What pressure ratings apply to the HS-2F?", answer: "Maximum working pressure is 4.2 MPa (42 bar) and maximum compression pressure is 6.3 MPa (63 bar). Select the valve so the equipment's normal operating pressure stays below its relief setting and within these ratings." },
        { question: "Which refrigerants and temperatures is it rated for?", answer: "It covers R22, R134a, R410A, R507A, R448A, R449A and R404A at medium temperatures from −40 °C to +150 °C, spanning legacy HCFC systems and common HFC/HFO refrigerants." }
      ] },
      { id: 'cv-1', categoryId: 'valves', subCategoryId: 'check-valves', thirdCategoryId: 'cv-sae-flare', images: ['/images/check-valve-cv-sae-01.png'], metaTitle: 'SAE Flare Check Valve | Inline, 1/4"-3/4" | HVACR NET', metaDescription: 'Inline spring check valve with SAE flare connections, 1/4"-3/4", 46 bar, for refrigeration & HVAC. 5 models. MOQ 1 pc.', name: 'SAE Flare Check Valve', shortDesc: 'The SAE flare version of the spring-loaded inline check valve, the CV Series offers five models covering 1/4" to 3/4" SAE connections with Kv values from 0.56 to 5.5 m³/h. A built-in damper piston and a flow-direction arrow allow it to protect liquid, suction, and hot-gas lines from refrigerant reverse flow while remaining easy to disconnect for service.', description: "• Spring-loaded inline check valve designed for liquid, suction-gas, and hot-gas piping in freezing, cold storage, and air conditioning units.\n• Ensures a single correct flow direction and prevents refrigerant back flow, including migration from a high-temperature evaporator to a low-temperature one.\n• SAE flare connections allow the valve to be installed and removed without brazing, simplifying field service and maintenance.\n• Built-in damper piston lets the valve be installed on lines subject to pressure pulsation, such as compressor discharge lines.\n• The valve seat and seals provide reliable, tight shut-off in the reverse direction.\n• Both flare and brazed versions are available within the CV range; this product covers the flare models.", features: [
        "Spring-loaded inline design guarantees one-way flow and prevents reversal.",
        "SAE flare connections — no brazing required, easy to disconnect for service.",
        "Built-in damper piston handles pressure pulsation on compressor lines.",
        "Precision brass body with corrosion resistance for refrigeration environments.",
        "Flow-direction arrow stamped on the body for correct installation.",
        "Tight valve seat and seal for dependable reverse shut-off.",
        "Five models covering 1/4\" to 3/4\" SAE.",
        "Prevents cross-evaporator refrigerant migration."
      ], availableModels: { headers: ["Model", "Connection Size", "Kv (m³/h)"], rows: [
        ["CV-6", "1/4\" SAE", "0.56"],
        ["CV-10", "3/8\" SAE", "1.43"],
        ["CV-12", "1/2\" SAE", "2.05"],
        ["CV-16", "5/8\" SAE", "3.60"],
        ["CV-19", "3/4\" SAE", "5.5"]
      ] }, specs: [
        { label: "Series Code", value: "CV" },
        { label: "MWP (Maximum Working Pressure)", value: "46 bar (4.6 MPa)" },
        { label: "Connection Type", value: "SAE Flare" },
        { label: "Connection Size", value: "1/4\" ~ 3/4\" SAE" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−50 °C ~ +140 °C" },
        { label: "Cracking Pressure", value: "Not listed (spring-loaded)" },
        { label: "Kv Value", value: "0.56 ~ 5.5 m³/h" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Configuration", value: "Inline (straight-through)" },
        { label: "Flow Direction Marking", value: "Arrow on body" },
        { label: "Built-in Damper Piston", value: "Yes" }
      ], faq: [
        { question: "What does a refrigeration check valve do?", answer: "It allows refrigerant to flow in only one direction and closes automatically on reverse flow, preventing back flow and migration between evaporators or into the compressor." },
        { question: "How do I know which way to install the flare check valve?", answer: "Install it in the direction of the arrow stamped on the brass body. The arrow points along the permitted flow direction, so the valve opens with forward flow and seals against reverse flow." },
        { question: "SAE flare vs brazed ODF check valve — which should I choose?", answer: "Choose the SAE flare model where you want easy, no-brazing removal for service. Choose the brazed ODF model for a permanent, leak-free joint in new installations or high-vibration lines." }
      ] },
      { id: 'cv-2', categoryId: 'valves', subCategoryId: 'check-valves', thirdCategoryId: 'cv-brazed-odf', images: ['/images/check-valve-cv-brazed-01.png'], metaTitle: 'Brazed ODF Check Valve | Inline, 1/4"-7/8" | HVACR NET', metaDescription: 'Inline spring check valve with brazed ODF connections, 1/4"-7/8", 46 bar, leak-free joint. 6 models for refrigeration. MOQ 1 pc.', name: 'Brazed ODF Check Valve', shortDesc: 'The brazed ODF version of the spring-loaded inline check valve, the CV Series offers six models that extend beyond the flare range, covering 1/4" to 7/8" ODF with Kv values from 0.56 to 8.5 m³/h. The brazed joint gives a permanent, leak-free seal, while the built-in damper piston makes the valve suitable for compressor discharge lines and other pulsating circuits.', description: "• Spring-loaded inline check valve for liquid, suction-gas, and hot-gas piping in freezing, cold storage, and air conditioning systems.\n• Maintains one direction of flow and prevents refrigerant reverse flow between evaporators and compressors.\n• Brazed ODF connections provide a permanent, leak-free joint suited to new installations and high-vibration environments.\n• Built-in damper piston allows mounting on piping with pressure pulsation, including compressor discharge lines.\n• Available in larger ODF sizes than the flare version, up to 7/8\".\n• The valve seat and seals deliver reliable reverse shut-off.", features: [
        "Spring-loaded inline construction ensures one-way flow.",
        "Brazed ODF joint for a permanent, leak-free seal.",
        "Wider size range than the flare models — up to 7/8\" ODF.",
        "Built-in damper piston withstands pressure pulsation.",
        "Precision brass body resistant to refrigeration environments.",
        "Flow-direction arrow stamped on the body.",
        "Tight seat and seal for dependable reverse closure.",
        "Prevents high-to-low temperature evaporator migration."
      ], availableModels: { headers: ["Model", "Connection Size", "Kv (m³/h)"], rows: [
        ["CV-6T", "1/4\" ODF", "0.56"],
        ["CV-10GT", "φ10 ODF", "1.43"],
        ["CV-12T", "1/2\" ODF", "2.05"],
        ["CV-16T", "5/8\" ODF", "3.60"],
        ["CV-19T", "3/4\" ODF", "5.50"],
        ["CV-22T", "7/8\" ODF", "8.5"]
      ] }, specs: [
        { label: "Series Code", value: "CV (T / GT)" },
        { label: "MWP (Maximum Working Pressure)", value: "46 bar (4.6 MPa)" },
        { label: "Connection Type", value: "Brazed (ODF)" },
        { label: "Connection Size", value: "1/4\" ~ 7/8\" ODF" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−50 °C ~ +140 °C" },
        { label: "Cracking Pressure", value: "Not listed (spring-loaded)" },
        { label: "Kv Value", value: "0.56 ~ 8.5 m³/h" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Configuration", value: "Inline (straight-through)" },
        { label: "Flow Direction Marking", value: "Arrow on body" },
        { label: "Built-in Damper Piston", value: "Yes" }
      ], faq: [
        { question: "How do I install a brazed ODF check valve?", answer: "Braze the valve into the line with the body arrow pointing in the direction of flow. Use proper heat-sinking and purge the system with inert gas to protect internal seals during brazing." },
        { question: "What does the \"GT\" in CV-10GT mean?", answer: "The CV-10GT is a straight-through brazed model supplied with a φ10 mm ODF tube — a separate 10 mm connection rather than the standard 3/8\" ODF (9.5 mm)." },
        { question: "When should I use a brazed check valve instead of a flare one?", answer: "Use brazed ODF for permanent installations and high-vibration lines where the highest leak integrity is required. Use flare where future disassembly for service is more important." }
      ] },
      { id: 'cv-3', categoryId: 'valves', subCategoryId: 'check-valves', thirdCategoryId: 'cvr-cvrh-right-angle', images: ['/images/check-valve-cvr-01.png'], metaTitle: 'Right-Angle Check Valve | ODF, 7/8"-1-5/8" | HVACR NET', metaDescription: '90° right-angle check valve, brazed ODF, 7/8"-1-5/8", 46 bar, space-saving corner fit. 4 models. MOQ 1 pc.', name: 'Right-Angle Check Valve', shortDesc: 'A 90° check valve for corner installations where an inline valve will not fit, the CVR / CVRH Series offers four models from 7/8" to 1-5/8" ODF with Kv values from 8.5 to 30 m³/h. The CVRH models use a reinforced spring with a 0.3 bar cracking pressure, designed for refrigeration units running compressors in parallel, while the brazed joint keeps the installation leak-free.', description: "• Manually acting, spring-loaded right-angle check valve for 90° flow on liquid and hot-gas piping in refrigeration and air conditioning systems.\n• Turns the flow through 90°, enabling compact installation at pipe corners and saving space versus an inline valve.\n• CVRH models feature a reinforced spring (ΔP = 0.3 bar) for refrigeration units with parallel compressors.\n• Built-in damper piston allows the valve to be used where pressure pulsation occurs.\n• The valve seat and seals provide reliable reverse shut-off.\n• Brazed ODF connections deliver a permanent, leak-free joint.", features: [
        "90° right-angle flow for easy, space-saving corner installation.",
        "Brazed ODF joint for permanent, leak-free sealing.",
        "CVRH reinforced spring rated at 0.3 bar cracking pressure.",
        "Suited to parallel-compressor refrigeration systems.",
        "Built-in damper piston handles pressure pulsation.",
        "Precision brass body for refrigeration environments.",
        "Tight valve seat and reliable seals.",
        "Four models from 7/8\" to 1-5/8\" ODF."
      ], availableModels: { headers: ["Model", "Connection Size", "Cracking Pressure", "Kv (m³/h)"], rows: [
        ["CVR-22", "7/8\" ODF", "Not listed", "8.50"],
        ["CVRH-28", "1-1/8\" ODF", "0.3 bar", "19"],
        ["CVRH-35", "1-3/8\" ODF", "0.3 bar", "29.0"],
        ["CVRH-42", "1-5/8\" ODF", "0.3 bar", "30.0"]
      ] }, specs: [
        { label: "Series Code", value: "CVR / CVRH" },
        { label: "MWP (Maximum Working Pressure)", value: "46 bar (4.6 MPa)" },
        { label: "Connection Type", value: "Brazed (ODF)" },
        { label: "Connection Size", value: "7/8\" ~ 1-5/8\" ODF" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−50 °C ~ +140 °C" },
        { label: "Cracking Pressure — CVR-22", value: "Not listed" },
        { label: "Cracking Pressure — CVRH", value: "0.3 bar (reinforced spring)" },
        { label: "Kv Value", value: "8.5 ~ 30 m³/h" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Configuration", value: "Right angle (90°)" },
        { label: "Built-in Damper Piston", value: "Yes" }
      ], faq: [
        { question: "When should I use a right-angle check valve instead of an inline one?", answer: "Use a right-angle (CVR / CVRH) valve when the pipe changes direction by 90° or space is too tight for an inline valve. It turns the flow at the corner while still preventing reverse flow." },
        { question: "What is the reinforced spring on the CVRH for?", answer: "The CVRH reinforced spring gives a 0.3 bar cracking pressure and is intended for refrigeration units with parallel compressors, helping to maintain correct flow direction under those operating conditions." },
        { question: "Does the 0.3 bar cracking pressure affect the system?", answer: "It is a slightly higher opening pressure than a standard spring, chosen for reliable operation in parallel-compressor circuits. The associated pressure drop remains small relative to the valve's Kv and the system design." }
      ] },
      { id: 'cv-4', categoryId: 'valves', subCategoryId: 'check-valves', thirdCategoryId: 'cvs-diaphragm', images: ['/images/check-valve-cvs-01.png'], metaTitle: 'Diaphragm Check Valve | Copper, Φ6.4-Φ79.5 | HVACR NET', metaDescription: 'Magnetic diaphragm check valve, full copper tube body, Φ6.4-Φ79.5 mm ODF, 45 bar, any mounting angle. 12 models. MOQ 1 pc.', name: 'Diaphragm Check Valve', shortDesc: 'A magnetic diaphragm check valve with a full copper tube body and metal-to-metal sealing, the CVS Series offers twelve models for measured tube sizes from Φ6.4 to Φ79.5 mm ODF with Kv values from 0.49 to 67.8 m³/h. An ultra-low 0.02 bar cracking pressure, an integral filter screen, and freedom from mounting-angle restrictions make it ideal for compressor discharge lines with minimal pressure loss.', description: "• Diaphragm check valve using a magnetic diaphragm design with metal-to-metal sealing, intended for compressor exhaust (discharge) pipelines.\n• Internal guiding and a self-sealing structure allow the valve to close automatically regardless of installation angle or reverse pressure.\n• Full copper tube body eliminates the risk of external leakage.\n• A filter screen is built into the body, giving the valve the function of both a check valve and a filter.\n• Extremely low flow resistance and large flow capacity keep system efficiency loss negligible.\n• Ultra-low cracking pressure (0.02 bar / 0.002 MPa) enables the valve to open with minimal pressure differential.", features: [
        "Magnetic composite diaphragm with metal-to-metal sealing.",
        "Full copper tube body eliminates potential external leaks.",
        "No required installation angle — mount in any orientation.",
        "Ultra-low cracking pressure of 0.02 bar (0.002 MPa).",
        "Built-in filter screen provides check-valve and filter function.",
        "Very low reverse leakage.",
        "Low flow resistance and large flow for high system efficiency.",
        "Twelve models covering Φ6.4 to Φ79.5 mm ODF."
      ], availableModels: { headers: ["Model", "Connection Size (ΦA, measured ODF)", "Kv (m³/h)"], rows: [
        ["CVS-6", "Φ6.4 mm ODF", "0.49"],
        ["CVS-10", "Φ9.7 mm ODF", "1.19"],
        ["CVS-12", "Φ12.8 mm ODF", "1.86"],
        ["CVS-16", "Φ16 mm ODF", "3.48"],
        ["CVS-19", "Φ19.1 mm ODF", "5.61"],
        ["CVS-22", "Φ22.3 mm ODF", "7.74"],
        ["CVS-28", "Φ28.7 mm ODF", "13.38"],
        ["CVS-35", "Φ35 mm ODF", "23.28"],
        ["CVS-42", "Φ41.4 mm ODF", "27.42"],
        ["CVS-54", "Φ54.1 mm ODF", "46.44"],
        ["CVS-67", "Φ66.8 mm ODF", "67.8"],
        ["CVS-79", "Φ79.5 mm ODF", "67.80"]
      ] }, specs: [
        { label: "Series Code", value: "CVS" },
        { label: "MWP (Maximum Working Pressure)", value: "45 bar (4.5 MPa)" },
        { label: "Connection Type", value: "Brazed (ODF)" },
        { label: "Connection Size (measured ΦA)", value: "Φ6.4 ~ Φ79.5 mm ODF" },
        { label: "Refrigerant Compatibility", value: "HFC, HCFC" },
        { label: "Medium Temperature Range", value: "−40 °C ~ +130 °C" },
        { label: "Working (Ambient) Temperature", value: "−30 °C ~ +120 °C" },
        { label: "Cracking Pressure", value: "0.02 bar (0.002 MPa)" },
        { label: "Kv Value", value: "0.49 ~ 67.8 m³/h" },
        { label: "Sealing", value: "Magnetic diaphragm, metal-to-metal" },
        { label: "Valve Body Material", value: "Copper tube body" },
        { label: "Built-in Filter Screen", value: "Yes" },
        { label: "Mounting Angle", value: "Any orientation" }
      ], faq: [
        { question: "What is the advantage of a diaphragm check valve?", answer: "The magnetic diaphragm provides metal-to-metal sealing with very low reverse leakage, opens at an ultra-low 0.02 bar cracking pressure, and closes automatically regardless of mounting angle or reverse pressure." },
        { question: "Can the CVS be installed at any angle?", answer: "Yes. Its internal guide and self-sealing design mean the valve closes correctly independent of installation angle, unlike gravity- or orientation-dependent check valves." },
        { question: "Why is the connection size given as a Φ mm value?", answer: "The CVS table specifies the measured outside diameter of the brazed copper tube (ΦA), e.g. Φ6.4 or Φ79.5 mm. Matching the measured tube diameter ensures the correct joint rather than relying on a nominal inch label." },
        { question: "Does the CVS include filtration?", answer: "Yes. A filter screen is built into the body, so the valve performs both a check-valve function and a filter function, with low flow resistance." }
      ] },
      { id: 'st-1', categoryId: 'valves', subCategoryId: 'stop-valves', thirdCategoryId: 'km-sae-diaphragm-stop', images: ['/images/stop-valve-km-sae.png'], metaTitle: 'SAE Flare Diaphragm Stop Valve | 1/4"-3/4" | HVACR NET', metaDescription: 'Twin-diaphragm manual stop valve with SAE flare connections, 1/4"-3/4", 30 bar, for refrigeration & HVAC. 5 models. MOQ 1 pc.', name: 'Twin-Diaphragm Stop Valve — SAE Flare (KM Series)', shortDesc: 'The SAE Flare version of the KM twin-diaphragm manual stop valve, covering 1/4" to 3/4" connections with Kv values from 0.28 to 3.65 m³/h. Twin stainless-steel diaphragms isolate the stem for a leak-free service life, while SAE flare ends install without brazing — making it the go-to valve on serviceable liquid, suction and hot-gas lines.', description: "• Manually operated diaphragm stop valve for liquid, suction-gas and hot-gas piping in freezing, cold storage and air conditioning units.\n• Twin stainless-steel diaphragms fully isolate the media from the stem — no packing, no stem leakage over the valve's service life.\n• SAE flare connections on both ends; no brazing required and the valve can be disconnected and reconnected for service.\n• Full open or half open with just 1½ turns of the red handwheel; a mounting hole allows direct installation on an instrument panel.\n• Special bonnet design prevents water and dust ingress around the stem.\n• Elastic valve-seat sealing achieves tight shut-off with small torque.", features: [
        "Twin stainless-steel diaphragms guarantee zero stem leakage over service life.",
        "SAE flare connections — install and remove without brazing.",
        "Handwheel opens fully in 1½ turns, with tactile end-stop feedback.",
        "Mounting hole on body for instrument-panel installation.",
        "Special bonnet keeps water and dust away from the stem.",
        "Elastic seat seal for tight shut-off with minimal torque.",
        "Vacuum-rated to −0.1 MPa for system evacuation.",
        "Five models covering 1/4\" to 3/4\" SAE.",
        "Works with HCFC and HFC refrigerants."
      ], availableModels: { headers: ["Model", "Connection Size", "Kv (m³/h)"], rows: [
        ["KM-1/4 SAE", "1/4\" SAE", "0.28"],
        ["KM-3/8 SAE", "3/8\" SAE", "0.30"],
        ["KM-1/2 SAE", "1/2\" SAE", "1.30"],
        ["KM-5/8 SAE", "5/8\" SAE", "1.80"],
        ["KM-3/4 SAE", "3/4\" SAE", "3.65"]
      ] }, specs: [
        { label: "Series Code", value: "KM" },
        { label: "Valve Type", value: "Diaphragm stop valve, straight" },
        { label: "MWP (Maximum Working Pressure)", value: "30 bar (3.0 MPa)" },
        { label: "Hydrostatic Test Pressure", value: "45 bar (4.5 MPa)" },
        { label: "Connection Type", value: "SAE Flare" },
        { label: "Connection Size", value: "1/4\" – 3/4\" SAE" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−25 °C ~ +100 °C" },
        { label: "Kv Value", value: "0.28 – 3.65 m³/h" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Actuator", value: "Handwheel knob, tool-free" },
        { label: "Operation", value: "1½ turns full open / half open" },
        { label: "Charging / Service Port", value: "No" },
        { label: "Panel Mounting Hole", value: "Yes" },
        { label: "Flow Direction", value: "Bi-directional" }
      ], faq: [
        { question: "How do the twin diaphragms prevent stem leakage?", answer: "Two stainless-steel diaphragms sit between the valve body and the stem bonnet, fully isolating the refrigerant from the stem. Unlike packed glands, there is no wear surface to leak — the stem stays dry for the valve's service life." },
        { question: "SAE Flare vs ODF Brazed — which KM valve should I choose?", answer: "Choose the SAE Flare model where you need easy removal for service, field adjustment or frequent access. Choose the ODF Brazed model (same diaphragm design, brazed copper tails) for a permanent, leak-free joint in OEM and high-vibration lines." },
        { question: "Can I use this valve to evacuate the system?", answer: "Yes. The valve is vacuum-rated to −0.1 MPa, so it can remain inline during pump-down and evacuation without leaking." }
      ] },
      { id: 'st-2', categoryId: 'valves', subCategoryId: 'stop-valves', thirdCategoryId: 'km-odf-diaphragm-stop', images: ['/images/stop-valve-km-odf.png'], metaTitle: 'ODF Brazed Diaphragm Stop Valve | 1/4"-7/8" | HVACR NET', metaDescription: 'Twin-diaphragm manual stop valve with ODF brazed copper tails, 1/4"-7/8", 30 bar, vacuum-rated, for OEM refrigeration lines. 6 models. MOQ 1 pc.', name: 'Twin-Diaphragm Stop Valve — ODF Brazed (KM Series)', shortDesc: 'The ODF Brazed version of the KM twin-diaphragm manual stop valve, covering 1/4" to 7/8" copper tube sizes with Kv values from 0.28 to 3.65 m³/h. Twin stainless-steel diaphragms deliver a zero-leak stem for life, while brazed ODF copper tails give a permanent, vibration-proof joint — the default pick for OEM refrigeration and cold-room lines.', description: "• Manually operated diaphragm stop valve for liquid, suction-gas and hot-gas piping in freezing, cold storage and air conditioning units.\n• Twin stainless-steel diaphragms fully isolate the media from the stem — no packing, no stem leakage over the valve's service life.\n• ODF (outside diameter) copper tails on both ends for permanent brazed installation; once soldered, the joint is vibration-proof and leak-free.\n• Full open or half open with just 1½ turns of the red handwheel; a mounting hole allows direct installation on an instrument panel.\n• Special bonnet design prevents water and dust ingress around the stem.\n• Elastic valve-seat sealing achieves tight shut-off with small torque.", features: [
        "Twin stainless-steel diaphragms guarantee zero stem leakage over service life.",
        "ODF brazed copper tails for permanent, vibration-proof OEM joints.",
        "Handwheel opens fully in 1½ turns, with tactile end-stop feedback.",
        "Mounting hole on body for instrument-panel installation.",
        "Special bonnet keeps water and dust away from the stem.",
        "Elastic seat seal for tight shut-off with minimal torque.",
        "Vacuum-rated to −0.1 MPa — stays tight during pump-down and evacuation.",
        "Six models covering 1/4\" to 7/8\" ODF copper tube.",
        "Works with HCFC and HFC refrigerants."
      ], availableModels: { headers: ["Model", "Connection Size (ODF)", "Kv (m³/h)"], rows: [
        ["KM-1/4 ODF", "1/4\" ODF (6 mm)", "0.28"],
        ["KM-3/8 ODF", "3/8\" ODF (10 mm)", "0.30"],
        ["KM-1/2 ODF", "1/2\" ODF (12 mm)", "1.30"],
        ["KM-5/8 ODF", "5/8\" ODF (16 mm)", "1.80"],
        ["KM-3/4 ODF", "3/4\" ODF (19 mm)", "3.65"],
        ["KM-7/8 ODF", "7/8\" ODF (22 mm)", "3.65"]
      ] }, specs: [
        { label: "Series Code", value: "KM" },
        { label: "Valve Type", value: "Diaphragm stop valve, straight" },
        { label: "MWP (Maximum Working Pressure)", value: "30 bar (3.0 MPa)" },
        { label: "Hydrostatic Test Pressure", value: "45 bar (4.5 MPa)" },
        { label: "Connection Type", value: "Brazed (ODF)" },
        { label: "Connection Size", value: "1/4\" – 7/8\" ODF copper tube" },
        { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
        { label: "Medium Temperature Range", value: "−25 °C ~ +100 °C" },
        { label: "Kv Value", value: "0.28 – 3.65 m³/h" },
        { label: "Valve Body Material", value: "Brass" },
        { label: "Actuator", value: "Handwheel knob, tool-free" },
        { label: "Operation", value: "1½ turns full open / half open" },
        { label: "Charging / Service Port", value: "No" },
        { label: "Panel Mounting Hole", value: "Yes" },
        { label: "Flow Direction", value: "Bi-directional" }
      ], faq: [
        { question: "Why choose the ODF Brazed version over the SAE Flare KM valve?", answer: "ODF Brazed gives a permanent, vibration-proof joint — the standard for OEM refrigeration lines, cold rooms and any installation where you do not plan to disconnect the valve. Choose SAE Flare when you need tool-free removal for service." },
        { question: "How do the twin diaphragms keep the stem leak-free?", answer: "Two stainless-steel diaphragms sit between the body and the stem bonnet, fully isolating the refrigerant from the stem. Unlike packed glands there is no wear surface — the stem stays dry for the valve's service life." },
        { question: "Can the valve stay inline during system evacuation?", answer: "Yes. It is vacuum-rated to −0.1 MPa, so it can remain inline during pump-down and evacuation without leaking." }
      ] },
      { id: 'st-3', categoryId: 'valves', subCategoryId: 'stop-valves', thirdCategoryId: 'hs-l-angle-stop', images: ['/images/stop-valve-hs-l-1.png', '/images/stop-valve-hs-l-2.png'], metaTitle: '90° Angle Stop Valve SAE×NPT | 1/4"-3/4" 45 bar | HVACR NET', metaDescription: 'Right-angle stop valve linking SAE flare to male NPT, 45 bar, R410A rated, −40 to 150 °C. 6 models. MOQ 1 pc.', name: '90° Angle Stop Valve — SAE × NPT (HS-L Series)', shortDesc: 'The HS-L right-angle stop valve links an SAE flare port to a male NPT port at 90°, so it threads straight into receiver and oil-separator outlets without adapters. Six models cover 1/4" to 3/4" with Kv from 0.4 to 3.5 m³/h, rated at 45 bar and −40 to 150 °C for R22, R404A, R410A and other HCFC/HFC refrigerants.', description: "• Manually operated 90° angle stop valve for liquid, suction-gas and hot-gas piping in freezing, cold storage and air conditioning units.\n• Upper port is SAE flare; lower port is male NPT — the valve bridges flare copper tubing and threaded equipment ports in one body.\n• Forged brass body, precision-machined for tight tolerances on both connection threads.\n• Two-stage stem sealing with protective cap: the inner seal handles pressure, the outer cap shields the stem from dust and tampering.\n• Vere-line valve port design gives reliable sealing at rated pressure.\n• Wide medium temperature range of −40 to 150 °C covers low-temperature cold rooms and high-side discharge lines.", features: [
        "90° angle body — installs in tight corners, receiver and oil-separator ports.",
        "SAE flare × male NPT connections — no adapter fittings required.",
        "Forged brass body for corrosion resistance in refrigeration environments.",
        "Two-stage stem sealing with protective cap prevents leakage and tampering.",
        "Vere-line valve port design for reliable sealing.",
        "45 bar (4.5 MPa) MWP, rated for R410A systems.",
        "Wide temperature range −40 °C to +150 °C.",
        "Six models covering 1/4\" to 3/4\".",
        "Minimum bore from ø4.8 mm — sized for typical receiver and oil-line flow.",
        "Works with R22, R407C, R134a, R404A/R507, R410A."
      ], availableModels: { headers: ["Model", "Min. Bore", "Upper / Lower Connection", "Kv (m³/h)"], rows: [
        ["HS-L-022", "ø4.8 mm", "1/4\" SAE / NPT 1/4", "0.4"],
        ["HS-L-032", "ø5.5 mm", "3/8\" SAE / NPT 1/4", "0.5"],
        ["HS-L-023", "ø4.8 mm", "1/4\" SAE / NPT 3/8", "0.4"],
        ["HS-L-033", "ø7.0 mm", "3/8\" SAE / NPT 3/8", "0.8"],
        ["HS-L-044", "ø8.5 mm", "1/2\" SAE / NPT 1/2", "1.3"],
        ["HS-L-066", "ø11.5 mm", "3/4\" SAE / NPT 3/4", "3.5"]
      ] }, specs: [
        { label: "Series Code", value: "HS-L" },
        { label: "Valve Type", value: "90° angle stop valve" },
        { label: "MWP (Maximum Working Pressure)", value: "45 bar (4.5 MPa)" },
        { label: "Connection Type", value: "SAE Flare (upper) × Male NPT (lower)" },
        { label: "Connection Size", value: "1/4\" – 3/4\"" },
        { label: "Min. Bore", value: "ø4.8 – ø11.5 mm" },
        { label: "Refrigerant Compatibility", value: "R22, R407C, R134a, R404A/R507, R410A" },
        { label: "Medium Temperature Range", value: "−40 °C ~ +150 °C" },
        { label: "Kv Value", value: "0.4 – 3.5 m³/h" },
        { label: "Valve Body Material", value: "Forged Brass" },
        { label: "Actuator", value: "Stem with protective cap (wrench-operated)" },
        { label: "Charging / Service Port", value: "No" },
        { label: "Flow Direction", value: "Bi-directional" }
      ], faq: [
        { question: "What's the advantage of the SAE × NPT combination?", answer: "Most receivers and oil separators on compressors have female NPT ports; the HS-L upper SAE flare mates to your copper tubing while the lower male NPT threads directly into the equipment — one valve, zero adapters, zero extra leak points." },
        { question: "How does the two-stage stem seal work?", answer: "The inner seal (sealing ring + washer) handles the system pressure on the stem; the outer protective cap adds a second barrier and prevents dust ingress and accidental operation. Together they deliver reliable shut-off even at 45 bar." },
        { question: "Is this valve suitable for R410A systems?", answer: "Yes. The HS-L is rated at 45 bar (4.5 MPa) and −40 to 150 °C, which covers R410A high-side pressures and temperatures." }
      ] },
      { id: 'st-4', categoryId: 'valves', subCategoryId: 'stop-valves', thirdCategoryId: 'hs-ol-angle-stop', images: ['/images/stop-valve-hs-ol.png'], metaTitle: 'Oil-Line Angle Stop Valve SAE Flare | 45 bar R410A | HVACR NET', metaDescription: 'Forged-brass 90° oil-line angle valve with SAE flare both ends, 45 bar, R410A rated, −40 to 150 °C. 3 models. MOQ 1 pc.', name: 'Forged-Brass Oil-Line Angle Stop Valve — SAE Flare (HS-OL Series)', shortDesc: 'The HS-OL is a 90° angle stop valve with SAE flare connections on both ends — designed specifically for oil-separator and receiver service lines where you need to isolate, drain or replace components without cutting pipe. Three models cover 1/4" to 3/8" with Kv from 0.4 to 0.5 m³/h, rated at 45 bar and −40 to 150 °C.', description: "• Manually operated 90° angle stop valve for oil-line, liquid and hot-gas piping in freezing, cold storage and air conditioning units.\n• SAE flare connections on both upper and lower ports — fully serviceable; the valve can be disconnected from the line without cutting or brazing.\n• Forged brass body for high strength and corrosion resistance in refrigeration environments.\n• Two-stage stem sealing with protective cap: the inner seal handles system pressure, the outer cap shields the stem from dust and tampering.\n• 90° angle body fits compact spaces beside receivers and oil separators.\n• Wide medium temperature range of −40 to 150 °C covers low-temperature cold rooms and high-side discharge lines.", features: [
        "90° angle body — installs in tight corners beside receivers and oil separators.",
        "SAE flare both ends — fully serviceable, no cutting or brazing to remove.",
        "Forged brass body for strength and corrosion resistance.",
        "Two-stage stem sealing with protective cap prevents leakage and tampering.",
        "45 bar (4.5 MPa) MWP, rated for R410A systems.",
        "Wide temperature range −40 °C to +150 °C.",
        "Three models covering 1/4\" to 3/8\".",
        "Minimum bore ø4.8 – ø5.5 mm — sized for typical oil-line flow.",
        "Works with R22, R407C, R134a, R404A/R507, R410A."
      ], availableModels: { headers: ["Model", "Min. Bore", "Upper / Lower Connection", "Kv (m³/h)"], rows: [
        ["HS-OL-022", "ø4.8 mm", "1/4\" SAE / 1/4\" SAE", "0.4"],
        ["HS-OL-023", "ø4.8 mm", "1/4\" SAE / 3/8\" SAE", "0.4"],
        ["HS-OL-033", "ø5.5 mm", "3/8\" SAE / 3/8\" SAE", "0.5"]
      ] }, specs: [
        { label: "Series Code", value: "HS-OL" },
        { label: "Valve Type", value: "90° angle stop valve, oil-line" },
        { label: "MWP (Maximum Working Pressure)", value: "45 bar (4.5 MPa)" },
        { label: "Connection Type", value: "SAE Flare (both ends)" },
        { label: "Connection Size", value: "1/4\" – 3/8\" SAE" },
        { label: "Min. Bore", value: "ø4.8 – ø5.5 mm" },
        { label: "Refrigerant Compatibility", value: "R22, R407C, R134a, R404A/R507, R410A" },
        { label: "Medium Temperature Range", value: "−40 °C ~ +150 °C" },
        { label: "Kv Value", value: "0.4 – 0.5 m³/h" },
        { label: "Valve Body Material", value: "Forged Brass" },
        { label: "Actuator", value: "Stem with protective cap (wrench-operated)" },
        { label: "Charging / Service Port", value: "No" },
        { label: "Flow Direction", value: "Bi-directional" }
      ], faq: [
        { question: "When should I choose HS-OL over HS-L?", answer: "Choose HS-OL when both sides of the connection are SAE flare copper tubing — typically on oil-line service valves where you want to isolate and remove the valve without adapters. Choose HS-L when one side must thread into an NPT equipment port (receiver, oil separator)." },
        { question: "What does \"oil-line\" mean in this context?", answer: "Oil-line valves sit on the oil return path between the oil separator and the compressor crankcase. They need to be serviceable (so you can drain oil or replace the separator) and compact — the HS-OL's 90° angle body and dual SAE flare fit this role perfectly." },
        { question: "Is this valve suitable for R410A systems?", answer: "Yes. The HS-OL is rated at 45 bar (4.5 MPa) and −40 to 150 °C, which covers R410A high-side pressures and temperatures." }
      ] },
      { id: 'st-5', categoryId: 'valves', subCategoryId: 'stop-valves', thirdCategoryId: 'hs-ol-w-reduced-bore', images: ['/images/stop-valve-hs-ol-w.png'], metaTitle: 'Reduced-Bore Angle Stop Valve SAE Flare | ø3.5+ | HVACR NET', metaDescription: 'Reduced-bore 90° oil-line angle valve with SAE flare both ends, min. bore from ø3.5 mm, 45 bar R410A rated. 3 models. MOQ 1 pc.', name: 'Reduced-Bore Angle Stop Valve — SAE Flare (HS-OL-W Series)', shortDesc: 'The HS-OL-W is a reduced-bore 90° angle stop valve with SAE flare connections on both ends — designed for compact, low-flow oil-return and control lines where a smaller throat is preferred. Three models cover 1/4" to 3/8" with minimum bore from ø3.5 mm and Kv from 0.3 to 0.5 m³/h, rated at 45 bar and −40 to 150 °C.', description: "• Manually operated 90° angle stop valve with reduced bore, for oil-line, liquid and control piping in freezing, cold storage and air conditioning units.\n• SAE flare connections on both upper and lower ports — fully serviceable; the valve can be disconnected from the line without cutting or brazing.\n• Reduced bore (minimum from ø3.5 mm) throttles flow for low-volume oil-return and control applications.\n• Forged brass body for high strength and corrosion resistance in refrigeration environments.\n• Two-stage stem sealing with protective cap: the inner seal handles system pressure, the outer cap shields the stem from dust and tampering.\n• Compact 90° angle body fits tight spaces beside receivers, oil separators and control panels.", features: [
        "Reduced bore from ø3.5 mm — designed for low-flow oil-return and control lines.",
        "90° angle body — installs in tight corners beside receivers and oil separators.",
        "SAE flare both ends — fully serviceable, no cutting or brazing to remove.",
        "Forged brass body for strength and corrosion resistance.",
        "Two-stage stem sealing with protective cap prevents leakage and tampering.",
        "45 bar (4.5 MPa) MWP, rated for R410A systems.",
        "Wide temperature range −40 °C to +150 °C.",
        "Three models covering 1/4\" to 3/8\".",
        "Works with R22, R407C, R134a, R404A/R507, R410A."
      ], availableModels: { headers: ["Model", "Min. Bore", "Upper / Lower Connection", "Kv (m³/h)"], rows: [
        ["HS-OL-W022", "ø3.5 mm", "1/4\" SAE / 1/4\" SAE", "0.3"],
        ["HS-OL-W032", "ø4.8 mm", "3/8\" SAE / 1/4\" SAE", "0.4"],
        ["HS-OL-W033", "ø5.5 mm", "3/8\" SAE / 3/8\" SAE", "0.5"]
      ] }, specs: [
        { label: "Series Code", value: "HS-OL-W" },
        { label: "Valve Type", value: "90° angle stop valve, reduced-bore, oil-line" },
        { label: "MWP (Maximum Working Pressure)", value: "45 bar (4.5 MPa)" },
        { label: "Connection Type", value: "SAE Flare (both ends)" },
        { label: "Connection Size", value: "1/4\" – 3/8\" SAE" },
        { label: "Min. Bore", value: "ø3.5 – ø5.5 mm" },
        { label: "Refrigerant Compatibility", value: "R22, R407C, R134a, R404A/R507, R410A" },
        { label: "Medium Temperature Range", value: "−40 °C ~ +150 °C" },
        { label: "Kv Value", value: "0.3 – 0.5 m³/h" },
        { label: "Valve Body Material", value: "Forged Brass" },
        { label: "Actuator", value: "Stem with protective cap (wrench-operated)" },
        { label: "Charging / Service Port", value: "No" },
        { label: "Flow Direction", value: "Bi-directional" }
      ], faq: [
        { question: "Why choose a reduced-bore valve?", answer: "Reduced bore throttles flow — ideal for oil-return lines, control lines and any application where you want to limit flow rate without adding a separate orifice. The smaller throat also makes the valve body more compact." },
        { question: "HS-OL vs HS-OL-W — what's the difference?", answer: "Same 90° angle body, same SAE flare connections, same 45 bar rating. The W version has a smaller minimum bore (from ø3.5 vs ø4.8 mm) and lower Kv — choose W for low-flow oil-return and control lines, choose standard HS-OL for normal oil-line flow." },
        { question: "Is this valve suitable for R410A systems?", answer: "Yes. The HS-OL-W is rated at 45 bar (4.5 MPa) and −40 to 150 °C, which covers R410A high-side pressures and temperatures." }
      ] }
    ],
  },
  {
    id: 'filter-driers',
    name: 'Filter Driers',
    icon: 'Filter',
    subCategories: [
      { id: 'filter-driers-overview', name: 'Category Overview', isOverview: true },
      { id: 'bidirectional-sae-flare', name: 'Bidirectional Filter Drier — SAE Flare (BFK)' },
      { id: 'bidirectional-brazed-odf', name: 'Bidirectional Filter Drier — Brazed ODF (BFK)' },
      { id: 'unidirectional-sae-flare', name: 'Unidirectional Filter Drier — SAE Flare (DFS)' },
      { id: 'unidirectional-brazed-odf', name: 'Unidirectional Filter Drier — Brazed ODF (DFS)' },
      { id: 'replaceable-core-filter-drier', name: 'Replaceable Core Filter Drier — Brazed ODF (DFS)' },
    ],
    products: [
      { id: 'fd-1', categoryId: 'filter-driers', subCategoryId: 'bidirectional-sae-flare', images: ['/images/bfk-sae-01.jpg'], metaTitle: "BFK Bidirectional Filter Drier, SAE Flare | Refrigeration", metaDescription: "BFK bidirectional solid core filter drier with SAE flare, 80% molecular sieve + 20% alumina, 3/8\"-3/4\", MWP 45 bar. 10 models. MOQ 1 pc.", name: "BFK Bidirectional Filter Drier — SAE Flare, Solid Core", shortDesc: "The BFK Series bidirectional filter drier with SAE flare connection features a solid core of 80% 3A molecular sieve and 20% activated alumina. Covering port sizes from 3/8\" to 3/4\", it provides effective moisture and contaminant removal for HCFC and HFC refrigeration systems.", description: "• Bidirectional solid core filter drier designed for moisture and contaminant removal in refrigeration systems.\n• Filter media: 80% 3A molecular sieve + 20% activated alumina for superior moisture and acid adsorption.\n• 25μm filter fineness ensures clean refrigerant flow.\n• SAE flare connection for easy installation and maintenance.\n• Corrosion-resistant powder coating for extended service life.\n• Can be mounted in any direction for flexible system integration.", features: [
      "Bidirectional flow design allows installation in any orientation",
      "Solid core with 80% 3A molecular sieve + 20% activated alumina",
      "25μm filter fineness for effective contaminant removal",
      "SAE flare connection for easy installation",
      "Corrosion-resistant powder coating",
      "Compatible with HCFC and HFC refrigerants",
      "Wide temperature range: −40 °C to +120 °C",
      "MWP 45 bar (4.5 MPa) for high-pressure applications"
    ], availableModels: { headers: ["Model", "Port Size", "Thread M", "Overall Size L×D (mm)"], rows: [
      ["BFK-083", "3/8\"", "5/8-18UNF", "158 × 66.5"],
      ["BFK-084", "1/2\"", "3/4-16UNF", "165 × 66.5"],
      ["BFK-085", "5/8\"", "7/8-14UNF", "176 × 66.5"],
      ["BFK-163", "3/8\"", "5/8-18UNF", "170 × 79"],
      ["BFK-164", "1/2\"", "3/4-16UNF", "179 × 79"],
      ["BFK-165", "5/8\"", "7/8-14UNF", "186 × 79"],
      ["BFK-303", "3/8\"", "5/8-18UNF", "245 × 79"],
      ["BFK-304", "1/2\"", "3/4-16UNF", "254 × 79"],
      ["BFK-305", "5/8\"", "7/8-14UNF", "261 × 79"],
      ["BFK-306", "3/4\"", "1-1/16-14UNS", "265 × 79"]
    ] }, specs: [
      { label: "Series Code", value: "BFK" },
      { label: "Filter Core Type", value: "Solid Core" },
      { label: "Filter Media", value: "80% 3A Molecular Sieve + 20% Activated Alumina" },
      { label: "Filter Fineness", value: "25μm" },
      { label: "Flow Direction", value: "Bidirectional" },
      { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
      { label: "Medium Temperature Range", value: "−40 °C ~ +120 °C" },
      { label: "MWP", value: "4.5 MPa (45 bar)" },
      { label: "Maximum Test Pressure", value: "6.75 MPa" },
      { label: "Connection Type", value: "SAE Flare" },
      { label: "Surface Coating", value: "Corrosion-resistant powder coating" },
      { label: "Mounting Direction", value: "Any direction" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'fd-2', categoryId: 'filter-driers', subCategoryId: 'bidirectional-brazed-odf', images: ['/images/bfk-odf-01.png'], metaTitle: "BFK Bidirectional Filter Drier, Brazed ODF | Refrigeration", metaDescription: "BFK bidirectional solid core filter drier with brazed ODF, 80% molecular sieve + 20% alumina, 3/8\"-1-1/8\", MWP 45 bar. 12 models. MOQ 1 pc.", name: "BFK Bidirectional Filter Drier — Brazed ODF, Solid Core", shortDesc: "The BFK Series bidirectional filter drier with brazed ODF connection features a solid core of 80% 3A molecular sieve and 20% activated alumina. Covering port sizes from 3/8\" to 1-1/8\", it provides effective moisture and contaminant removal for HCFC and HFC refrigeration systems.", description: "• Bidirectional solid core filter drier designed for moisture and contaminant removal in refrigeration systems.\n• Filter media: 80% 3A molecular sieve + 20% activated alumina for superior moisture and acid adsorption.\n• 25μm filter fineness ensures clean refrigerant flow.\n• Brazed ODF connection for permanent, leak-free installation.\n• Corrosion-resistant powder coating for extended service life.\n• Can be mounted in any direction for flexible system integration.", features: [
      "Bidirectional flow design allows installation in any orientation",
      "Solid core with 80% 3A molecular sieve + 20% activated alumina",
      "25μm filter fineness for effective contaminant removal",
      "Brazed ODF connection for permanent, leak-free installation",
      "Corrosion-resistant powder coating",
      "Compatible with HCFC and HFC refrigerants",
      "Wide temperature range: −40 °C to +120 °C",
      "MWP 45 bar (4.5 MPa) for high-pressure applications"
    ], availableModels: { headers: ["Model", "Port Size", "Overall Size L×D (mm)"], rows: [
      ["BFK-083S", "3/8\"", "141 × 66.5"],
      ["BFK-084S", "1/2\"", "149 × 66.5"],
      ["BFK-085S", "5/8\"", "149 × 66.5"],
      ["BFK-163S", "3/8\"", "153 × 79"],
      ["BFK-164S", "1/2\"", "161 × 79"],
      ["BFK-165S", "5/8\"", "161 × 79"],
      ["BFK-303S", "3/8\"", "228 × 79"],
      ["BFK-304S", "1/2\"", "236 × 79"],
      ["BFK-305S", "5/8\"", "236 × 79"],
      ["BFK-306S", "3/4\"", "241 × 79"],
      ["BFK-307S", "7/8\"", "247 × 79"],
      ["BFK-309S", "1-1/8\"", "256 × 79"]
    ] }, specs: [
      { label: "Series Code", value: "BFK" },
      { label: "Filter Core Type", value: "Solid Core" },
      { label: "Filter Media", value: "80% 3A Molecular Sieve + 20% Activated Alumina" },
      { label: "Filter Fineness", value: "25μm" },
      { label: "Flow Direction", value: "Bidirectional" },
      { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
      { label: "Medium Temperature Range", value: "−40 °C ~ +120 °C" },
      { label: "MWP", value: "4.5 MPa (45 bar)" },
      { label: "Maximum Test Pressure", value: "6.75 MPa" },
      { label: "Connection Type", value: "Brazed (ODF)" },
      { label: "Surface Coating", value: "Corrosion-resistant powder coating" },
      { label: "Mounting Direction", value: "Any direction" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'fd-3', categoryId: 'filter-driers', subCategoryId: 'unidirectional-sae-flare', images: ['/images/dfs-sae-01.png'], metaTitle: "DFS Unidirectional Filter Drier, SAE Flare | Refrigeration", metaDescription: "DFS unidirectional solid core filter drier with SAE flare, 100% 3A molecular sieve, 1/4\"-3/4\", MWP 45 bar. 13 models. MOQ 1 pc.", name: "DFS Unidirectional Filter Drier — SAE Flare, Solid Core", shortDesc: "The DFS Series unidirectional filter drier with SAE flare connection features a solid core of 100% 3A molecular sieve. Covering port sizes from 1/4\" to 3/4\", it provides superior moisture removal for HCFC and HFC refrigeration systems.", description: "• Unidirectional solid core filter drier designed for moisture removal in refrigeration systems.\n• Filter media: 100% 3A molecular sieve for superior moisture adsorption.\n• 25μm filter fineness ensures clean refrigerant flow.\n• SAE flare connection for easy installation and maintenance.\n• Corrosion-resistant powder coating for extended service life.\n• Can be mounted in any direction for flexible system integration.", features: [
      "Unidirectional flow design for optimal filtration performance",
      "Solid core with 100% 3A molecular sieve",
      "25μm filter fineness for effective contaminant removal",
      "SAE flare connection for easy installation",
      "Corrosion-resistant powder coating",
      "Compatible with HCFC and HFC refrigerants",
      "Wide temperature range: −40 °C to +120 °C",
      "MWP 45 bar (4.5 MPa) for high-pressure applications"
    ], availableModels: { headers: ["Model", "Port Size", "Thread M", "Overall Size L×D (mm)"], rows: [
      ["DFS-032", "1/4\"", "7/16-20UNF", "110 × 43"],
      ["DFS-033", "3/8\"", "5/8-18UNF", "119 × 43"],
      ["DFS-052", "1/4\"", "7/16-20UNF", "118 × 54"],
      ["DFS-053", "3/8\"", "5/8-18UNF", "127 × 54"],
      ["DFS-083", "3/8\"", "5/8-18UNF", "152 × 54"],
      ["DFS-084", "1/2\"", "3/4-16UNF", "159 × 54"],
      ["DFS-085", "5/8\"", "7/8-14UNF", "170 × 54"],
      ["DFS-163", "3/8\"", "5/8-18UNF", "159 × 75"],
      ["DFS-164", "1/2\"", "3/4-16UNF", "166 × 75"],
      ["DFS-165", "5/8\"", "7/8-14UNF", "177 × 75"],
      ["DFS-304", "1/2\"", "3/4-16UNF", "256 × 79"],
      ["DFS-305", "5/8\"", "7/8-14UNF", "267 × 79"],
      ["DFS-306", "3/4\"", "1-1/16-14UNS", "268 × 79"]
    ] }, specs: [
      { label: "Series Code", value: "DFS" },
      { label: "Filter Core Type", value: "Solid Core" },
      { label: "Filter Media", value: "100% 3A Molecular Sieve" },
      { label: "Filter Fineness", value: "25μm" },
      { label: "Flow Direction", value: "Unidirectional" },
      { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
      { label: "Medium Temperature Range", value: "−40 °C ~ +120 °C" },
      { label: "MWP", value: "4.5 MPa (45 bar)" },
      { label: "Maximum Test Pressure", value: "6.75 MPa" },
      { label: "Connection Type", value: "SAE Flare" },
      { label: "Surface Coating", value: "Corrosion-resistant powder coating" },
      { label: "Mounting Direction", value: "Any direction" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'fd-4', categoryId: 'filter-driers', subCategoryId: 'unidirectional-brazed-odf', images: ['/images/dfs-odf-01.png'], metaTitle: "DFS Unidirectional Filter Drier, Brazed ODF | Refrigeration", metaDescription: "DFS unidirectional solid core filter drier with brazed ODF, 100% 3A molecular sieve, 1/4\"-1-1/8\", MWP 45 bar. 15 models. MOQ 1 pc.", name: "DFS Unidirectional Filter Drier — Brazed ODF, Solid Core", shortDesc: "The DFS Series unidirectional filter drier with brazed ODF connection features a solid core of 100% 3A molecular sieve. Covering port sizes from 1/4\" to 1-1/8\", it provides superior moisture removal for HCFC and HFC refrigeration systems.", description: "• Unidirectional solid core filter drier designed for moisture removal in refrigeration systems.\n• Filter media: 100% 3A molecular sieve for superior moisture adsorption.\n• 25μm filter fineness ensures clean refrigerant flow.\n• Brazed ODF connection for permanent, leak-free installation.\n• Corrosion-resistant powder coating for extended service life.\n• Can be mounted in any direction for flexible system integration.", features: [
      "Unidirectional flow design for optimal filtration performance",
      "Solid core with 100% 3A molecular sieve",
      "25μm filter fineness for effective contaminant removal",
      "Brazed ODF connection for permanent, leak-free installation",
      "Corrosion-resistant powder coating",
      "Compatible with HCFC and HFC refrigerants",
      "Wide temperature range: −40 °C to +120 °C",
      "MWP 45 bar (4.5 MPa) for high-pressure applications"
    ], availableModels: { headers: ["Model", "Port Size", "Overall Size L×D (mm)"], rows: [
      ["DFS-032S", "1/4\"", "99 × 43"],
      ["DFS-033S", "3/8\"", "101 × 43"],
      ["DFS-052S", "1/4\"", "107 × 54"],
      ["DFS-053S", "3/8\"", "109 × 54"],
      ["DFS-083S", "3/8\"", "134 × 54"],
      ["DFS-084S", "1/2\"", "142 × 54"],
      ["DFS-085S", "5/8\"", "142 × 54"],
      ["DFS-163S", "3/8\"", "142 × 75"],
      ["DFS-164S", "1/2\"", "150 × 75"],
      ["DFS-165S", "5/8\"", "150 × 75"],
      ["DFS-304S", "1/2\"", "239 × 79"],
      ["DFS-305S", "5/8\"", "239 × 79"],
      ["DFS-306S", "3/4\"", "244 × 79"],
      ["DFS-307S", "7/8\"", "250 × 79"],
      ["DFS-309S", "1-1/8\"", "259 × 79"]
    ] }, specs: [
      { label: "Series Code", value: "DFS" },
      { label: "Filter Core Type", value: "Solid Core" },
      { label: "Filter Media", value: "100% 3A Molecular Sieve" },
      { label: "Filter Fineness", value: "25μm" },
      { label: "Flow Direction", value: "Unidirectional" },
      { label: "Refrigerant Compatibility", value: "HCFC, HFC" },
      { label: "Medium Temperature Range", value: "−40 °C ~ +120 °C" },
      { label: "MWP", value: "4.5 MPa (45 bar)" },
      { label: "Maximum Test Pressure", value: "6.75 MPa" },
      { label: "Connection Type", value: "Brazed (ODF)" },
      { label: "Surface Coating", value: "Corrosion-resistant powder coating" },
      { label: "Mounting Direction", value: "Any direction" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
      { id: 'fd-5', categoryId: 'filter-driers', subCategoryId: 'replaceable-core-filter-drier', images: ['/images/dfs-replaceable-01.png'], metaTitle: "DFS Replaceable Core Filter Drier | Large Capacity", metaDescription: "DFS replaceable core filter drier, 100% 3A molecular sieve, 5/8\"-2-5/8\", MWP 42 bar. 1-3 cores, 420-1260 cm² surface. 19 models. MOQ 1 pc.", name: "DFS Replaceable Core Filter Drier — Large Capacity, Brazed ODF", shortDesc: "The DFS Replaceable Core Series features a large-capacity design with 1 to 3 replaceable filter cores, providing 420 to 1260 cm² of filtering surface area. Covering port sizes from 5/8\" to 2-5/8\", it is ideal for large commercial and industrial refrigeration systems.", description: "• Replaceable core filter drier designed for large-capacity moisture and contaminant removal.\n• Filter media: 100% 3A molecular sieve with 25μm filter pad.\n• 1 to 3 cores configuration provides 420 to 1260 cm² of filtering surface area.\n• Brazed ODF connection for permanent, leak-free installation.\n• Epoxy resin electrostatic coating for corrosion resistance.\n• Can be mounted in any direction for flexible system integration.", features: [
      "Replaceable core design for easy maintenance and cost savings",
      "1 to 3 cores configuration (420/840/1260 cm² filtering surface)",
      "100% 3A molecular sieve + 25μm filter pad",
      "Brazed ODF connection for permanent installation",
      "Epoxy resin electrostatic coating",
      "Compatible with HCFC, HFC, and CFC refrigerants",
      "Temperature range: −35 °C to +70 °C",
      "MWP 42 bar (4.2 MPa) for high-pressure applications"
    ], availableModels: { headers: ["Model", "Port Size", "Cores", "Filtering Surface (cm²)", "Overall Size L×D (mm)"], rows: [
      ["DFS-485S", "5/8\"", "1", "420", "234 × 114"],
      ["DFS-486S", "3/4\"", "1", "420", "234 × 114"],
      ["DFS-487S", "7/8\"", "1", "420", "234 × 114"],
      ["DFS-489S", "1-1/8\"", "1", "420", "236 × 114"],
      ["DFS-4811S", "1-3/8\"", "1", "420", "240 × 114"],
      ["DFS-4813S", "1-5/8\"", "1", "420", "242 × 114"],
      ["DFS-4817S", "2-1/8\"", "1", "420", "246 × 114"],
      ["DFS-4821S", "2-5/8\"", "1", "420", "244 × 114"],
      ["DFS-967S", "7/8\"", "2", "840", "376 × 114"],
      ["DFS-969S", "1-1/8\"", "2", "840", "378 × 114"],
      ["DFS-9611S", "1-3/8\"", "2", "840", "382 × 114"],
      ["DFS-9613S", "1-5/8\"", "2", "840", "384 × 114"],
      ["DFS-9617S", "2-1/8\"", "2", "840", "388 × 114"],
      ["DFS-9621S", "2-5/8\"", "2", "840", "386 × 114"],
      ["DFS-1449S", "1-1/8\"", "3", "1260", "520 × 114"],
      ["DFS-14411S", "1-3/8\"", "3", "1260", "524 × 114"],
      ["DFS-14413S", "1-5/8\"", "3", "1260", "526 × 114"],
      ["DFS-14417S", "2-1/8\"", "3", "1260", "530 × 114"],
      ["DFS-14421S", "2-5/8\"", "3", "1260", "528 × 114"]
    ] }, specs: [
      { label: "Series Code", value: "DFS (Replaceable)" },
      { label: "Filter Core Type", value: "Replaceable Core" },
      { label: "Filter Media", value: "100% 3A Molecular Sieve + 25μm Filter Pad" },
      { label: "Filter Fineness", value: "25μm (filter pad) / 100 mesh (outlet screen)" },
      { label: "Flow Direction", value: "Unidirectional" },
      { label: "Refrigerant Compatibility", value: "HCFC, HFC, CFC" },
      { label: "Medium Temperature Range", value: "−35 °C ~ +70 °C" },
      { label: "MWP", value: "4.2 MPa (42 bar)" },
      { label: "Maximum Test Pressure", value: "6.3 MPa" },
      { label: "Connection Type", value: "Brazed (ODF)" },
      { label: "Surface Coating", value: "Epoxy resin electrostatic coating" },
      { label: "Mounting Direction", value: "Any direction" },
      { label: "Number of Cores", value: "1, 2, or 3" },
      { label: "Filtering Surface Area", value: "420 cm² (1 core) / 840 cm² (2 cores) / 1260 cm² (3 cores)" }
    ], applications: 'Refrigeration, cold storage, air conditioning, heat pump systems' },
    ],
  },

  {
    id: 'capacitors',
    name: 'Capacitors',
    icon: 'Battery',
    subCategories: [
      { id: 'run-capacitors', name: 'Run Capacitors' },
      { id: 'start-capacitors', name: 'Start Capacitors' },
      { id: 'dual-run-capacitors', name: 'Dual Run Capacitors' },
      { id: 'hard-start-kits', name: 'Hard Start Kits' },
    ],
    products: [
      { id: 'cap-1', categoryId: 'capacitors', subCategoryId: 'run-capacitors', name: 'Run Capacitor', shortDesc: 'Film capacitors for motor running applications.', description: 'High-quality metallized polypropylene film run capacitors for compressor and fan motor operation.', specs: [{ label: 'Capacitance', value: '1μF - 100μF' }, { label: 'Voltage', value: '250V / 370V / 440V / 450V' }, { label: 'Tolerance', value: '±5%' }], applications: 'Compressor motor, fan motor' },
      { id: 'cap-2', categoryId: 'capacitors', subCategoryId: 'start-capacitors', name: 'Start Capacitor', shortDesc: 'Electrolytic capacitors for motor starting torque.', description: 'High-capacity electrolytic start capacitors providing the initial torque boost for motor starting.', specs: [{ label: 'Capacitance', value: '50μF - 500μF' }, { label: 'Voltage', value: '125V / 165V / 250V / 330V' }], applications: 'Compressor starting, motor starting' },
      { id: 'cap-3', categoryId: 'capacitors', subCategoryId: 'dual-run-capacitors', name: 'Dual Run Capacitor', shortDesc: 'Combined run capacitors for compressor + fan.', description: '3-terminal dual run capacitors combining compressor and fan motor capacitance in one unit.', specs: [{ label: 'Configuration', value: 'e.g., 30+5μF, 35+5μF, 40+5μF' }, { label: 'Voltage', value: '370V / 440V / 450V' }], applications: 'Heat pump, packaged AC units' },
      { id: 'cap-4', categoryId: 'capacitors', subCategoryId: 'hard-start-kits', name: 'Hard Start Kit', shortDesc: 'Boost starting torque for struggling compressors.', description: 'Complete hard start kits with start capacitor and potential relay for difficult-starting compressors.', specs: [{ label: 'Range', value: '1/6 - 5 HP' }], applications: 'Aging compressors, low-voltage conditions' },
    ],
  },
  {
    id: 'pressure-gauges',
    name: 'Gauges & Test Instruments',
    icon: 'Gauge',
    subCategories: [
      { id: 'manifold-gauges', name: 'Manifold Gauges' },
      { id: 'digital-gauges', name: 'Digital Gauges' },
      { id: 'oil-filled-refrigeration-pressure-gauges', name: 'Oil-filled Refrigeration Pressure Gauges', subCategories: [
        { id: 'oil-filled-refrigeration-pressure-gauges-overview', name: 'Category Overview', isOverview: true },
        { id: 'og-242', name: 'Multi-Refrigerant Oil-Filled Gauge — 242# (Y63)' },
        { id: 'og-128', name: 'R410A Oil-Filled Pressure Gauge — 128# (ZY63)' },
        { id: 'og-191', name: 'Low-Temperature Oil-Filled Gauge — 191# (ZY63)' },
      ] },
    ],
    products: [
      { id: 'pg-1', categoryId: 'pressure-gauges', subCategoryId: 'manifold-gauges', name: 'HVAC Manifold Gauge Set', shortDesc: 'Professional gauge sets for system charging and diagnostics.', description: 'Professional manifold gauge sets with R410A/R32 compatibility for system charging, evacuation, and diagnostics.', specs: [{ label: 'Range', value: 'Compound: -30~120psi / High: 0~800psi' }, { label: 'Refrigerant', value: 'R22 / R134a / R410A / R32' }], applications: 'AC installation, maintenance, troubleshooting' },
      { id: 'pg-2', categoryId: 'pressure-gauges', subCategoryId: 'digital-gauges', name: 'Digital Pressure Gauge', shortDesc: 'Digital gauges for precise pressure readings.', description: 'High-accuracy digital pressure gauges with backlight display for precise readings in all lighting conditions.', specs: [{ label: 'Accuracy', value: '±0.5% FS' }, { label: 'Range', value: '0~600psi' }], applications: 'Precision diagnostics, system commissioning' },
      {
        id: 'og-242', categoryId: 'pressure-gauges', subCategoryId: 'oil-filled-refrigeration-pressure-gauges', thirdCategoryId: 'og-242', images: ['/images/oil-gauge-242-y63.png'],
        metaTitle: 'Oil-Filled Refrigeration Pressure Gauge | R22 R134a R404A',
        metaDescription: 'Oil-filled vibration-proof refrigeration pressure gauge, 2.5" stainless case, 1/4 SAE, Class 1.6, pressure-temperature dial for R22 R134a R404A R407C. 1 model. MOQ 1 pc.',
        keywords: 'oil filled pressure gauge refrigeration | glycerin filled refrigeration gauge | oil damped refrigeration pressure gauge | multi refrigerant pressure gauge R22 R134a R404A | 2.5 inch stainless pressure gauge | axial back entry pressure gauge flanged | vibration proof refrigeration gauge | air conditioning pressure gauge panel mount | oil filled gauge for freezers cold rooms | R407C pressure temperature gauge',
        name: 'Multi-Refrigerant Oil-Filled Pressure Gauge',
        shortDesc: 'A glycerin-filled, vibration-damped refrigeration pressure gauge built for freezers, cold-rooms and air-conditioning units. One gauge reads multiple refrigerants — R22, R134a, R404A and R407C — on a combined pressure–temperature scale, with a 2.5" full stainless case, wide beryllium-bronze Bourdon tube and a flanged edge for axial panel mounting.',
        description: '• Oil-filled (vacuum) pressure gauge dedicated to refrigeration and air-conditioning use.\n• Designed for installation on freezers, cold storage rooms and packaged air-conditioning units.\n• One gauge covers multiple refrigerants — R22, R134a, R404A, R407C — for convenient, one-model selection.\n• Full stainless steel casing with a wide beryllium-bronze spring tube (Bourdon tube).\n• Axial (back-entry) pressure gauge with a flanged edge for panel mounting.\n• Internal damping oil suppresses pointer flutter from compressor high-frequency vibration.',
        features: [
          'Internal fill oil damps high-frequency compressor vibration for a steady reading',
          'Oil cushion prevents the pointer from jumping during fast pressure changes',
          'Flanged edge makes panel mounting quick and secure',
          'Over-pressure limit stop protects the movement',
          'Reinforced over-pressure measures help keep zero-point accuracy',
          'Imported rational oil-seal design — no oil leakage worry',
          'Combined pressure-versus-temperature scale for easy, direct reading',
          'Extra-long service life in continuous refrigeration duty'
        ],
        availableModels: { headers: ['Model', 'Refrigerant', 'Medium Temp Range', 'Connection', 'Dial', 'Accuracy'], rows: [
          ['242# (Y63)', 'R22, R134a, R404A, R407C', '−5 °C ~ +120 °C', '1/4 SAE', '2.5 in (Φ63.5)', 'Class 1.6']
        ] },
        specs: [
          { label: 'Product Type', value: 'Oil-Filled (Vacuum) Pressure Gauge' },
          { label: 'Model / Code', value: '242# (Y63)' },
          { label: 'Applicable Refrigerant', value: 'R22, R134a, R404A, R407C (HCFC & HFC)' },
          { label: 'Applicable Medium Temperature', value: '−5 °C ~ +120 °C' },
          { label: 'Connection Size', value: '1/4 SAE' },
          { label: 'Structure', value: 'Axial, concentrically-embedded, flanged edge (back entry)' },
          { label: 'Casing Nominal Diameter', value: '2.5 in (Φ63.5)' },
          { label: 'Accuracy Class', value: '1.6' },
          { label: 'Case Material', value: 'Full stainless steel' },
          { label: 'Sensing Element', value: 'Wide beryllium-bronze Bourdon (spring) tube' },
          { label: 'Dial', value: 'Combined pressure–temperature scale' },
          { label: 'Damping', value: 'Internal fill oil (vibration / pointer-jump damping)' },
          { label: 'Mounting', value: 'Panel mount via flanged edge (3 holes, Φ4.2)' },
          { label: 'Pressure Range (PSI/bar)', value: 'To confirm per production dial (not printed in source)' },
          ],
        faq: [
          { question: 'Which refrigerants can this gauge read?', answer: 'The 242# (Y63) is a multi-refrigerant gauge with a printed pressure–temperature scale for R22, R134a, R404A and R407C, so one model covers most conventional HCFC/HFC systems.' },
          { question: 'Why is the gauge filled with oil?', answer: 'The internal damping oil absorbs compressor vibration and stops the pointer from jumping or fluttering, giving a stable, easy-to-read value on running equipment and extending gauge life.' },
          { question: 'How does it mount?', answer: 'It is an axial (back-entry) gauge with a flanged edge and three mounting holes, designed to be bolted flush into an equipment or control panel.' },
          { question: 'What is its lower temperature limit?', answer: 'This standard model is scaled from −5 °C to +120 °C. For low-temperature freezer service down to −40 °C, select the 191# model instead.' }
        ]
      },
      {
        id: 'og-128', categoryId: 'pressure-gauges', subCategoryId: 'oil-filled-refrigeration-pressure-gauges', thirdCategoryId: 'og-128', images: ['/images/oil-gauge-128-zy63.png'],
        metaTitle: 'R410A High-Pressure Oil-Filled Gauge | HVAC Refrigeration',
        metaDescription: 'R410A high-pressure oil-filled refrigeration gauge, imported high-precision movement, micro-adjustable zero, 2.5" stainless case, 1/4 SAE, −40~120°C. 1 model. MOQ 1 pc.',
        keywords: 'R410A oil filled pressure gauge | high pressure R410A gauge | high precision refrigeration gauge | oil filled gauge with micro adjustable zero | R410A gauge stainless steel 2.5 inch | high pressure gauge over-pressure protection | VRF air conditioner pressure gauge | R410A high pressure gauge SAE | imported movement pressure gauge | R410A gauge for split air conditioning',
        name: 'R410A Oil-Filled Pressure Gauge',
        shortDesc: 'Purpose-built for high-pressure R410A systems, this oil-filled gauge uses an imported high-precision pressure movement with a micro-adjustable zero and a special over-pressure limiting device. The 2.5" stainless, flanged axial gauge covers −40 °C to +120 °C, suiting modern high-pressure split and VRF air-conditioning equipment.',
        description: '• Oil-filled (vacuum) pressure gauge dedicated to high-pressure R410A refrigeration and air-conditioning systems.\n• Fitted with an imported high-precision pressure gauge movement for accurate, repeatable readings.\n• Special over-pressure limiting device protects the movement against pressure spikes.\n• Micro-adjustable zero device allows field zero correction for sustained accuracy.\n• Full stainless steel casing with a wide beryllium-bronze Bourdon tube and axial flanged mounting.\n• Wide −40 °C to +120 °C medium temperature range.',
        features: [
          'Imported high-precision pressure movement — accurate and stable indication',
          'Special over-pressure limiting device for high-pressure R410A protection',
          'Micro-adjustable zero for easy, precise on-site calibration',
          'Internal fill oil damps high-frequency compressor vibration',
          'Flanged edge for convenient, secure panel mounting',
          'Full stainless steel case with wide beryllium-bronze spring tube',
          'Combined pressure-versus-temperature scale for direct reading',
          'Imported oil-seal design prevents leakage for a long service life'
        ],
        availableModels: { headers: ['Model', 'Refrigerant', 'Medium Temp Range', 'Connection', 'Dial', 'Accuracy'], rows: [
          ['128# (ZY63)', 'R410A', '−40 °C ~ +120 °C', '1/4 SAE', '2.5 in (Φ63.5)', 'Class 1.6']
        ] },
        specs: [
          { label: 'Product Type', value: 'Oil-Filled (Vacuum) Pressure Gauge' },
          { label: 'Model / Code', value: '128# (ZY63)' },
          { label: 'Applicable Refrigerant', value: 'R410A (high-pressure HFC)' },
          { label: 'Applicable Medium Temperature', value: '−40 °C ~ +120 °C' },
          { label: 'Connection Size', value: '1/4 SAE' },
          { label: 'Structure', value: 'Axial, concentrically-embedded, flanged edge (back entry)' },
          { label: 'Casing Nominal Diameter', value: '2.5 in (Φ63.5)' },
          { label: 'Accuracy Class', value: '1.6' },
          { label: 'Movement', value: 'Imported high-precision movement; micro-adjustable zero' },
          { label: 'Over-Pressure Protection', value: 'Special over-pressure limiting device' },
          { label: 'Case Material', value: 'Full stainless steel' },
          { label: 'Sensing Element', value: 'Wide beryllium-bronze Bourdon (spring) tube' },
          { label: 'Damping', value: 'Internal fill oil (vibration / pointer-jump damping)' },
          { label: 'Mounting', value: 'Panel mount via flanged edge (3 holes, Φ4.2)' },
          { label: 'Pressure Range (PSI/bar)', value: 'To confirm per production dial (not printed in source)' },
          ],
        faq: [
          { question: 'Can I use a standard R22 gauge for R410A?', answer: 'No. R410A runs at considerably higher pressures. The 128# is purpose-built for R410A with a high-pressure-rated movement and a special over-pressure limiting device, unlike the multi-refrigerant standard gauges.' },
          { question: 'What makes this model "high precision"?', answer: 'It uses an imported high-precision movement and includes a micro-adjustable zero, so the pointer can be fine-corrected on site to keep readings accurate over time.' },
          { question: 'What is its temperature range?', answer: 'The 128# covers a wide −40 °C to +120 °C medium temperature range, suitable for both cold and hot-side R410A equipment.' },
          { question: 'How is it protected against pressure spikes?', answer: 'A dedicated over-pressure limiting device stops the movement from being driven past its safe travel during sudden pressure surges.' }
        ]
      },
      {
        id: 'og-191', categoryId: 'pressure-gauges', subCategoryId: 'oil-filled-refrigeration-pressure-gauges', thirdCategoryId: 'og-191', images: ['/images/oil-gauge-191-zy63.png'],
        metaTitle: 'Low-Temp Oil-Filled Refrigeration Gauge | −40°C Multi-Gas',
        metaDescription: 'Oil-filled refrigeration pressure gauge for R22 R134a R404A R407C, wide −40~120°C low-temp scale, 2.5" stainless flanged case, 1/4 SAE, Class 1.6. 1 model. MOQ 1 pc.',
        keywords: 'low temperature refrigeration pressure gauge | 40 degree freezer pressure gauge | oil filled gauge for cold storage rooms | multi refrigerant low temp gauge | refrigeration gauge extended range | cold room pressure gauge R22 R404A | freezer service pressure gauge axial | oil damped low temp gauge 2.5 inch | refrigeration pressure gauge 120C range | walk in freezer gauge R407C',
        name: 'Low-Temperature Oil-Filled Pressure Gauge',
        shortDesc: 'The low-temperature version of the multi-refrigerant gauge, the 191# keeps the same R22/R134a/R404A/R407C pressure–temperature scale but extends the medium range down to −40 °C for freezers and cold storage. It shares the 2.5" full stainless flanged case, wide beryllium-bronze tube and oil-damped, vibration-proof movement.',
        description: '• Oil-filled (vacuum) pressure gauge for refrigeration and air-conditioning, optimized for low-temperature duty.\n• One gauge covers multiple refrigerants — R22, R134a, R404A, R407C — with an extended −40 °C lower scale.\n• Suited to freezers and cold-storage rooms that operate below the standard −5 °C limit.\n• Full stainless steel casing with a wide beryllium-bronze spring tube.\n• Axial (back-entry) gauge with a flanged edge for panel mounting.\n• Internal damping oil keeps the pointer steady under compressor vibration.',
        features: [
          'Extended −40 °C to +120 °C range for freezer and cold-room service',
          'Multi-refrigerant pressure–temperature scale: R22, R134a, R404A, R407C',
          'Internal fill oil damps high-frequency vibration and pointer jump',
          'Over-pressure limit stop with reinforced over-pressure protection',
          'Flanged edge for fast, secure panel installation',
          'Full stainless steel case with wide beryllium-bronze Bourdon tube',
          'Imported rational oil-seal design — no oil leakage',
          'Combined pressure-versus-temperature dial; extra-long service life'
        ],
        availableModels: { headers: ['Model', 'Refrigerant', 'Medium Temp Range', 'Connection', 'Dial', 'Accuracy'], rows: [
          ['191# (ZY63)', 'R22, R134a, R404A, R407C', '−40 °C ~ +120 °C', '1/4 SAE', '2.5 in (Φ63.5)', 'Class 1.6']
        ] },
        specs: [
          { label: 'Product Type', value: 'Oil-Filled (Vacuum) Pressure Gauge' },
          { label: 'Model / Code', value: '191# (ZY63)' },
          { label: 'Applicable Refrigerant', value: 'R22, R134a, R404A, R407C (HCFC & HFC)' },
          { label: 'Applicable Medium Temperature', value: '−40 °C ~ +120 °C' },
          { label: 'Connection Size', value: '1/4 SAE' },
          { label: 'Structure', value: 'Axial, concentrically-embedded, flanged edge (back entry)' },
          { label: 'Casing Nominal Diameter', value: '2.5 in (Φ63.5)' },
          { label: 'Accuracy Class', value: '1.6' },
          { label: 'Case Material', value: 'Full stainless steel' },
          { label: 'Sensing Element', value: 'Wide beryllium-bronze Bourdon (spring) tube' },
          { label: 'Dial', value: 'Combined pressure–temperature scale' },
          { label: 'Damping', value: 'Internal fill oil (vibration / pointer-jump damping)' },
          { label: 'Mounting', value: 'Panel mount via flanged edge (3 holes, Φ4.2)' },
          { label: 'Pressure Range (PSI/bar)', value: 'To confirm per production dial (not printed in source)' },
          ],
        faq: [
          { question: 'What is the difference between the 242# and the 191#?', answer: 'Both read R22, R134a, R404A and R407C, but the 242# starts at −5 °C for standard air-conditioning and cool-room duty, while the 191# extends down to −40 °C for freezers and low-temperature cold storage.' },
          { question: 'Which model should I choose for a walk-in freezer?', answer: 'Choose the 191#. Its −40 °C lower scale matches low-temperature refrigeration where the standard 242# would read below its printed range.' },
          { question: 'Is this gauge compatible with R410A?', answer: 'No. For R410A high-pressure systems, use the dedicated 128# model. The 191# is for R22, R134a, R404A and R407C.' },
          { question: 'Does the oil freeze at −40 °C?', answer: 'The gauge is designed and scaled for a −40 °C to +120 °C medium; the damping fill is selected for refrigeration service. Confirm the exact fill specification for extreme continuous low-temperature duty.' }
        ]
      },
    ],
  },
  {
    id: 'tools',
    name: 'Tools & Equipment',
    icon: 'Hammer',
    subCategories: [
      {
        id: 'welding-gas-equipment',
        name: 'Welding & Gas Equipment',
        subCategories: [
          { id: 'brazing-torches-overview', name: 'Category Overview', isOverview: true, belongsToThird: 'brazing-torches' },
          { id: 'brazing-torches', name: 'Brazing Torches' },
          { id: 'brazing-rods-overview', name: 'Category Overview', isOverview: true, belongsToThird: 'brazing-rods' },
          { id: 'brazing-rods', name: 'Brazing Rods' },
        ],
      },
    ],
    products: [
      {
        id: 'torch-jc3', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-torches', images: ['/images/brazing-torch-jc3.png'],
        metaTitle: 'Heavy-Duty Hose Brazing Torch (1350°C, Piezo Ignition) | HVACR',
        metaDescription: 'Heavy-duty air-fuel brazing torch with 1.5m hose, brass nozzle, piezoelectric ignition, 1350°C flame, handles pipes up to 40mm. CGA 600. 15 pcs/ctn. MOQ 1 pc.',
        keywords: 'brazing torch for refrigeration | heavy duty hose torch MAPP gas | piezoelectric auto ignition brazing torch | HVAC brazing torch 40mm pipe | brazing torch kit CGA 600 | gas torch for copper pipe brazing | MAPP gas torch 1.5m hose brass nozzle | propane blowtorch for HVAC service | heavy duty brazing torch 1350°C | professional gas torch refrigeration repair',
        name: 'Heavy-Duty Hose Torch',
        shortDesc: 'The JC-3 is a heavy-duty air-fuel brazing torch with a 1.5m hose and brass nozzle, designed for professional HVAC and plumbing brazing applications. Featuring piezoelectric auto-ignition — no battery required — and a maximum flame temperature of 1350°C, it handles pipe diameters up to 40mm with MAPP/MAP-Pro/Propane fuel sources via a standard CGA 600 connection.',
        description: '• Heavy-duty air-fuel (oxygen-free) hose torch — a professional gas torch / blowtorch engineered for high-temperature brazing of copper and other metal pipes.\n• Integrated 1.5m hose with on-torch valve control provides flexible reach and precise flame adjustment at the work site.\n• Brass nozzle delivers consistent, stable flame distribution for reliable brazing joints on pipes up to 40mm diameter.\n• Piezoelectric auto-ignition system generates sparks through mechanical pressure — no batteries or external power source needed.\n• Maximum flame temperature of 1350°C, suitable for copper-to-copper brazing with phosphorus-copper filler metals.\n• Standard CGA 600 (1"-20 UNEF) inlet fits all standard MAPP, MAP-Pro, and propane disposable cylinders.',
        features: [
          'Heavy-duty design with reinforced hose for demanding jobsite conditions',
          'Brass nozzle for superior flame stability and extended service life',
          'Piezoelectric auto-ignition — battery-free, instant spark on demand',
          'On-torch valve for precise flame control without reaching the regulator',
          '1.5m (150cm) hose provides ample working reach',
          'Handles pipes up to 40mm diameter — covers the majority of HVAC brazing tasks',
          'Compatible with MAPP, MAP-Pro, and Propane gas cylinders via CGA 600 connection'
        ],
        availableModels: { headers: ['Model', 'Description'], rows: [
          ['JC-3', 'Heavy-Duty Hose Torch, 1.5m Hose, Brass Nozzle, Piezo Ignition']
        ] },
        specs: [
          { label: 'Torch Type', value: 'Air-Fuel (Oxygen-Free) Hose Torch' },
          { label: 'Fuel Compatibility', value: 'MAPP / MAP-Pro / Propane' },
          { label: 'Ignition Type', value: 'Piezoelectric Auto-Ignition' },
          { label: 'Maximum Pipe Diameter', value: '≤40mm' },
          { label: 'Connection Interface', value: 'CGA 600 (1"-20 UNEF)' },
          { label: 'Nozzle Material', value: 'Brass' },
          { label: 'Maximum Flame Temperature', value: '1350°C' },
          { label: 'Hose Length', value: '150cm (1.5m)' },
          { label: 'Packing', value: '15 pcs/ctn' },
          ],
        faq: [
          { question: 'What makes this a "heavy-duty" torch?', answer: 'The JC-3 features a reinforced brass nozzle and handles pipes up to 40mm — the largest capacity in this range. It is designed for continuous, demanding jobsite conditions.' },
          { question: 'Do I need oxygen with this torch?', answer: 'No. This is an air-fuel (oxygen-free) torch that draws oxygen from ambient air. Compatible with MAPP, MAP-Pro, and Propane via CGA 600 connection.' },
          { question: 'What is the maximum flame temperature?', answer: '1350°C with MAPP/MAP-Pro gas, suitable for brazing copper, brass, and other common HVAC metals.' },
          { question: 'How long is the hose?', answer: '1.5m (150cm) flexible hose with integrated valve control, providing extended reach and precise flame modulation at the work site.' }
        ]
      },
      {
        id: 'torch-ta', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-torches', images: ['/images/brazing-torch-ta-01.png', '/images/brazing-torch-ta-02.png', '/images/brazing-torch-ta-03.png', '/images/brazing-torch-ta-04.png', '/images/brazing-torch-ta-05.png'],
        metaTitle: 'Direct-Mount Brazing Torch (360° Swivel, Piezo Ignition) | HVACR',
        metaDescription: 'Compact direct-mount brazing torch with 360° swivel tip, stainless steel nozzle, piezoelectric ignition, 1350°C, pipes up to 12mm. CGA 600. 10 pcs/ctn. MOQ 1 pc.',
        keywords: 'direct mount brazing torch | 360° swivel tip torch | compact propane torch copper brazing | portable gas torch HVAC | MAPP gas torch no hose | handheld blowtorch for AC repair | direct mount propane torch CGA 600 | compact brazing torch 12mm pipe | swivel tip gas torch refrigeration | Bernzomatic compatible torch',
        name: 'Direct-Mount Torch (360° Swivel)',
        shortDesc: 'The T-A is a compact direct-mount brazing torch that screws directly onto CGA 600 gas cylinders — no hose required. Its signature 360° swivel tip rotates the nozzle freely to prevent hose twisting and enables comfortable access in tight spaces. With piezoelectric auto-ignition and a stainless steel nozzle rated to 1350°C, it handles pipes up to 12mm for light-duty HVAC and plumbing work.',
        description: '• Compact direct-mount propane torch — a portable blowtorch that connects directly to disposable gas cylinders — no hose or regulator needed for a streamlined, portable setup.\n• 360° swivel tip rotates the torch head freely in any direction, preventing gas cylinder distortion and allowing ergonomic positioning in confined work areas.\n• Stainless steel nozzle provides excellent heat resistance and flame precision at temperatures up to 1350°C.\n• Piezoelectric auto-ignition delivers reliable, battery-free spark ignition with a single press.\n• Designed for pipes up to 12mm diameter — ideal for small-diameter copper pipe brazing in refrigeration and plumbing.\n• CGA 600 (1"-20 UNEF) threaded connection fits standard MAPP, MAP-Pro, and propane cylinders.',
        features: [
          '360° swivel tip — rotates freely for ergonomic positioning and prevents cylinder twisting',
          'Direct-mount design — no hose required; screws directly onto the gas cylinder for maximum portability',
          'Piezoelectric auto-ignition — instant, battery-free spark',
          'Stainless steel nozzle for heat resistance and long service life',
          'Compact and lightweight — ideal for service technicians working in tight spaces',
          'Handles pipes up to 12mm — perfect for small-diameter refrigeration and plumbing jobs',
          'Compatible with MAPP, MAP-Pro, and Propane via CGA 600 connection'
        ],
        availableModels: { headers: ['Model', 'Description'], rows: [
          ['T-A', 'Direct-Mount Torch, 360° Swivel Tip, Piezo Ignition']
        ] },
        specs: [
          { label: 'Torch Type', value: 'Air-Fuel (Oxygen-Free) Direct-Mount' },
          { label: 'Fuel Compatibility', value: 'MAPP / MAP-Pro / Propane' },
          { label: 'Ignition Type', value: 'Piezoelectric Auto-Ignition' },
          { label: 'Maximum Pipe Diameter', value: '≤12mm' },
          { label: 'Connection Interface', value: 'CGA 600 (1"-20 UNEF)' },
          { label: 'Nozzle Material', value: 'Stainless Steel' },
          { label: 'Maximum Flame Temperature', value: '1350°C' },
          { label: 'Hose Length', value: 'N/A (Direct-Mount)' },
          { label: 'Special Feature', value: '360° Swivel Tip' },
          { label: 'Packing', value: '10 pcs/ctn' },
          ],
        faq: [
          { question: 'What is the 360° swivel tip?', answer: 'The torch head rotates 360 degrees, preventing hose twist during use and allowing you to maintain a comfortable grip while directing the flame at any angle.' },
          { question: 'What is the maximum pipe diameter?', answer: 'Up to 12mm — ideal for small-diameter copper tubing commonly used in residential HVAC and refrigeration systems.' },
          { question: 'Is this torch compact?', answer: 'Yes, the T-A is a direct-mount (compact) torch that screws directly onto the gas cylinder with no hose. It is lightweight and portable for quick, close-range jobs.' },
          { question: 'Do I need batteries for ignition?', answer: 'No. The piezoelectric ignition generates sparks mechanically — no batteries or external power needed.' }
        ]
      },
      {
        id: 'torch-tb', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-torches', images: ['/images/brazing-torch-tb-01.png', '/images/brazing-torch-tb-02.png', '/images/brazing-torch-tb-03.png'],
        metaTitle: 'Direct-Mount Brazing Torch (Manual Ignition, 1350°C) | HVACR',
        metaDescription: 'Budget-friendly direct-mount brazing torch, manual ignition, stainless steel nozzle, 1350°C, pipes up to 12mm. CGA 600. 10 pcs/ctn. MOQ 1 pc.',
        keywords: 'manual ignition brazing torch | budget propane torch HVAC | manual gas torch copper pipe brazing | cheap blowtorch for HVAC | CGA 600 manual torch | basic propane torch no battery | economical brazing torch refrigeration | hand torch for copper brazing | simple gas torch for plumbing | entry level brazing torch',
        name: 'Direct-Mount Torch (Manual)',
        shortDesc: 'The T-B is an economical direct-mount brazing torch with manual ignition, designed for cost-conscious users. It screws directly onto CGA 600 gas cylinders and features a stainless steel nozzle rated to 1350°C, handling pipes up to 12mm. Requires an external flame source for ignition.',
        description: '• Direct-mount propane torch — an economical gas torch / blowtorch that connects directly to disposable gas cylinders — no hose or regulator needed.\n• Manual ignition requires an external flame source (lighter or match) — simpler design with fewer parts that can fail.\n• Stainless steel nozzle provides reliable heat resistance for consistent brazing performance.\n• Maximum flame temperature of 1350°C for copper-to-copper brazing applications.\n• Handles pipes up to 12mm diameter — suitable for residential HVAC and refrigeration tasks.\n• CGA 600 (1"-20 UNEF) threaded connection fits standard MAPP, MAP-Pro, and propane cylinders.',
        features: [
          'Budget-friendly design — the most affordable option in the range',
          'Manual ignition — fewer mechanical parts, lower failure rate',
          'Direct-mount — screws directly onto gas cylinder, no hose required',
          'Stainless steel nozzle for reliable performance',
          'Compact and lightweight for portability',
          'Handles pipes up to 12mm',
          'Compatible with MAPP, MAP-Pro, and Propane via CGA 600 connection'
        ],
        availableModels: { headers: ['Model', 'Description'], rows: [
          ['T-B', 'Direct-Mount Torch, Manual Ignition']
        ] },
        specs: [
          { label: 'Torch Type', value: 'Air-Fuel (Oxygen-Free) Direct-Mount' },
          { label: 'Fuel Compatibility', value: 'MAPP / MAP-Pro / Propane' },
          { label: 'Ignition Type', value: 'Manual (External Flame Source)' },
          { label: 'Maximum Pipe Diameter', value: '≤12mm' },
          { label: 'Connection Interface', value: 'CGA 600 (1"-20 UNEF)' },
          { label: 'Nozzle Material', value: 'Stainless Steel' },
          { label: 'Maximum Flame Temperature', value: '1350°C' },
          { label: 'Hose Length', value: 'N/A (Direct-Mount)' },
          { label: 'Packing', value: '10 pcs/ctn' },
          ],
        faq: [
          { question: 'What does "manual ignition" mean?', answer: 'The T-B requires an external flame source (lighter, match) to ignite. It does not have piezoelectric auto-ignition. This makes it the most budget-friendly option in the range.' },
          { question: 'Why choose manual over auto-ignition?', answer: 'Manual ignition models are typically more affordable and have fewer mechanical parts that can fail. Ideal for budget-conscious buyers or occasional use.' },
          { question: 'What is the maximum pipe diameter?', answer: 'Up to 12mm — suitable for small-diameter copper tubing in residential HVAC applications.' },
          { question: 'Is this torch portable?', answer: 'Yes, the direct-mount design means no hose — it screws directly onto the gas cylinder for a compact, lightweight setup.' }
        ]
      },
      {
        id: 'torch-t2b', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-torches', images: ['/images/brazing-torch-t2b-01.png', '/images/brazing-torch-t2b-02.png', '/images/brazing-torch-t2b-03.png', '/images/brazing-torch-t2b-04.png', '/images/brazing-torch-t2b-05.png'],
        metaTitle: 'Direct-Mount Dual-Head Brazing Torch (Piezo, 35mm) | HVACR',
        metaDescription: 'Dual-head direct-mount brazing torch, wider flame pattern, piezoelectric ignition, 1350°C, pipes up to 35mm. CGA 600. 10 pcs/ctn. MOQ 1 pc.',
        keywords: 'dual head brazing torch | dual flame propane torch HVAC | wide flame gas torch 35mm | dual tip blowtorch for brazing | twin burner torch refrigeration | direct mount dual head torch | propane torch wide flame HVAC | double flame torch copper pipe | dual nozzle brazing torch 35mm | dual head gas torch auto ignition',
        name: 'Direct-Mount Dual-Head Torch',
        shortDesc: 'The T-2B is a direct-mount dual-head brazing torch featuring two nozzle tips that produce a wider, more uniform flame pattern for brazing larger pipe joints without repositioning. With piezoelectric auto-ignition and a maximum capacity of 35mm, it bridges the gap between compact torches and hose models for mid-range HVAC work.',
        description: '• Direct-mount dual-head propane torch — a gas torch / blowtorch with two nozzle tips for wider, more uniform flame coverage.\n• Dual-head design allows brazing of larger pipe joints (up to 35mm) without frequent repositioning — improving efficiency on production jobs.\n• Piezoelectric auto-ignition provides reliable, battery-free spark ignition.\n• Stainless steel nozzles ensure heat resistance and consistent flame quality at temperatures up to 1350°C.\n• Screws directly onto CGA 600 gas cylinders — no hose required, maintaining portability.\n• CGA 600 (1"-20 UNEF) connection fits standard MAPP, MAP-Pro, and propane cylinders.',
        features: [
          'Dual-head nozzle — wider flame pattern for larger joints, fewer repositioning steps',
          'Piezoelectric auto-ignition — instant, battery-free spark',
          'Direct-mount design — compact and portable, no hose needed',
          'Handles pipes up to 35mm — covers most mid-size commercial HVAC brazing tasks',
          'Stainless steel nozzles for durability and flame precision',
          'Compatible with MAPP, MAP-Pro, and Propane via CGA 600 connection'
        ],
        availableModels: { headers: ['Model', 'Description'], rows: [
          ['T-2B', 'Direct-Mount Dual-Head Torch, Piezo Ignition']
        ] },
        specs: [
          { label: 'Torch Type', value: 'Air-Fuel (Oxygen-Free) Direct-Mount Dual-Head' },
          { label: 'Fuel Compatibility', value: 'MAPP / MAP-Pro / Propane' },
          { label: 'Ignition Type', value: 'Piezoelectric Auto-Ignition' },
          { label: 'Maximum Pipe Diameter', value: '≤35mm' },
          { label: 'Connection Interface', value: 'CGA 600 (1"-20 UNEF)' },
          { label: 'Nozzle Material', value: 'Stainless Steel' },
          { label: 'Maximum Flame Temperature', value: '1350°C' },
          { label: 'Hose Length', value: 'N/A (Direct-Mount)' },
          { label: 'Special Feature', value: 'Dual-Head Nozzle' },
          { label: 'Packing', value: '10 pcs/ctn' },
          ],
        faq: [
          { question: 'What does "dual head" mean?', answer: 'The T-2B has two nozzle tips that produce a wider, more uniform flame pattern — ideal for brazing larger pipe joints without repositioning the torch.' },
          { question: 'What is the maximum pipe diameter?', answer: 'Up to 35mm — covers the majority of mid-size commercial HVAC brazing applications.' },
          { question: 'Is this a direct-mount or hose torch?', answer: 'Direct-mount — screws directly onto the gas cylinder with no hose. Compact and portable with dual-head efficiency.' },
          { question: 'When should I choose the T-2B over the T-A?', answer: 'Choose T-2B when you need wider flame coverage for larger joints (up to 35mm). Choose T-A for smaller pipes (up to 12mm) where the 360° swivel tip is more valuable.' }
        ]
      },
      {
        id: 'torch-tca-fb', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-torches', images: ['/images/brazing-torch-tca-fb-01.png', '/images/brazing-torch-tca-fb-02.png', '/images/brazing-torch-tca-fb-03.png', '/images/brazing-torch-tca-fb-04.png', '/images/brazing-torch-tca-fb-05.png', '/images/brazing-torch-tca-fb-06.png'],
        metaTitle: 'Hose Brazing Torch with Valve (1.5m, Piezo, 28mm) | HVACR',
        metaDescription: 'Air-fuel hose brazing torch with on-torch valve, 1.5m hose, piezoelectric ignition, 1350°C, pipes up to 28mm. Single head. CGA 600. 10 pcs/ctn. MOQ 1 pc.',
        keywords: 'hose torch with on-torch valve | propane gas torch with hose 1.5m | single head hose brazing torch | gas torch valve control HVAC | MAPP gas torch with regulator valve | brazing torch for refrigeration service | blowtorch with hose and valve | hose type propane torch 28mm | gas welding torch for AC installation | professional hose torch with valve',
        name: 'Single-Head Hose Torch with Valve',
        shortDesc: 'The T-CA-FB is a hose-type brazing torch with an integrated on-torch valve for precise flame control at the work site. Featuring a 1.5m flexible hose, piezoelectric auto-ignition, and a single-head stainless steel nozzle, it handles pipes up to 28mm — combining the reach of a hose torch with the simplicity of a single-head design.',
        description: '• Hose-type propane torch — a professional gas torch / blowtorch with 1.5m flexible hose and on-torch valve for precise flame modulation without reaching the regulator.\n• Integrated valve control allows real-time flame adjustment directly at the torch — ideal for confined spaces or elevated work positions.\n• Single-head stainless steel nozzle provides focused flame for precise brazing on pipes up to 28mm diameter.\n• Piezoelectric auto-ignition delivers battery-free, instant spark.\n• Maximum flame temperature of 1350°C for reliable copper brazing.\n• CGA 600 (1"-20 UNEF) connection fits standard MAPP, MAP-Pro, and propane cylinders.',
        features: [
          'On-torch valve — precise flame control at the work site, no need to reach the regulator',
          '1.5m (150cm) hose — extended reach for confined spaces and elevated work',
          'Single-head nozzle — focused flame for precision work',
          'Piezoelectric auto-ignition — battery-free, instant spark',
          'Handles pipes up to 28mm — covers most residential and light commercial HVAC tasks',
          'Stainless steel nozzle for heat resistance and durability',
          'Compatible with MAPP, MAP-Pro, and Propane via CGA 600 connection'
        ],
        availableModels: { headers: ['Model', 'Description'], rows: [
          ['T-CA-FB', 'Hose Torch with Valve, Single Head, 1.5m Hose']
        ] },
        specs: [
          { label: 'Torch Type', value: 'Air-Fuel (Oxygen-Free) Hose Torch' },
          { label: 'Fuel Compatibility', value: 'MAPP / MAP-Pro / Propane' },
          { label: 'Ignition Type', value: 'Piezoelectric Auto-Ignition' },
          { label: 'Maximum Pipe Diameter', value: '≤28mm' },
          { label: 'Connection Interface', value: 'CGA 600 (1"-20 UNEF)' },
          { label: 'Nozzle Material', value: 'Stainless Steel' },
          { label: 'Maximum Flame Temperature', value: '1350°C' },
          { label: 'Hose Length', value: '150cm (1.5m)' },
          { label: 'Valve', value: 'On-Torch Valve' },
          { label: 'Head Type', value: 'Single Head' },
          { label: 'Packing', value: '10 pcs/ctn' },
          ],
        faq: [
          { question: 'What does "with valve" mean?', answer: 'The T-CA-FB has an integrated on-torch valve, allowing you to control the flame directly at the torch without reaching back to the regulator. This provides precise flame modulation at the work site.' },
          { question: 'Is this single-head or dual-head?', answer: 'Single-head. For dual-head with hose and valve, see the T-C2A-2F model.' },
          { question: 'What is the hose length?', answer: '1.5m (150cm) flexible hose, providing extended reach for confined spaces or elevated work positions.' },
          { question: 'When should I choose this over the JC-3?', answer: 'Choose T-CA-FB for pipes up to 28mm where you need on-torch valve control and a lighter setup. Choose JC-3 for larger pipes (up to 40mm) where the brass nozzle and heavy-duty build are more important.' }
        ]
      },
      {
        id: 'torch-tc2a-2f', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-torches', images: ['/images/brazing-torch-tc2a-2f-01.png', '/images/brazing-torch-tc2a-2f-02.png', '/images/brazing-torch-tc2a-2f-03.png', '/images/brazing-torch-tc2a-2f-04.png', '/images/brazing-torch-tc2a-2f-05.png', '/images/brazing-torch-tc2a-2f-06.png'],
        metaTitle: 'Hose Dual-Head Brazing Torch (Valve, 1.5m, 35mm) | HVACR',
        metaDescription: 'Dual-head hose brazing torch with on-torch valve, 1.5m hose, piezoelectric ignition, 1350°C, pipes up to 35mm. CGA 600. 10 pcs/ctn. MOQ 1 pc.',
        keywords: 'dual head hose torch with valve | professional HVAC gas torch kit | dual flame hose torch 35mm | propane torch dual head 1.5m hose | dual tip blowtorch for brazing copper | MAPP gas torch dual head with valve | heavy duty hose torch dual nozzle | professional brazing torch for refrigeration | gas torch with hose valve dual head | twin flame propane torch HVAC wholesale',
        name: 'Hose Torch Dual Head',
        shortDesc: 'The T-C2A-2F is the most versatile brazing torch in the range, combining a 1.5m hose with on-torch valve control and a dual-head nozzle for wide, uniform flame coverage. With piezoelectric auto-ignition and a maximum capacity of 35mm, it is ideal for professional HVAC technicians who need reach, precision, and efficiency.',
        description: '• Hose-type propane torch — a dual-flame gas torch / blowtorch with 1.5m flexible hose, on-torch valve, and dual-head nozzle — the most feature-complete model in the range.\n• Dual-head nozzle produces a wider, more uniform flame pattern, enabling efficient brazing of larger pipe joints (up to 35mm) without frequent repositioning.\n• Integrated on-torch valve allows real-time flame modulation at the work site — no need to adjust the regulator.\n• Piezoelectric auto-ignition provides reliable, battery-free spark ignition.\n• Stainless steel dual-head nozzles ensure heat resistance and consistent flame quality at temperatures up to 1350°C.\n• CGA 600 (1"-20 UNEF) connection fits standard MAPP, MAP-Pro, and propane cylinders.',
        features: [
          'Dual-head nozzle — wider flame for larger joints, fewer repositioning steps',
          'On-torch valve — precise flame control at the work site',
          '1.5m (150cm) hose — extended reach for confined spaces and elevated work',
          'Piezoelectric auto-ignition — battery-free, instant spark',
          'Handles pipes up to 35mm — the highest capacity in the hose torch range',
          'Stainless steel nozzles for durability and consistent performance',
          'Compatible with MAPP, MAP-Pro, and Propane via CGA 600 connection'
        ],
        availableModels: { headers: ['Model', 'Description'], rows: [
          ['T-C2A-2F', 'Hose Torch with Valve, Dual Head, 1.5m Hose']
        ] },
        specs: [
          { label: 'Torch Type', value: 'Air-Fuel (Oxygen-Free) Hose Torch Dual-Head' },
          { label: 'Fuel Compatibility', value: 'MAPP / MAP-Pro / Propane' },
          { label: 'Ignition Type', value: 'Piezoelectric Auto-Ignition' },
          { label: 'Maximum Pipe Diameter', value: '≤35mm' },
          { label: 'Connection Interface', value: 'CGA 600 (1"-20 UNEF)' },
          { label: 'Nozzle Material', value: 'Stainless Steel' },
          { label: 'Maximum Flame Temperature', value: '1350°C' },
          { label: 'Hose Length', value: '150cm (1.5m)' },
          { label: 'Valve', value: 'On-Torch Valve' },
          { label: 'Head Type', value: 'Dual Head' },
          { label: 'Packing', value: '10 pcs/ctn' },
          ],
        faq: [
          { question: 'What makes this the most versatile model?', answer: 'The T-C2A-2F combines three features: 1.5m hose with valve control + dual-head nozzle. It offers the reach of a hose torch with the wide-flame efficiency of a dual-head design.' },
          { question: 'When should I choose this over the T-CA-FB?', answer: 'Choose T-C2A-2F for larger pipe joints (up to 35mm) where you need wider flame coverage. Choose T-CA-FB for smaller joints (up to 28mm) where single-head precision is sufficient.' },
          { question: 'What is the maximum pipe diameter?', answer: 'Up to 35mm — the highest capacity in the hose torch range.' },
          { question: 'Does this torch have valve control?', answer: 'Yes, the integrated on-torch valve allows precise flame modulation without reaching the regulator.' }
        ]
      },
      {
        id: 'rod-r25', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-rods', images: ['/images/brazing-rod-r2-5.png'],
        metaTitle: 'BCuP-2 Phosphorus Copper Brazing Rod (Round, 2.5mm) | HVACR',
        metaDescription: 'BCuP-2 phosphorus-copper round brazing rod, 2.5mm diameter, 500mm length, self-fluxing for copper-to-copper, 790–850°C brazing temp, 1KG pack. No flux needed.',
        name: 'Round Brazing Rod',
        shortDesc: 'JINCOOL-R2.5 is a phosphorus-copper round brazing rod compliant with BCu93P (GB/T 6418) and equivalent to AWS BCuP-2 (AWS A5.8) classification. With a 2.5mm round cross-section and 500mm length, it is self-fluxing on copper-to-copper joints — no additional flux required — and brazes at 790–850°C. Each 1KG pack delivers consistent, reliable performance for HVAC and refrigeration pipe brazing.',
        description: '• Phosphorus-copper (CuP) brazing rod classified as BCu93P per GB/T 6418, equivalent to AWS A5.8 BCuP-2.\n• Self-fluxing on copper-to-copper brazing — phosphorus content acts as an intrinsic flux, eliminating the need for separate brazing flux on clean copper joints.\n• Round rod form (φ2.5mm) provides smooth, consistent rod feed during manual brazing operations.\n• 500mm rod length offers optimal handling balance for extended brazing sessions.\n• Solidus temperature of 710°C and liquidus temperature of 793°C, with recommended brazing temperature range of 790–850°C.\n• 6.8–7.5% phosphorus content ensures proper fluidity and joint penetration on copper-to-copper assemblies.',
        features: [
          'Self-fluxing on copper-to-copper — no additional flux required, reducing cleanup time',
          'BCuP-2 / BCu93P classification — industry-standard for HVAC copper brazing',
          'Round rod form for smooth, controlled rod deposition',
          '500mm length — optimal for ergonomic handling during extended brazing work',
          'Silver-free (0% Ag) — cost-effective alternative to silver-bearing rods for copper-only joints',
          'Consistent phosphorus content (6.8–7.5%) ensures reliable joint quality',
          '1KG net weight per pack — convenient for both field service and workshop use'
        ],
        availableModels: { headers: ['Model', 'Rod Form', 'Cross-section', 'Length'], rows: [
          ['JINCOOL-R2.5', 'Round Rod', 'φ2.5mm', '500mm']
        ] },
        specs: [
          { label: 'AWS Classification', value: 'BCuP-2 (AWS A5.8)' },
          { label: 'GB/T Classification', value: 'BCu93P (GB/T 6418)' },
          { label: 'Silver (Ag) Content', value: '0%' },
          { label: 'Phosphorus (P) Content', value: '6.8–7.5%' },
          { label: 'Solidus Temperature', value: '710°C' },
          { label: 'Liquidus Temperature', value: '793°C' },
          { label: 'Brazing Temperature Range', value: '790–850°C' },
          { label: 'Flux Requirement', value: 'No (self-fluxing on Cu-to-Cu)' },
          { label: 'Rod Form', value: 'Round' },
          { label: 'Cross-section', value: 'φ2.5mm' },
          { label: 'Length', value: '500mm' },
          { label: 'Net Weight', value: '1KG' }
        ],
        faq: [
          { question: 'What is the difference between round and flat brazing rods?', answer: 'Round rods (φ2.5mm) provide smooth, consistent filler metal feed for general-purpose brazing. Flat rods have a wider contact surface for controlled filler metal distribution into capillary joints.' },
          { question: 'Do I need flux when using this rod?', answer: 'For copper-to-copper joints, no flux is required. The phosphorus content (6.8–7.5%) acts as an intrinsic flux. For copper-to-brass or copper-to-steel, external flux is still required.' },
          { question: 'What temperature should I use?', answer: 'Recommended brazing temperature range is 790–850°C. The rod becomes fully liquid at 793°C (liquidus temperature).' },
          { question: 'Is this rod silver-free?', answer: 'Yes, 0% Ag. This makes it a cost-effective alternative to silver-bearing rods for copper-to-copper applications.' }
        ]
      },
      {
        id: 'rod-f13', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-rods', images: ['/images/brazing-rod-f1-3.png'],
        metaTitle: 'BCuP-2 Phosphorus Copper Flat Brazing Rod (1.3×3.2mm) | HVACR',
        metaDescription: 'BCuP-2 phosphorus-copper flat brazing rod, 1.3×3.2mm cross-section, 400mm length, self-fluxing for copper-to-copper, 790–850°C brazing temp, 1KG pack.',
        name: 'Flat Brazing Rod',
        shortDesc: 'JINCOOL-F1.3 is a phosphorus-copper flat brazing rod equivalent to AWS BCuP-2 classification, featuring a 1.3×3.2mm rectangular cross-section and 400mm length. The flat form factor provides a wider contact surface for controlled rod distribution in capillary joints. Self-fluxing on copper-to-copper brazing at 790–850°C with no additional flux required.',
        description: '• Phosphorus-copper flat brazing rod classified as BCu93P (GB/T 6418), equivalent to AWS A5.8 BCuP-2.\n• Flat rod form (1.3×3.2mm) provides a wider contact area compared to round rods, enabling more controlled rod distribution into capillary joints.\n• Self-fluxing on copper-to-copper joints — phosphorus acts as an intrinsic flux, eliminating the need for separate brazing flux.\n• Solidus temperature of 710°C and liquidus temperature of 793°C, with recommended brazing temperature range of 790–850°C.\n• 400mm rod length is optimized for the flat cross-section, providing comfortable handling and precise feed control.\n• 6.8–7.5% phosphorus content ensures consistent fluidity and joint quality.',
        features: [
          'Flat rod form — wider contact surface for controlled rod flow into capillary joints',
          'Self-fluxing on copper-to-copper — no additional flux required',
          'BCuP-2 / BCu93P classification — industry-standard for HVAC copper brazing',
          '1.3×3.2mm cross-section — precise rod delivery for tight-tolerance joints',
          'Silver-free (0% Ag) — cost-effective for copper-only applications',
          '400mm length optimized for flat rod handling',
          '1KG net weight per pack'
        ],
        availableModels: { headers: ['Model', 'Rod Form', 'Cross-section', 'Length'], rows: [
          ['JINCOOL-F1.3', 'Flat Rod', '1.3×3.2mm', '400mm']
        ] },
        specs: [
          { label: 'AWS Classification', value: 'BCuP-2 (AWS A5.8)' },
          { label: 'GB/T Classification', value: 'BCu93P (GB/T 6418)' },
          { label: 'Silver (Ag) Content', value: '0%' },
          { label: 'Phosphorus (P) Content', value: '6.8–7.5%' },
          { label: 'Solidus Temperature', value: '710°C' },
          { label: 'Liquidus Temperature', value: '793°C' },
          { label: 'Brazing Temperature Range', value: '790–850°C' },
          { label: 'Flux Requirement', value: 'No (self-fluxing on Cu-to-Cu)' },
          { label: 'Rod Form', value: 'Flat' },
          { label: 'Cross-section', value: '1.3×3.2mm' },
          { label: 'Length', value: '400mm' },
          { label: 'Net Weight', value: '1KG' }
        ],
        faq: [
          { question: 'What is the advantage of flat rod over round rod?', answer: 'Flat rod (1.3×3.2mm) has a wider contact surface, enabling more controlled filler metal distribution into capillary joints — preferred for precision work on tight-tolerance fittings.' },
          { question: 'Do I need flux?', answer: 'For copper-to-copper joints, no flux is required (self-fluxing). For copper-to-brass or copper-to-steel, external flux is still required.' },
          { question: 'What is the cross-section size?', answer: '1.3×3.2mm rectangular cross-section, optimized for controlled filler metal delivery.' },
          { question: 'How is this different from the Pro version?', answer: 'The standard F1.3 is 400mm long. The Pro version (F1.3-Pro) is 450mm — 50mm longer for extended reach and fewer rod changes.' }
        ]
      },
      {
        id: 'rod-f13-pro', categoryId: 'tools', subCategoryId: 'welding-gas-equipment', thirdCategoryId: 'brazing-rods', images: ['/images/brazing-rod-f1-3.png'],
        metaTitle: 'BCuP-2 Phosphorus Copper Flat Brazing Rod Pro (1.3×3.2mm) | HVACR',
        metaDescription: 'BCuP-2 Pro flat brazing rod, 1.3×3.2mm cross-section, 450mm length, self-fluxing for copper-to-copper, 790–850°C brazing temp, 1KG pack. Extended length.',
        name: 'Flat Brazing Rod Pro',
        shortDesc: 'JINCOOL-F1.3-Pro is the professional-grade variant of the flat phosphorus-copper brazing rod, featuring the same 1.3×3.2mm cross-section as the standard F1.3 but with an extended 450mm length for improved reach and efficiency. Equivalent to AWS BCuP-2, it is self-fluxing on copper-to-copper joints and brazes at 790–850°C.',
        description: '• Professional-grade phosphorus-copper flat brazing rod, classified as BCu93P (GB/T 6418), equivalent to AWS A5.8 BCuP-2.\n• Extended 450mm length (50mm longer than the standard F1.3) provides additional reach for deep-access brazing joints and reduces the frequency of rod changes during continuous work.\n• Flat rod form (1.3×3.2mm) ensures controlled rod distribution into capillary joints.\n• Self-fluxing on copper-to-copper — phosphorus acts as an intrinsic flux, no separate brazing flux needed.\n• Solidus temperature of 710°C and liquidus temperature of 793°C, with recommended brazing temperature range of 790–850°C.\n• 6.8–7.5% phosphorus content for consistent joint quality.',
        features: [
          'Extended 450mm length — 50mm longer than standard F1.3 for deeper reach and fewer rod changes',
          'Flat rod form — wider contact surface for controlled rod flow',
          'Self-fluxing on copper-to-copper — no additional flux required',
          'BCuP-2 / BCu93P classification — industry-standard for HVAC copper brazing',
          'Pro-grade consistency for professional HVAC technicians',
          'Silver-free (0% Ag) — cost-effective for copper-only applications',
          '1KG net weight per pack'
        ],
        availableModels: { headers: ['Model', 'Rod Form', 'Cross-section', 'Length'], rows: [
          ['JINCOOL-F1.3-Pro', 'Flat Rod (Pro)', '1.3×3.2mm', '450mm']
        ] },
        specs: [
          { label: 'AWS Classification', value: 'BCuP-2 (AWS A5.8)' },
          { label: 'GB/T Classification', value: 'BCu93P (GB/T 6418)' },
          { label: 'Silver (Ag) Content', value: '0%' },
          { label: 'Phosphorus (P) Content', value: '6.8–7.5%' },
          { label: 'Solidus Temperature', value: '710°C' },
          { label: 'Liquidus Temperature', value: '793°C' },
          { label: 'Brazing Temperature Range', value: '790–850°C' },
          { label: 'Flux Requirement', value: 'No (self-fluxing on Cu-to-Cu)' },
          { label: 'Rod Form', value: 'Flat (Pro)' },
          { label: 'Cross-section', value: '1.3×3.2mm' },
          { label: 'Length', value: '450mm' },
          { label: 'Net Weight', value: '1KG' }
        ],
        faq: [
          { question: 'What makes this the "Pro" version?', answer: 'Extended 450mm length — 50mm longer than the standard F1.3. This provides additional reach for deep-access brazing joints and reduces the frequency of rod changes during continuous work.' },
          { question: 'Is the cross-section the same as standard F1.3?', answer: 'Yes, same 1.3×3.2mm flat cross-section. Only the length is different (450mm vs 400mm).' },
          { question: 'Do I need flux?', answer: 'For copper-to-copper joints, no flux is required (self-fluxing). For copper-to-brass or copper-to-steel, external flux is still required.' },
          { question: 'When should I choose Pro over standard?', answer: 'Choose Pro for deep-access joints, continuous production work, or when you want to minimize rod changes. Choose standard for general-purpose brazing.' }
        ]
      },
    ],
  },
  {
    id: 'compressors',
    name: 'Compressors',
    icon: 'Engine',
    subCategories: [
      { id: 'rotary-compressors', name: 'Rotary Compressors' },
      { id: 'scroll-compressors', name: 'Scroll Compressors' },
      { id: 'reciprocating-compressors', name: 'Reciprocating Compressors' },
    ],
    products: [
      { id: 'comp-1', categoryId: 'compressors', subCategoryId: 'rotary-compressors', name: 'Rotary Compressor', shortDesc: 'Efficient rotary compressors for residential AC.', description: 'High-efficiency rotary compressors for residential and light commercial air conditioning systems.', specs: [{ label: 'Capacity', value: '0.5 - 5 HP' }, { label: 'Refrigerant', value: 'R22 / R410A / R32' }, { label: 'Voltage', value: '220V/1Ph/50Hz or 60Hz' }], applications: 'Split AC, window AC, portable AC' },
      { id: 'comp-2', categoryId: 'compressors', subCategoryId: 'scroll-compressors', name: 'Scroll Compressor', shortDesc: 'Scroll compressors for commercial applications.', description: 'Reliable scroll compressors for commercial air conditioning and heat pump applications.', specs: [{ label: 'Capacity', value: '3 - 15 HP' }, { label: 'Refrigerant', value: 'R410A / R32 / R407C' }], applications: 'Commercial AC, VRF systems, heat pumps' },
      { id: 'comp-3', categoryId: 'compressors', subCategoryId: 'reciprocating-compressors', name: 'Reciprocating Compressor', shortDesc: 'Reciprocating compressors for industrial refrigeration.', description: 'Heavy-duty reciprocating compressors for industrial refrigeration and cold storage applications.', specs: [{ label: 'Capacity', value: '2 - 30 HP' }, { label: 'Refrigerant', value: 'R22 / R134a / R404A' }], applications: 'Cold storage, industrial refrigeration, ice machines' },
    ],
  },
]

// Attach product-level FAQ seed. Rule: for every product that has an entry in the seed,
// the seed array becomes its faq (overriding any inline faq). Products absent from the
// seed keep their inline faq untouched (e.g. welding torches/rods hold their authored FAQs).
for (const cat of categories) {
  for (const p of cat.products) {
    const seeded = PRODUCT_FAQ_SEED[p.id]
    if (seeded) {
      p.faq = seeded
    }
  }
}

// Build-time assertion: every product listed in the seed must end up with >= 3 FAQs.
const SEED_IDS = Object.keys(PRODUCT_FAQ_SEED)
const byId = new Map<string, Product>()
for (const cat of categories) for (const p of cat.products) byId.set(p.id, p)
const missingInData: string[] = []
for (const id of SEED_IDS) {
  const p = byId.get(id)
  if (!p) missingInData.push(id)
}
const tooShort: string[] = []
for (const id of SEED_IDS) {
  const p = byId.get(id)
  if (p && p.published !== false && (!p.faq || p.faq.length < 3)) tooShort.push(id)
}
if (SEED_IDS.length !== 52) {
  throw new Error(`PRODUCT_FAQ_SEED count = ${SEED_IDS.length} (expected 52)`)
}
if (missingInData.length) {
  throw new Error(`FAQ seed ids missing from products data: ${missingInData.join(', ')}`)
}
if (tooShort.length) {
  throw new Error(`Seeded products with faq.length < 3: ${tooShort.join(', ')}`)
}
console.info(`[products] Seeded product-level FAQ for ${SEED_IDS.length} products (all >= 3 each)`)

// Solenoid Valves Comparison Table Data
export const solenoidValvesComparison = {
  title: 'Refrigeration Solenoid Valves',
  subtitle: '15 solenoid valve variants across 10 series, covering port sizes 1/4" to 2-1/8" (up to 60 mm for industrial models). Configurations include NC/NO, direct/servo-operated, piston and diaphragm structures.',
  headers: ['#', 'Product', 'Series', 'Structure', 'NO/NC', 'Opening', 'Connection', 'Port Range', 'Kv (m³/h)', 'MWP (bar)', 'Voltage', 'Models'],
  rows: [
    ['1', 'Standard Solenoid Valve (ODF, NC)', 'HVD', 'Piston', 'NC', 'Servo', 'Brazed (ODF)', '3/8"~1-5/8"', '0.8~25', '45', 'AC380/220V', '8'],
    ['2', 'High Flow Solenoid Valve, Flanged ODF', 'HVP', 'Piston', 'NC', 'Servo', 'ODF (flanged)', '1-1/8"~2-1/8"', '10~28', '45', 'AC380/220V', '4'],
    ['3', 'Clamping Type Solenoid Valve, Small Port', 'HV-S', 'Diaphragm', 'NC', 'Servo', 'SAE/ODF', '1/4"~3/8"', '0.2~0.27', '45', 'AC380/220/110/24V, DC12V', '4'],
    ['4', 'Clamping Type Solenoid Valve, Large Port', 'HV-L', 'Diaphragm', 'NC', 'Servo', 'SAE/ODF', '3/8"~1-1/8"', '0.8~10', '45', 'AC380/220/110/24V, DC12V', '14'],
    ['5', 'IP65 Sealed Solenoid Valve, Direct Operated', 'SV-D', 'Diaphragm', 'NC', 'Direct', 'SAE/ODF', '1/4"~3/8"', '0.2~0.27', '45', 'AC380/220/110/24V, DC12V', '4'],
    ['6', 'IP65 Sealed Solenoid Valve, Servo Operated', 'SV-S', 'Diaphragm', 'NC', 'Servo', 'SAE/ODF', '3/8"~7/8"', '0.8~5.7', '45', 'AC380/220/110/24V, DC12V', '9'],
    ['7', 'Low Power Solenoid Valve 8W, Direct Operated', '10-D', 'Diaphragm', 'NC', 'Direct', 'SAE/ODF', '1/4"~3/8"', '0.2~0.27', '45', 'AC380/220/110/24V, DC12V', '4'],
    ['8', 'Low Power Solenoid Valve 8W, Servo Operated', '10-S', 'Diaphragm', 'NC', 'Servo', 'SAE/ODF', '3/8"~3/4"', '0.8~2.6', '45', 'AC380/220/110/24V, DC12V', '8'],
    ['9', 'Normally Open Solenoid Valve, Small Port', 'HVK-S', 'Diaphragm', 'NO', 'Servo', 'SAE/ODF', '1/4"~3/8"', '0.2~0.8', '45', 'AC380/220/110/24V, DC12V', '6'],
    ['10', 'Normally Open Solenoid Valve, Large Port', 'HVK-L', 'Diaphragm', 'NO', 'Servo', 'SAE/ODF', '1/2"~1-1/8"', '0.8~10', '45', 'AC380/220/110/24V, DC12V', '12'],
    ['11', 'Compressor Unloading Solenoid Valve, Flanged', 'HV-U(F)', 'Piston', 'NC', 'Direct', 'Flanged', 'Flange mount', '0.27', '45', 'AC220V', '1'],
    ['12', 'Compressor Unloading Solenoid Valve, ODF', 'HV-U(O)', 'Piston', 'NC', 'Direct', 'Brazed (ODF)', '3/8"', '0.2', '45', 'AC220V', '1'],
    ['13', 'Hot Gas Defrost Solenoid Valve, 3-Way', 'HVS(R)', 'Piston (3-way)', 'NC', 'Servo (3-way)', 'Special', '22~42 mm', '7.1~20.2', '30', 'AC220V', '4'],
    ['14', 'High Flow Piston Solenoid Valve, ODF', 'HVDF', 'Piston', 'NC', 'Servo', 'Brazed (ODF)', '28.2~59.3 mm', '10~28', '45', 'AC380/220V', '5'],
    ['15', 'High Flow Piston Solenoid Valve, Flanged', 'HVPF', 'Piston', 'NC', 'Servo', 'ODF (flanged)', '35~60.3 mm', '10~30', '45', 'AC380/220V', '5'],
  ],
};

// Filter Driers Comparison Table Data
export const filterDriersComparison = {
  title: 'Refrigeration Filter Driers',
  subtitle: '5 filter drier variants across 2 series (BFK bidirectional, DFS unidirectional), covering port sizes 1/4" to 2-5/8". Configurations include solid core and replaceable core, SAE flare and brazed ODF connections.',
  headers: ['#', 'Product', 'Series', 'Core Type', 'Filter Media', 'Flow', 'Connection', 'Port Size', 'MWP (bar)', 'Temp Range', 'Models'],
  // Widen Filter Media (~2x), keep Series/Port Size/Connection on a single line.
  colConfig: {
    2: { nowrap: true },
    4: { minWidthClass: 'min-w-[8rem]' },
    6: { nowrap: true },
    7: { minWidthClass: 'min-w-[10.4rem]', nowrap: true },
  },
  rows: [
    ['1', 'Bidirectional Filter Drier, SAE Flare', 'BFK', 'Solid Core', '80% Mol. Sieve\n+ 20% Alumina', 'Bidirectional', 'SAE Flare', '3/8"~3/4"', '45', '−40~+120°C', '10'],
    ['2', 'Bidirectional Filter Drier, Brazed ODF', 'BFK', 'Solid Core', '80% Mol. Sieve\n+ 20% Alumina', 'Bidirectional', 'Brazed ODF', '3/8"~1-1/8"', '45', '−40~+120°C', '12'],
    ['3', 'Unidirectional Filter Drier, SAE Flare', 'DFS', 'Solid Core', '100% 3A Mol. Sieve', 'Unidirectional', 'SAE Flare', '1/4"~3/4"', '45', '−40~+120°C', '13'],
    ['4', 'Unidirectional Filter Drier, Brazed ODF', 'DFS', 'Solid Core', '100% 3A Mol. Sieve', 'Unidirectional', 'Brazed ODF', '1/4"~1-1/8"', '45', '−40~+120°C', '15'],
    ['5', 'Replaceable Core Filter Drier, Brazed ODF', 'DFS-R', 'Replaceable', '100% 3A Mol. Sieve', 'Unidirectional', 'Brazed ODF', '5/8"~2-5/8"', '42', '−35~+70°C', '19'],
  ],
};

// Ball Valves Comparison Table Data
export const ballValvesComparison = {
  title: 'Refrigeration Ball Valves',
  subtitle: 'Five ball valve series for refrigeration and HVAC systems — from standard manual ODF valves to 120 bar CO₂-rated and electrically actuated models.',
  headers: ['#', 'Product', 'Series', 'Drive', 'Bore', 'Connection', 'Port Range', 'Kv (m³/h)', 'MWP (bar)', 'Refrigerant', 'Temp Range', 'Models'],
  rows: [
    ['1', 'Electric Ball Valve (Full Bore)', 'DQF', 'Electric', 'Full', 'Brazed (ODF)', '3/8"~3-1/8"', '5.7~200', '45', 'HCFC, HFC', '−40~+120°C', '11'],
    ['2', 'Manual Ball Valve (Full Bore)', 'HBC', 'Manual', 'Full', 'Brazed (ODF)', '1/4"~3-1/8"', '2~700', '45', 'HCFC, HFC', '−40~+120°C', '16'],
    ['3', 'Manual Ball Valve (Reduced Bore)', 'QFT', 'Manual', 'Reduced', 'Brazed (ODF)', '1/4"~2-1/8"', 'N/A', '45', 'R22, R134a, R404A, R407C, R410A', '−40~+120°C', '10'],
    ['4', 'CO₂ Ball Valve (Full Bore)', 'QF-CO2', 'Manual', 'Full', 'Brazed (ODF)', '1/2"~2-1/8"', '10~200', '120', 'CO₂ (R744)', '−50~+150°C', '8'],
    ['5', 'Threaded Ball Valve (NPT)', 'GFM-S', 'Manual', 'N/A', 'NPT Threaded', 'NPT 1/4~1', 'N/A', '120', 'R22, R134a, R404A, R407C, R410A', '−40~+120°C', '5'],
  ],
  colConfig: { 6: { minWidthClass: 'min-w-[7rem]', nowrap: true } },
};

// Brazing Torches Comparison Table Data
export const brazingTorchesComparison = {
  title: 'Brazing Torch Series Comparison',
  subtitle: 'Six brazing torch options compared by torch type, ignition, pipe capacity, hose length, nozzle material, and key advantage.',
  headers: ['#', 'Product', 'Model', 'Torch Type', 'Ignition', 'Max Pipe', 'Hose Length', 'Nozzle Material', 'Key Advantage'],
  rows: [
    ['1', 'Heavy-Duty Hose Torch', 'JC-3', 'Hose', 'Piezo Auto', '≤40mm', '150cm', 'Brass', 'Largest pipe capacity, brass nozzle'],
    ['2', 'Direct-Mount Torch (360° Swivel)', 'T-A', 'Direct-Mount', 'Piezo Auto', '≤12mm', 'N/A', 'Stainless Steel', '360° swivel tip, ultra-compact'],
    ['3', 'Direct-Mount Torch (Manual)', 'T-B', 'Direct-Mount', 'Manual', '≤12mm', 'N/A', 'Stainless Steel', 'Budget-friendly, manual ignition'],
    ['4', 'Direct-Mount Dual-Head Torch', 'T-2B', 'Direct-Mount Dual', 'Piezo Auto', '≤35mm', 'N/A', 'Stainless Steel', 'Wide flame, dual-head direct-mount'],
    ['5', 'Hose Torch with Valve', 'T-CA-FB', 'Hose', 'Piezo Auto', '≤28mm', '150cm', 'Stainless Steel', 'On-torch valve, single-head hose'],
    ['6', 'Hose Torch Dual Head', 'T-C2A-2F', 'Hose Dual', 'Piezo Auto', '≤35mm', '150cm', 'Stainless Steel', 'Hose + valve + dual-head combo'],
  ],
};

export const brazingRodsComparison = {
  title: 'Brazing Rod Series Comparison',
  subtitle: 'Three phosphorus-copper brazing rod options compared by rod form, cross-section, length, silver content, melting range, and key advantage.',
  headers: ['#', 'Product', 'Model', 'Rod Form', 'Cross-section', 'Length', 'Ag%', 'P%', 'Solidus', 'Liquidus', 'Brazing Temp', 'Key Advantage'],
  rows: [
    ['1', 'Round Brazing Rod', 'JINCOOL-R2.5', 'Round', 'φ2.5mm', '500mm', '0%', '6.8–7.5%', '710°C', '793°C', '790–850°C', 'Standard round, smooth feed'],
    ['2', 'Flat Brazing Rod', 'JINCOOL-F1.3', 'Flat', '1.3×3.2mm', '400mm', '0%', '6.8–7.5%', '710°C', '793°C', '790–850°C', 'Flat form, controlled flow'],
    ['3', 'Flat Brazing Rod Pro', 'JINCOOL-F1.3-Pro', 'Flat (Pro)', '1.3×3.2mm', '450mm', '0%', '6.8–7.5%', '710°C', '793°C', '790–850°C', 'Extended length, fewer rod changes'],
  ],
};

export const safetyValvesComparison = {
  title: 'Refrigeration Safety Valve Series Comparison',
  subtitle: 'Five safety valve series for refrigeration and HVAC systems — 19 models in all. Inline and angle spring-loaded valves cover NPT, SAE flare and G-thread connections, while the two-outlet relief valve protects larger vessels with twin discharge ports.',
  headers: ['#', 'Product', 'Series', 'Configuration', 'Connection', 'DN Range', 'Set Pressure (MPa)', 'MWP (bar)', 'Refrigerant', 'Temp Range', 'Models'],
  headerWidthOverrides: { Configuration: 17, 'DN Range': 12, 'Set Pressure (MPa)': 11, 'MWP (bar)': 9 },
  rows: [
    ['1', 'NPT/NPT Safety Valve', 'FS', 'Inline', 'NPT Inlet, NPT Outlet', 'DN20~DN25', '2.0~3.4', '—', 'CFC, HCFC, HFC', '−50~150°C', '2'],
    ['2', 'NPT/SAE Safety Valve', 'FS', 'Inline', 'NPT Inlet, SAE Flare Outlet', 'DN8~DN15', '2.0~3.4', '—', 'CFC, HCFC, HFC', '−50~150°C', '4'],
    ['3', 'Angle SAE Safety Valve', 'FL', 'Angle (90°)', 'NPT Inlet, SAE Flare Outlet', 'DN8~DN15', '2.0~3.4', '—', 'CFC, HCFC, HFC', '−50~150°C', '5'],
    ['4', 'Angle G-Thread Safety Valve', 'FL', 'Angle (90°)', 'NPT Inlet, G-Thread Outlet', 'DN10~DN15', '2.0~3.4', '—', 'CFC, HCFC, HFC', '−50~150°C', '2'],
    ['5', 'Dual Outlet Relief Valve', 'HS-2F', 'One Inlet, Twin Outlets', 'NPT Inlet, Twin NPT Outlets', 'DN8~DN32', '—', '42', 'R22, R134a, R410A, R507A, R448A, R449A, R404A', '−40~150°C', '6'],
  ],
};

export const checkValvesComparison = {
  title: 'Refrigeration Check Valves',
  subtitle: 'Four check valve series with 27 models for refrigeration and HVAC systems — from serviceable SAE flare inline valves to space-saving right-angle and ultra-low-cracking-pressure copper diaphragm types.',
  headers: ['#', 'Product', 'Series', 'Structure', 'Connection', 'Size Range', 'Cracking Pressure', 'Kv (m³/h)', 'MWP (bar)', 'Refrigerant', 'Medium Temp', 'Models'],
  rows: [
    ['1', 'Inline Check Valve (SAE Flare)', 'CV', 'Inline, spring-loaded', 'SAE Flare', '1/4"~3/4"', 'Not listed', '0.56~5.5', '46', 'HCFC, HFC', '−50~+140°C', '5'],
    ['2', 'Inline Check Valve (Brazed ODF)', 'CV', 'Inline, spring-loaded', 'Brazed (ODF)', '1/4"~7/8"', 'Not listed', '0.56~8.5', '46', 'HCFC, HFC', '−50~+140°C', '6'],
    ['3', 'Right-Angle Check Valve', 'CVR / CVRH', '90° angle, spring-loaded', 'Brazed (ODF)', '7/8"~1-5/8"', '0.3 (CVRH)', '8.5~30', '46', 'HCFC, HFC', '−50~+140°C', '4'],
    ['4', 'Diaphragm Check Valve', 'CVS', 'Magnetic diaphragm', 'Brazed (ODF)', 'Φ6.4~Φ79.5 mm', '0.02 bar', '0.49~67.8', '45', 'HFC, HCFC', '−40~+130°C', '12'],
  ],
};

export const stopValvesComparison = {
  title: 'Refrigeration Stop Valves',
  subtitle: 'Five stop valve series with 23 models for refrigeration and HVAC systems — from twin-diaphragm manual stop valves with SAE flare or brazed ODF connections, to 90° angle valves for receiver, oil-separator and control-line service, rated up to 45 bar and −40 to 150 °C.',
  headers: ['#', 'Product', 'Series', 'Structure', 'Connection', 'Size Range', 'Min. Bore', 'Kv (m³/h)', 'MWP (bar)', 'Medium Temp Range', 'Models'],
  // Keep Series / Min. Bore / Medium Temp Range content on a single line (widen as needed).
  colConfig: {
    2: { nowrap: true },
    6: { minWidthClass: 'min-w-[8.5rem]', nowrap: true },
    9: { minWidthClass: 'min-w-[9rem]', nowrap: true },
  },
  rows: [
    ['1', 'Twin-Diaphragm Stop Valve — SAE Flare', 'KM', 'Diaphragm, straight', 'SAE Flare', '1/4"–3/4"', '—', '0.28–3.65', '30', '−25–+100 °C', '5'],
    ['2', 'Twin-Diaphragm Stop Valve — ODF Brazed', 'KM', 'Diaphragm, straight', 'ODF Brazed', '1/4"–7/8"', '—', '0.28–3.65', '30', '−25–+100 °C', '6'],
    ['3', '90° Angle Stop Valve — SAE × NPT', 'HS-L', '90° angle', 'SAE × NPT', '1/4"–3/4"', 'ø4.8–ø11.5 mm', '0.4–3.5', '45', '−40–+150 °C', '6'],
    ['4', 'Forged-Brass Oil-Line Angle Stop Valve — SAE Flare', 'HS-OL', '90° angle, oil-line', 'SAE Flare', '1/4"–3/8"', 'ø4.8–ø5.5 mm', '0.4–0.5', '45', '−40–+150 °C', '3'],
    ['5', 'Reduced-Bore Angle Stop Valve — SAE Flare', 'HS-OL-W', '90° angle, reduced-bore', 'SAE Flare', '1/4"–3/8"', 'ø3.5–ø5.5 mm', '0.3–0.5', '45', '−40–+150 °C', '3'],
  ],
};

export const oilFilledGaugesComparison = {
  title: 'Refrigeration Oil-Filled Pressure Gauges',
  subtitle: 'Three oil-filled, vibration-damped refrigeration pressure gauges in 2.5" stainless flanged cases (1/4 SAE, Class 1.6). The range covers a multi-refrigerant standard gauge, an R410A high-pressure high-precision model and a −40 °C low-temperature freezer gauge, spanning −40 °C to +120 °C across R22, R134a, R404A, R407C and R410A.',
  headers: ['#', 'Product', 'Series', 'Refrigerant', 'Temp Range', 'Dial', 'Connection', 'Accuracy', 'Structure', 'Models'],
  colConfig: {
    2: { nowrap: true },
    4: { minWidthClass: 'min-w-[8rem]', nowrap: true },
    5: { nowrap: true },
  },
  rows: [
    ['1', 'Multi-Refrigerant Oil-Filled Pressure Gauge', '242# (Y63)', 'R22, R134a, R404A, R407C', '−5 °C ~ +120 °C', '2.5 in (Φ63.5)', '1/4 SAE', 'Class 1.6', 'Axial flanged, oil-filled', '1'],
    ['2', 'R410A Oil-Filled Pressure Gauge', '128# (ZY63)', 'R410A', '−40 °C ~ +120 °C', '2.5 in (Φ63.5)', '1/4 SAE', 'Class 1.6', 'Axial flanged, oil-filled', '1'],
    ['3', 'Low-Temperature Oil-Filled Pressure Gauge', '191# (ZY63)', 'R22, R134a, R404A, R407C', '−40 °C ~ +120 °C', '2.5 in (Φ63.5)', '1/4 SAE', 'Class 1.6', 'Axial flanged, oil-filled', '1'],
  ],
};

// Category Landing Page Content
export interface CategoryLandingContent {
  categoryId: string;
  subCategoryId?: string;
  overviewId?: string;
  metaTitle?: string;
  metaDescription?: string;
  h1: string;
  introduction: string;
  howToChoose: { title: string; content: string }[];
  faq: { question: string; answer: string }[];
  relatedCategories: { name: string; slug: string }[];
}

export const categoryLandingContent: CategoryLandingContent[] = [
  {
    categoryId: 'valves',
    subCategoryId: 'solenoid-valves',
    h1: 'Refrigeration Solenoid Valves for HVAC & Refrigeration — Types & Selection Guide',
    introduction: `Refrigeration solenoid valves are electrically actuated shut-off valves used to control the flow of refrigerant in air conditioning, cold storage, commercial refrigeration, and heat pump systems. They serve as the on/off control point in liquid lines, hot gas defrost circuits, compressor unloading systems, and pump-down configurations. HVACR NET supplies 15 solenoid valve variants across 10 series from Ningbo, China's HVAC/R manufacturing hub — covering port sizes from 1/4" to 2-1/8" (up to 60 mm for industrial models), with configurations including NC/NO, direct/servo-operated, piston and diaphragm structures, and brazed ODF, SAE flare, and flanged connections. All valves are 100% leak-tested before shipment. We supply contractors, wholesalers, and service companies worldwide with MOQ starting from 1 piece, competitive pricing, and ready stock on popular models.`,
    howToChoose: [
      { title: 'Direct Operated vs Servo (Pilot) Operated', content: 'Direct operated valves open at zero pressure differential and are ideal for small ports (1/4"–3/8") and low-pressure applications. Servo-operated valves use system pressure to assist opening, offering higher flow capacity (Kv) for larger ports (3/8"–2-1/8"). Choose direct operated for tight shutoff at low pressure; choose servo for larger lines and higher Cv requirements.' },
      { title: 'Piston vs Diaphragm Structure', content: 'Piston-type solenoid valves (HVD, HVP, HVDF series) handle higher pressures (MWP 45 bar) and larger port sizes, making them suitable for industrial refrigeration and heat pump systems. Diaphragm-type valves (HV-S, HV-L, SV-D, SV-S series) are compact, cost-effective, and ideal for commercial refrigeration and residential AC systems with moderate pressure requirements.' },
      { title: 'NC (Normally Closed) vs NO (Normally Open)', content: 'NC valves are the default choice for most applications — they close when de-energized, preventing refrigerant flow. NO valves (HVK-S, HVK-L series) remain open when de-energized and are used for hot gas bypass, compressor cooling, or ventilation circuits that must remain open during power failure.' },
      { title: 'Connection Type: ODF vs Flare vs Flanged', content: 'Brazed ODF connections provide the most reliable, leak-free seal for permanent installations. SAE flare connections allow for serviceable joints that can be disconnected for maintenance. Flanged connections (HVP, HV-U(F) series) are used for large-port industrial valves where field serviceability is required.' },
      { title: 'Voltage & Coil Protection', content: 'Standard coils operate at AC220V or AC380V for industrial applications. Multi-voltage coils (AC380/220/110/24V, DC12V) offer flexibility for global installations. For outdoor or high-humidity environments, choose IP65-sealed models (SV-D, SV-S series) or low-power 8W coils that generate less heat.' },
    ],
    faq: [
      { question: 'Which solenoid valve is best for heat pump defrost?', answer: 'The HVS(R) 3-way hot gas defrost solenoid valve is specifically designed for heat pump defrost cycles. It reverses refrigerant flow to melt ice on the outdoor coil. For standard defrost on/off control, the HVD or HVDF piston-type valves are also suitable due to their high MWP (45 bar) and large port capacity.' },
      { question: 'Can I use a 24V DC solenoid valve on a 220V AC system?', answer: 'No. Solenoid valves are designed for specific voltage ratings. Using the wrong voltage will either fail to open the valve (under-voltage) or burn out the coil (over-voltage). Our multi-voltage coils (AC380/220/110/24V, DC12V) can handle multiple voltages, but you must select the correct tap setting.' },
      { question: 'What is the difference between Kv and Cv?', answer: 'Kv is the flow coefficient in metric units (m³/h), while Cv is in imperial units (US gal/min). Kv ≈ 0.865 × Cv. Our comparison table uses Kv values. For example, a valve with Kv = 10 m³/h has approximately Cv = 11.6.' },
      { question: 'Do you have solenoid valves for CO₂ (R744) systems?', answer: 'Standard solenoid valves are rated for HCFC/HFC refrigerants at MWP 45 bar. CO₂ systems operate at much higher pressures (up to 120 bar). For CO₂ applications, we recommend our high-pressure piston valves or custom-configured models. Contact us with your specific requirements.' },
      { question: 'What is the minimum order quantity (MOQ)?', answer: 'MOQ starts from 1 piece for sample orders. We welcome trial orders for quality evaluation before committing to larger quantities. Bulk orders receive volume discounts. Ready stock is available on popular models (HVD, HV-S, SV-S series) for fast dispatch from Ningbo.' },
    ],
    relatedCategories: [
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Filter Driers', slug: 'filter-driers' },
      { name: 'Sight Glasses', slug: 'sight-glasses' },
    ],
  },
  {
    categoryId: 'valves',
    subCategoryId: 'ball-valves',
    h1: 'Refrigeration Ball Valves for HVAC & Refrigeration — Types & Selection Guide',
    introduction: `Refrigeration ball valves are manual or electrically actuated quarter-turn valves used for isolation, flow control, and system service access in HVAC and refrigeration piping systems. They provide reliable shut-off for refrigerant lines, liquid receivers, and service ports. HVACR NET supplies 5 ball valve series from Ningbo, China — including standard manual ODF valves (HBC, QFT), full-bore electric actuated valves (DQF), high-pressure CO₂-rated valves (QF-CO2, 120 bar), and NPT threaded models (GFM-S). Port sizes range from 1/4" to 3-1/8", with full-bore designs for minimal pressure drop and reduced-bore models for cost-effective installations. All valves are forged from high-grade brass, 100% leak-tested, and compatible with R22, R134a, R404A, R407C, R410A, and CO₂ refrigerants. MOQ from 1 piece, ready stock on popular models.`,
    howToChoose: [
      { title: 'Manual vs Electric Actuation', content: 'Manual ball valves (HBC, QFT, QF-CO2, GFM-S) are the standard choice for isolation and service access — simple, reliable, and cost-effective. Electric ball valves (DQF series) are used for automated flow control, remote operation, or integration with building management systems. Choose electric when you need programmable or remote-controlled operation.' },
      { title: 'Full Bore vs Reduced Bore', content: 'Full-bore valves (DQF, HBC, QF-CO2) have an internal diameter matching the pipe size, minimizing pressure drop — essential for liquid lines, suction lines, and systems where flow capacity is critical. Reduced-bore valves (QFT) are more compact and economical, suitable for service ports, gauge connections, and applications where some pressure drop is acceptable.' },
      { title: 'Standard vs CO₂-Rated Pressure', content: 'Standard ball valves (DQF, HBC, QFT, GFM-S) are rated at MWP 45 bar, suitable for HCFC/HFC refrigerant systems (R22, R134a, R404A, R410A). CO₂ ball valves (QF-CO2) are rated at 120 bar and operate from −50°C to +150°C, designed specifically for transcritical and subcritical CO₂ (R744) systems. Never use standard valves in CO₂ service.' },
      { title: 'Brazed ODF vs NPT Threaded', content: 'Brazed ODF connections (DQF, HBC, QFT, QF-CO2) provide permanent, leak-free joints for copper piping systems — the standard for refrigeration installations. NPT threaded connections (GFM-S) are used for steel piping, service ports, or applications where disassembly is required. Choose brazed for permanent installations; choose threaded for serviceable connections.' },
    ],
    faq: [
      { question: 'Can I use a standard ball valve in a CO₂ (R744) system?', answer: 'No. CO₂ systems operate at pressures up to 120 bar, far exceeding the 45 bar rating of standard ball valves. Using standard valves in CO₂ service creates a serious safety hazard. Use only QF-CO2 series valves rated for 120 bar and −50°C to +150°C.' },
      { question: 'What is the difference between full-bore and reduced-bore ball valves?', answer: 'Full-bore valves have an internal diameter matching the pipe size, minimizing pressure drop — ideal for liquid lines and suction lines. Reduced-bore valves have a smaller internal passage, which creates some pressure drop but is more compact and economical. Use full-bore for critical flow paths; reduced-bore is fine for service ports and isolation.' },
      { question: 'Do you offer electric actuated ball valves?', answer: 'Yes, the DQF series offers full-bore electric ball valves with brazed ODF connections, port sizes 3/8" to 3-1/8", Kv up to 200 m³/h, and MWP 45 bar. They are suitable for automated flow control and BMS integration. Contact us for voltage and control signal options.' },
      { question: 'What refrigerants are compatible with your ball valves?', answer: 'Standard ball valves (DQF, HBC, QFT, GFM-S) are compatible with R22, R134a, R404A, R407C, R410A, and other HCFC/HFC refrigerants. The QF-CO2 series is specifically designed for CO₂ (R744) systems. All valves use PTFE seats and seals compatible with common refrigerants and POE oils.' },
      { question: 'What is the MOQ and lead time?', answer: 'MOQ starts from 1 piece. Ready stock is available on popular models (HBC, QFT) for fast dispatch from Ningbo. Custom configurations or large orders typically ship within 7–15 days. We support mixed container orders across multiple product categories.' },
    ],
    relatedCategories: [
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
      { name: 'Filter Driers', slug: 'filter-driers' },
      { name: 'Sight Glasses', slug: 'sight-glasses' },
    ],
  },
  {
    categoryId: 'valves',
    subCategoryId: 'stop-valves',
    metaTitle: 'Refrigeration Stop Valves | 5 Series & Selection Guide',
    metaDescription: 'Compare 5 stop valve series — twin-diaphragm SAE flare & ODF brazed, 90° angle SAE×NPT, oil-line angle, reduced-bore angle. Select by connection, Kv, MWP.',
    h1: 'Refrigeration Stop Valves',
    introduction: 'Five stop valve series with 23 models for refrigeration and HVAC systems — from twin-diaphragm manual stop valves with SAE flare or brazed ODF connections, to 90° angle valves for receiver, oil-separator and control-line service, rated up to 45 bar and −40 to 150 °C.',
    howToChoose: [],
    faq: [],
    relatedCategories: [
      { name: 'Sight Glasses', slug: 'sight-glasses' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
    ],
  },
  {
    categoryId: 'pressure-gauges',
    subCategoryId: 'oil-filled-refrigeration-pressure-gauges',
    metaTitle: 'Refrigeration Oil-Filled Gauges | Types & Selection Guide',
    metaDescription: 'Compare 3 oil-filled refrigeration gauges — standard multi-gas, R410A high-pressure, −40°C freezer. Select by refrigerant and temperature range.',
    h1: 'Refrigeration Oil-Filled Pressure Gauges',
    introduction: 'Three oil-filled, vibration-damped refrigeration pressure gauges in 2.5" stainless flanged cases (1/4 SAE, Class 1.6). The range covers a multi-refrigerant standard gauge, an R410A high-pressure high-precision model and a −40 °C low-temperature freezer gauge, spanning −40 °C to +120 °C across R22, R134a, R404A, R407C and R410A.',
    howToChoose: [],
    faq: [],
    relatedCategories: [],
  },
  {
    categoryId: 'filter-driers',
    h1: 'HVAC & Refrigeration Filter Driers — Types & Selection Guide',
    introduction: `Refrigeration filter driers protect HVAC and refrigeration systems from moisture, acid, and solid contaminants that can damage compressors, expansion valves, and other components. They contain molecular sieve and activated alumina to adsorb water and neutralize acid, while their filter element captures particles and debris. HVACR NET supplies 5 filter drier variants across 2 series from Ningbo, China — BFK bidirectional (10 models) and DFS unidirectional (13 models in solid core, plus 19 replaceable-core models in DFS-R series). Port sizes range from 1/4" to 2-5/8", with SAE flare and brazed ODF connections. All filter driers are built with high-capacity molecular sieve for effective moisture removal and are compatible with R22, R134a, R404A, R410A, and other common refrigerants. MOQ from 1 piece, ready stock on popular sizes.`,
    howToChoose: [
      { title: 'Bidirectional vs Unidirectional', content: 'Bidirectional filter driers (BFK series) can be installed in either flow direction, making them versatile for heat pump systems where refrigerant flow reverses between heating and cooling modes. Unidirectional filter driers (DFS series) are optimized for one-way flow, offering higher moisture removal capacity in a more compact body. Use bidirectional for heat pumps; use unidirectional for cooling-only systems.' },
      { title: 'Solid Core vs Replaceable Core', content: 'Solid core filter driers (BFK, DFS) contain a fixed desiccant core that is replaced as a unit when saturated — simple, reliable, and cost-effective for most applications. Replaceable core filter driers (DFS-R series) allow the desiccant cartridge to be swapped without cutting the shell, reducing maintenance time and waste for large commercial systems. Choose solid core for standard installations; choose replaceable core for large systems where service cost matters.' },
      { title: 'SAE Flare vs Brazed ODF Connection', content: 'SAE flare connections (BFK flare, DFS flare) allow for serviceable joints that can be disconnected for filter replacement — suitable for small systems and field service. Brazed ODF connections (BFK ODF, DFS ODF) provide permanent, leak-free joints for copper piping — the standard for production installations and systems where vibration resistance is critical.' },
      { title: 'Molecular Sieve vs Activated Alumina', content: 'Our BFK series uses a blend of 80% molecular sieve + 20% activated alumina, providing both moisture adsorption and acid neutralization — ideal for systems with mixed contaminants. Our DFS series uses 100% 3A molecular sieve, optimized for maximum moisture removal in systems where acid is not a primary concern. Choose the blend for burnout cleanup; choose pure molecular sieve for standard moisture protection.' },
    ],
    faq: [
      { question: 'Can bidirectional filter driers be installed backwards?', answer: 'Yes, BFK bidirectional filter driers are designed to work in either flow direction. They are specifically intended for heat pump systems where refrigerant flow reverses between heating and cooling modes. The internal structure ensures effective filtration regardless of flow direction.' },
      { question: 'How do I know when to replace a filter drier?', answer: 'Replace the filter drier when: (1) the sight glass shows moisture (color change from green to yellow), (2) system superheat or subcooling is abnormal, (3) the compressor shows signs of acid (burned windings), or (4) as preventive maintenance during compressor replacement. In general, replace every 2–3 years or at each compressor changeout.' },
      { question: 'What is the difference between 3A and 4A molecular sieve?', answer: '3A molecular sieve has a 3-angstrom pore size, which adsorbs water molecules but excludes larger refrigerant molecules — ideal for refrigeration systems to prevent refrigerant loss. 4A sieve has a 4-angstrom pore and can adsorb both water and some refrigerants. We use 3A sieve in our DFS series to ensure no refrigerant is trapped.' },
      { question: 'Can I use a unidirectional filter drier in a heat pump?', answer: 'Technically yes, but it is not recommended. Unidirectional driers (DFS) are optimized for one-way flow and may not filter effectively when flow reverses. For heat pump systems, use bidirectional driers (BFK series) which are designed to handle reverse flow without performance loss.' },
      { question: 'What port size filter drier do I need?', answer: 'Match the filter drier port size to the liquid line pipe size. For example, a 3/8" liquid line needs a 3/8" filter drier. Oversizing is acceptable (a 1/2" drier on a 3/8" line with reducers), but never undersize — this creates a pressure drop restriction. Our range covers 1/4" to 2-5/8" to match all common pipe sizes.' },
    ],
    relatedCategories: [
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Sight Glasses', slug: 'sight-glasses' },
    ],
  },
  {
    categoryId: 'valves',
    subCategoryId: 'sight-glasses',
    h1: 'Refrigeration Sight Glasses for HVAC & Refrigeration — Types & Selection Guide',
    introduction: `Refrigeration sight glasses are visual monitoring devices installed in HVAC and refrigeration systems to indicate refrigerant condition, moisture content, and flow status. Moisture indicator sight glasses (SGN series) mount on liquid lines to show moisture content (green = dry, yellow = wet) and refrigerant flow — helping technicians diagnose dehydration problems before they cause compressor damage. Oil level sight glasses (SGR series) mount on compressor crankcases or liquid receivers to show oil or liquid level. Choosing the wrong connection type or confusing an oil level sight glass with a moisture indicator can lead to incorrect installation and system failure. This guide covers 4 moisture indicator models (brazed ODF, SAE flare, SAE flare M/F, NPT threaded) and 1 oil level model (G thread), all rated at 45 bar with forged copper bar bodies and modified PTFE seals.`,
    howToChoose: [
      { title: 'Step 1: Choose Function — Moisture Indicator vs Oil Level', content: 'Moisture indicator sight glasses (SGN series) mount on the refrigerant liquid line and show moisture content (green = dry, yellow = wet) and refrigerant flow. Oil level sight glasses (SGR series) mount on the compressor crankcase or liquid receiver and show oil/liquid level only — they have no moisture indicator. These two types are NOT interchangeable.' },
      { title: 'Step 2: Choose Connection Type', content: 'Brazed ODF for permanent copper tube soldered installation; SAE flare (UNF threaded) for removable service connections with flare nuts; SAE flare M/F for direct tube-to-tube flare joints (one male, one female end); NPT threaded for steel pipe or container ports with tapered threads; G thread (BSPP) for oil level sight glasses on compressor crankcases.' },
      { title: 'Step 3: Choose Size', content: 'Match the sight glass port size to your liquid line outer diameter or connection port size. Moisture indicator sight glasses range from 1/4" to 1-1/8" (SGN series). Oil level sight glasses are typically 3/4" (SGR series). Oversizing is acceptable with reducers, but never undersize.' },
      { title: 'Step 4: Refrigerant Compatibility', content: 'All sight glasses are compatible with HCFC and HFC refrigerants (R22, R134a, R404A, R410A, etc.). Color indication: green = dry (safe), yellow = wet (moisture alert).' },
    ],
    faq: [
      { question: 'Which sight glass do I need — a moisture indicator for the liquid line or an oil level sight glass?', answer: 'Moisture indicator sight glasses (SGN series, brazed ODF or SAE flare) mount on the refrigerant liquid line and show moisture content (green = dry, yellow = wet) and refrigerant flow. Oil level sight glasses (SGR series) mount on the compressor crankcase or liquid receiver and show oil/liquid level only — they have no moisture indicator. Choose brazed ODF for permanent soldered installation, SAE flare for removable service connections, or M/F for direct tube-to-tube flare joints.' },
    ],
    relatedCategories: [
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Filter Driers', slug: 'filter-driers' },
    ],
  },
  {
    categoryId: 'valves',
    subCategoryId: 'thermal-expansion-valves',
    metaTitle: 'Refrigeration Thermostatic Expansion Valves | Types & Selection Guide',
    metaDescription: 'Compare 5 types of thermostatic expansion valves—heavy-duty, universal, replaceable orifice, bi-directional, and valve cores. Select by refrigerant, capacity, and connection type.',
    h1: 'Refrigeration Thermostatic Expansion Valves',
    introduction: `Five TXV series covering 0.18–52 TR for R22, R404A/R507, R134a, and R410A refrigerants. From heavy-duty industrial valves (TRF) to replaceable-orifice service valves (TF) and bi-directional heat pump valves (TQR). ODF solder and SAE flare connections, internal or external equalization.`,
    howToChoose: [],
    faq: [],
    relatedCategories: [
      { name: 'Sight Glasses', slug: 'sight-glasses' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
    ],
  },
  {
    categoryId: 'valves',
    subCategoryId: 'safety-valves',
    metaTitle: 'Refrigeration Safety Valves | Types & Selection Guide',
    metaDescription: 'Compare 5 types of refrigeration safety valves—inline NPT/SAE, angle SAE/G, and dual-outlet relief. Select by connection, DN size, and set pressure.',
    h1: 'Refrigeration Safety Valves',
    introduction: 'Five safety valve series for refrigeration and HVAC systems — 19 models in all. Inline and angle spring-loaded valves cover NPT, SAE flare and G-thread connections, while the two-outlet relief valve protects larger vessels with twin discharge ports.',
    howToChoose: [],
    faq: [],
    relatedCategories: [
      { name: 'Sight Glasses', slug: 'sight-glasses' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
    ],
  },
  {
    categoryId: 'valves',
    subCategoryId: 'check-valves',
    metaTitle: 'Refrigeration Check Valves | 4 Series & Selection Guide',
    metaDescription: 'Compare 4 check valve series—SAE flare inline, brazed ODF inline, right-angle, and diaphragm. Select by connection, pressure, cracking pressure, and Kv.',
    h1: 'Refrigeration Check Valves',
    introduction: 'Four check valve series with 27 models for refrigeration and HVAC systems — from serviceable SAE flare inline valves to space-saving right-angle and ultra-low-cracking-pressure copper diaphragm types.',
    howToChoose: [],
    faq: [],
    relatedCategories: [
      { name: 'Sight Glasses', slug: 'sight-glasses' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
    ],
  },
  {
    categoryId: 'tools',
    subCategoryId: 'welding-gas-equipment',
    overviewId: 'brazing-torches-overview',
    metaTitle: 'Brazing Torches for HVAC & Refrigeration | Types & Selection Guide',
    metaDescription: 'Compare 6 brazing torch types — propane, MAPP gas & blowtorch models. Hose, direct-mount & dual-head with piezo or manual ignition. Select by pipe size & fuel.',
    h1: 'Brazing Torches for HVAC & Refrigeration',
    introduction: 'Six brazing torch (gas torch / blowtorch) options for copper pipe and HVAC applications — from compact direct-mount propane torches to heavy-duty hose models, all compatible with MAPP/MAP-Pro/Propane via CGA 600 connection and rated to 1350°C.',
    howToChoose: [],
    faq: [],
    relatedCategories: [
      { name: 'Sight Glasses', slug: 'sight-glasses' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
    ],
  },
  {
    categoryId: 'tools',
    subCategoryId: 'welding-gas-equipment',
    overviewId: 'brazing-rods-overview',
    metaTitle: 'Brazing Rods for HVAC & Refrigeration | Types & Selection Guide',
    metaDescription: 'Compare 3 phosphorus-copper brazing rod types — round, flat, and flat-pro. Select by rod form, cross-section, and application. Self-fluxing on copper.',
    h1: 'Brazing Rods for HVAC & Refrigeration',
    introduction: 'Three phosphorus-copper brazing rod options for copper pipe and HVAC applications — from standard round rods to extended-length flat pro rods, all self-fluxing on copper-to-copper joints with no additional flux required. Brazing temperature range 790–850°C.',
    howToChoose: [],
    faq: [],
    relatedCategories: [
      { name: 'Sight Glasses', slug: 'sight-glasses' },
      { name: 'Ball Valves', slug: 'ball-valves' },
      { name: 'Solenoid Valves', slug: 'solenoid-valves' },
    ],
  },
];
