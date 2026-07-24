/** 판매 SKU 카탈로그 (34종) */
export const INITIAL_SKU_STOCK = {
  stockCompany: 1,
  stockPopup: 0,
  stockDisplay: 0,
}

export const PRODUCT_GROUP_META = [
  {
    groupKey: 'tin-100g',
    productGroupName: '틴케이스 100g',
    price: 9900,
    cost: 3500,
    groupSortOrder: 1,
    scents: [
      {
        scentName: '라벤더',
        scentSortOrder: 1,
        designs: [
          { skuCode: '30450', designName: '라벤더밭풍경' },
          { skuCode: '30501', designName: '라벤더밭의오후' },
          { skuCode: '30580', designName: '오붓한데이트' },
          { skuCode: '30581', designName: '마르세유여행' },
        ],
      },
      {
        scentName: '버베인',
        scentSortOrder: 2,
        designs: [
          { skuCode: '30454', designName: '서핑하는여인' },
          { skuCode: '30587', designName: '코르시카항구' },
          { skuCode: '30589', designName: '노란트럭아저씨' },
          { skuCode: '30591', designName: '구름위아기천사' },
        ],
      },
      {
        scentName: '로즈',
        scentSortOrder: 3,
        designs: [
          { skuCode: '30487', designName: '노란지붕위고양이' },
          { skuCode: '30488', designName: '고양이삼총사' },
          { skuCode: '30489', designName: '터키시앙고라' },
          { skuCode: '30493', designName: '웨스티도그' },
        ],
      },
      {
        scentName: '코튼플라워',
        scentSortOrder: 4,
        designs: [
          { skuCode: '30495', designName: '삐에로비눗방울' },
          { skuCode: '30508', designName: '르네상스상점' },
          { skuCode: '30567', designName: '페르시안고양이' },
          { skuCode: '30568', designName: '장난치는고양이' },
        ],
      },
      {
        scentName: '5월의장미',
        scentSortOrder: 5,
        designs: [
          { skuCode: '30475', designName: '베르사유마차' },
          { skuCode: '30477', designName: '파리의개선문' },
          { skuCode: '30521', designName: '세느강의아침' },
          { skuCode: '30524', designName: '노을지는에펠탑' },
        ],
      },
      {
        scentName: '에델바이스',
        scentSortOrder: 6,
        designs: [
          { skuCode: '30517', designName: '알프스의봄' },
          { skuCode: '30518', designName: '알프스강아지' },
          { skuCode: '30531', designName: '파리의여신무하2' },
          { skuCode: '30533', designName: '파리의여신무하' },
        ],
      },
    ],
  },
  {
    groupKey: 'tin-200g',
    productGroupName: '틴케이스 200g',
    price: 15900,
    cost: 4000,
    groupSortOrder: 2,
    scents: [
      {
        scentName: '라벤더',
        scentSortOrder: 1,
        designs: [{ skuCode: '32500', designName: '프로방스시골길' }],
      },
      {
        scentName: '코튼플라워',
        scentSortOrder: 2,
        designs: [
          { skuCode: '32503', designName: '산책하는모녀' },
          { skuCode: '32518', designName: '바구니속고양이' },
        ],
      },
      {
        scentName: '로즈',
        scentSortOrder: 3,
        designs: [
          { skuCode: '32506', designName: '여유로운오후' },
          { skuCode: '32522', designName: '언덕위강아지' },
        ],
      },
    ],
  },
  {
    groupKey: 'tin-large',
    productGroupName: '대형 틴케이스',
    price: 29900,
    cost: 10000,
    groupSortOrder: 3,
    scents: [
      {
        scentName: '향기',
        scentSortOrder: 1,
        designs: [
          { skuCode: '33493', designName: '웨스티도그' },
          { skuCode: '33520', designName: '여유로운오후' },
          { skuCode: '33524', designName: '노을지는에펠탑' },
          { skuCode: '33567', designName: '페르시안고양이' },
        ],
      },
    ],
  },
  {
    groupKey: 'cote-set',
    productGroupName: '코트다쥐르 set',
    price: 69000,
    cost: 26000,
    groupSortOrder: 4,
    scents: [
      {
        scentName: 'set',
        scentSortOrder: 1,
        designs: [{ skuCode: 'COTE001', designName: '코트다쥐르 set' }],
      },
    ],
  },
]

const GROUP_PRICE_BY_NAME = Object.fromEntries(
  PRODUCT_GROUP_META.map((g) => [g.productGroupName, g.price]),
)

/** 상품군 판매가 (카탈로그 기준) */
export function getCatalogGroupPrice(productGroupName) {
  return GROUP_PRICE_BY_NAME[productGroupName] ?? null
}

const SKU_CUSTOM_IMAGE_PATH = {
  COTE001: '/images/products/cote-set.jpg',
}

export function getSkuImagePath(skuCode) {
  if (SKU_CUSTOM_IMAGE_PATH[skuCode]) {
    return SKU_CUSTOM_IMAGE_PATH[skuCode]
  }
  return `/images/products/쿠팡_${skuCode}.jpg`
}

export function buildSkuDisplayName(skuCode, scentName, designName) {
  return `${skuCode}_${scentName}_${designName}`
}

export function buildInitialSkus() {
  const skus = []
  let sortOrder = 0

  for (const group of PRODUCT_GROUP_META) {
    for (const scent of group.scents) {
      for (const design of scent.designs) {
        const { skuCode, designName } = design
        const scentName = scent.scentName
        skus.push({
          id: skuCode,
          skuCode,
          productGroupName: group.productGroupName,
          scentName,
          designName,
          displayName: buildSkuDisplayName(skuCode, scentName, designName),
          imagePath: getSkuImagePath(skuCode),
          price: group.price,
          stockCompany: INITIAL_SKU_STOCK.stockCompany,
          stockPopup: INITIAL_SKU_STOCK.stockPopup,
          stockDisplay: INITIAL_SKU_STOCK.stockDisplay,
          totalStock: 1,
          soldCount: 0,
          totalSalesAmount: 0,
          isActive: true,
          sortOrder: sortOrder++,
          groupSortOrder: group.groupSortOrder,
          scentSortOrder: scent.scentSortOrder,
        })
      }
    }
  }

  return skus
}

/** skuCode·향·디자인명이 모두 있는 실제 SKU만 유효 */
export function isValidProductSku(sku) {
  const code = String(sku.skuCode || '').trim()
  const scent = String(sku.scentName || '').trim()
  const design = String(sku.designName || '').trim()
  return !!(code && scent && design)
}

export function filterValidSkus(skus) {
  return skus.filter(
    (sku) => sku.isActive !== false && isValidProductSku(sku) && isCatalogSku(sku),
  )
}

/** 판매 입력용 상품군 4종 카드 */
const GROUP_REP_SKU_CODE = {
  'tin-100g': '30450',
  'tin-200g': '32500',
  'tin-large': '33493',
  'cote-set': 'COTE001',
}

let catalogSkuCodeCache = null

export function getCatalogSkuCodes() {
  if (!catalogSkuCodeCache) {
    catalogSkuCodeCache = new Set(buildInitialSkus().map((s) => s.skuCode))
  }
  return catalogSkuCodeCache
}

export function isCatalogSku(sku) {
  const code = String(sku.skuCode || sku.id || '').trim()
  return code && getCatalogSkuCodes().has(code)
}

export function buildSaleProductGroups(skus = []) {
  const validSkus = filterValidSkus(skus)

  return PRODUCT_GROUP_META.map((meta) => {
    const groupSkus = validSkus.filter((s) => s.productGroupName === meta.productGroupName)
    const imagePath =
      groupSkus[0]?.imagePath || getSkuImagePath(GROUP_REP_SKU_CODE[meta.groupKey])

    return {
      groupKey: meta.groupKey,
      productGroupName: meta.productGroupName,
      displayName: meta.productGroupName,
      price: meta.price,
      imagePath,
      groupSortOrder: meta.groupSortOrder,
    }
  }).sort((a, b) => a.groupSortOrder - b.groupSortOrder)
}

export function getItemGroupKey(item) {
  if (item.groupKey) return item.groupKey
  const match = PRODUCT_GROUP_META.find((g) => g.productGroupName === item.productGroupName)
  return match?.groupKey || null
}

export function isGroupSaleItem(item) {
  return !!item.groupKey && !item.skuId && !item.productId
}

/** 판매 입력 accordion: 상품군 → 향 → SKU */
export function groupSkusForSalesAccordion(skus) {
  const active = filterValidSkus(skus)
  const groups = new Map()

  for (const sku of active) {
    if (!groups.has(sku.productGroupName)) {
      groups.set(sku.productGroupName, {
        productGroupName: sku.productGroupName,
        groupSortOrder: sku.groupSortOrder ?? 99,
        price: sku.price,
        scents: new Map(),
      })
    }
    const group = groups.get(sku.productGroupName)
    if (!group.scents.has(sku.scentName)) {
      group.scents.set(sku.scentName, {
        scentName: sku.scentName,
        scentSortOrder: sku.scentSortOrder ?? 99,
        skus: [],
      })
    }
    group.scents.get(sku.scentName).skus.push(sku)
  }

  return [...groups.values()]
    .sort((a, b) => a.groupSortOrder - b.groupSortOrder)
    .map((g) => ({
      productGroupName: g.productGroupName,
      groupSortOrder: g.groupSortOrder,
      price: g.price,
      scents: [...g.scents.values()]
        .sort((a, b) => a.scentSortOrder - b.scentSortOrder)
        .map((s) => ({
          scentName: s.scentName,
          skus: [...s.skus].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        })),
    }))
}

/** 재고 관리: 상품군 → 향 → SKU */
export function groupSkusForInventory(skus) {
  return groupSkusForSalesAccordion(skus)
}

export function sumSkuField(skus, field) {
  return skus.reduce((sum, sku) => sum + (sku[field] ?? 0), 0)
}

export function formatSaleItemLabel(item) {
  if (isGroupSaleItem(item) || (!item.skuCode && item.productGroupName)) {
    return item.productGroupName || item.displayName || '-'
  }
  const code = item.skuCode || item.skuId || '-'
  const scent = item.scentName || '-'
  const design = item.designName || '-'
  return `${code} / ${scent} / ${design}`
}
