'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "jp-taikyo-check",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "LAW_META": {
    "region": "JP",
    "jurisdiction": "JP",
    "taxYear": "2020-2026",
    "effectiveFrom": "2020-04-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "国土交通省 (MLIT)",
    "officialUrl": "https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000020.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Tokyo",
    "sources": [
      "MLIT Guidelines on Restoration to Original Condition (原状回復をめぐるトラブルとガイドライン, Revised Edition)",
      "Japan Civil Code Art. 621 (民法 第621条 — exclusion of ordinary wear & tear and aging)"
    ],
    "exclusions": [
      "Valid special lease clauses (特約) may override default guideline allocation",
      "Full wood flooring replacement follows building structural useful life rather than 6-year reference curve"
    ],
    "assumptions": [
      "Straight-line monthly useful-life depreciation with exact HALF_UP yen rounding and ¥1 residual value floor for tenant-caused damage on depreciable items",
      "Normal wear & tear (通常損耗・経年変化) results in ¥0 tenant liability; ¥0 quoted items always return ¥0"
    ]
  },
  "ruleSets": [
    {
      "id": "jp-mlit-2020-2026",
      "from": "2020-04-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "jp2020"
    }
  ],
  "format": {
    "currency": "JPY",
    "moneyDigits": 0,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "replacementCostJpy",
      "type": "integer",
      "min": "0",
      "max": "99999999",
      "default": "60000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "category",
      "type": "enum",
      "options": [
        "wallpaper",
        "cushion_floor",
        "flooring",
        "equipment_6y",
        "sink_5y",
        "fixture_15y",
        "tategu_0y",
        "cleaning"
      ],
      "default": "wallpaper",
      "privacy": "public",
      "required": true
    },
    {
      "id": "cause",
      "type": "enum",
      "options": [
        "tenant",
        "normal"
      ],
      "default": "tenant",
      "privacy": "public",
      "required": true
    },
    {
      "id": "occupancyMonths",
      "type": "integer",
      "min": "0",
      "max": "720",
      "default": "48",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "overrideLifeMonths",
      "type": "integer",
      "min": "0",
      "max": "600",
      "default": "0",
      "emptyValue": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": false
    }
  ],
  "params": {
    "jp2020": {
      "maxCostJpy": "99999999",
      "maxMonths": "720",
      "maxOverrideLifeMonths": "600",
      "residualFloorJpy": "1",
      "bpsScale": "10000",
      "categories": {
        "wallpaper": {
          "lifeMonths": "72",
          "mode": "depreciate"
        },
        "cushion_floor": {
          "lifeMonths": "72",
          "mode": "depreciate"
        },
        "flooring": {
          "lifeMonths": "72",
          "mode": "depreciate"
        },
        "equipment_6y": {
          "lifeMonths": "72",
          "mode": "depreciate"
        },
        "sink_5y": {
          "lifeMonths": "60",
          "mode": "depreciate"
        },
        "fixture_15y": {
          "lifeMonths": "180",
          "mode": "depreciate"
        },
        "tategu_0y": {
          "lifeMonths": "0",
          "mode": "fixed"
        },
        "cleaning": {
          "lifeMonths": "0",
          "mode": "cleaning"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "checkedCost",
      "op": "round.clamp",
      "args": [
        "$in.replacementCostJpy"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxCostJpy",
      "errorField": "replacementCostJpy"
    },
    {
      "id": "checkedOccupancy",
      "op": "round.clamp",
      "args": [
        "$in.occupancyMonths"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxMonths",
      "errorField": "occupancyMonths"
    },
    {
      "id": "checkedOverrideLife",
      "op": "round.clamp",
      "args": [
        "$in.overrideLifeMonths"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxOverrideLifeMonths",
      "errorField": "overrideLifeMonths"
    },
    {
      "id": "catLifeMonths",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.category"
      ],
      "field": "lifeMonths"
    },
    {
      "id": "catMode",
      "op": "lookup.exact",
      "args": [
        "$p.categories",
        "$in.category"
      ],
      "field": "mode"
    },
    {
      "id": "hasOverrideLife",
      "op": "logic.gt",
      "args": [
        "$n.checkedOverrideLife",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "notHasOverrideLife",
      "op": "logic.not",
      "args": [
        "$n.hasOverrideLife"
      ]
    },
    {
      "id": "effectiveLifeMonthsRaw",
      "op": "logic.if",
      "args": [
        "$n.hasOverrideLife",
        "$n.checkedOverrideLife",
        "$n.catLifeMonths"
      ]
    },
    {
      "id": "effectiveLifeMonthsInt",
      "op": "round.clamp",
      "args": [
        "$n.effectiveLifeMonthsRaw"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxOverrideLifeMonths"
    },
    {
      "id": "isQuoteZero",
      "op": "logic.eq",
      "args": [
        "$n.checkedCost",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "notIsQuoteZero",
      "op": "logic.not",
      "args": [
        "$n.isQuoteZero"
      ]
    },
    {
      "id": "isNormalWear",
      "op": "logic.eq",
      "args": [
        "$in.cause",
        {
          "literal": "normal"
        }
      ]
    },
    {
      "id": "notIsNormalWear",
      "op": "logic.not",
      "args": [
        "$n.isNormalWear"
      ]
    },
    {
      "id": "isCatCleaning",
      "op": "logic.eq",
      "args": [
        "$n.catMode",
        {
          "literal": "cleaning"
        }
      ]
    },
    {
      "id": "isCatFixed",
      "op": "logic.eq",
      "args": [
        "$n.catMode",
        {
          "literal": "fixed"
        }
      ]
    },
    {
      "id": "isCleaningEffective",
      "op": "logic.and",
      "args": [
        "$n.isCatCleaning",
        "$n.notHasOverrideLife"
      ]
    },
    {
      "id": "notIsCleaningEffective",
      "op": "logic.not",
      "args": [
        "$n.isCleaningEffective"
      ]
    },
    {
      "id": "isFixedRaw",
      "op": "logic.and",
      "args": [
        "$n.isCatFixed",
        "$n.notHasOverrideLife"
      ]
    },
    {
      "id": "isLifeNonPositive",
      "op": "logic.lte",
      "args": [
        "$n.effectiveLifeMonthsInt",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isFixedEffective",
      "op": "logic.or",
      "args": [
        "$n.isFixedRaw",
        "$n.isLifeNonPositive"
      ]
    },
    {
      "id": "notIsFixedEffective",
      "op": "logic.not",
      "args": [
        "$n.isFixedEffective"
      ]
    },
    {
      "id": "isNonDepTenant",
      "op": "logic.or",
      "args": [
        "$n.isCleaningEffective",
        "$n.isFixedEffective"
      ]
    },
    {
      "id": "isActiveDepreciate",
      "op": "logic.and",
      "args": [
        "$n.notIsQuoteZero",
        "$n.notIsNormalWear",
        "$n.notIsCleaningEffective",
        "$n.notIsFixedEffective"
      ]
    },
    {
      "id": "occGteLife",
      "op": "logic.gte",
      "args": [
        "$n.checkedOccupancy",
        "$n.effectiveLifeMonthsInt"
      ]
    },
    {
      "id": "pastLife",
      "op": "logic.and",
      "args": [
        "$n.isActiveDepreciate",
        "$n.occGteLife"
      ]
    },
    {
      "id": "safeLifeDen",
      "op": "logic.if",
      "args": [
        "$n.isLifeNonPositive",
        {
          "int": "1"
        },
        "$n.effectiveLifeMonthsInt"
      ]
    },
    {
      "id": "rawRemainingMonths",
      "op": "math.sub",
      "args": [
        "$n.safeLifeDen",
        "$n.checkedOccupancy"
      ]
    },
    {
      "id": "remainingMonthsClamped",
      "op": "math.max",
      "args": [
        "$n.rawRemainingMonths",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawDepTenant",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedCost",
        "$n.remainingMonthsClamped",
        "$n.safeLifeDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "residualFloorInt",
      "op": "round.clamp",
      "args": [
        "$p.residualFloorJpy"
      ],
      "hardMin": {
        "int": "1"
      },
      "hardMax": {
        "int": "1"
      }
    },
    {
      "id": "bpsScaleInt",
      "op": "round.clamp",
      "args": [
        "$p.bpsScale"
      ],
      "hardMin": {
        "int": "1"
      },
      "hardMax": {
        "int": "10000"
      }
    },
    {
      "id": "depTenantFloorOne",
      "op": "math.max",
      "args": [
        "$n.rawDepTenant",
        "$n.residualFloorInt"
      ]
    },
    {
      "id": "depTenantClamped",
      "op": "math.min",
      "args": [
        "$n.checkedCost",
        "$n.depTenantFloorOne"
      ]
    },
    {
      "id": "rawDepBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.remainingMonthsClamped",
        "$n.bpsScaleInt",
        "$n.safeLifeDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "activeTenantIfNotPast",
      "op": "logic.if",
      "args": [
        "$n.occGteLife",
        "$n.residualFloorInt",
        "$n.depTenantClamped"
      ]
    },
    {
      "id": "activeBpsIfNotPast",
      "op": "logic.if",
      "args": [
        "$n.occGteLife",
        {
          "int": "0"
        },
        "$n.rawDepBps"
      ]
    },
    {
      "id": "tenantAfterMode",
      "op": "logic.if",
      "args": [
        "$n.isNonDepTenant",
        "$n.checkedCost",
        "$n.activeTenantIfNotPast"
      ]
    },
    {
      "id": "bpsAfterMode",
      "op": "logic.if",
      "args": [
        "$n.isNonDepTenant",
        "$n.bpsScaleInt",
        "$n.activeBpsIfNotPast"
      ]
    },
    {
      "id": "tenantAfterNormal",
      "op": "logic.if",
      "args": [
        "$n.isNormalWear",
        {
          "int": "0"
        },
        "$n.tenantAfterMode"
      ]
    },
    {
      "id": "bpsAfterNormal",
      "op": "logic.if",
      "args": [
        "$n.isNormalWear",
        {
          "int": "0"
        },
        "$n.bpsAfterMode"
      ]
    },
    {
      "id": "tenantLiabilityJpy",
      "op": "logic.if",
      "args": [
        "$n.isQuoteZero",
        {
          "int": "0"
        },
        "$n.tenantAfterNormal"
      ]
    },
    {
      "id": "tenantShareBps",
      "op": "logic.if",
      "args": [
        "$n.isQuoteZero",
        {
          "int": "0"
        },
        "$n.bpsAfterNormal"
      ]
    },
    {
      "id": "rawLandlordJpy",
      "op": "math.sub",
      "args": [
        "$n.checkedCost",
        "$n.tenantLiabilityJpy"
      ]
    },
    {
      "id": "landlordShareJpy",
      "op": "math.max",
      "args": [
        "$n.rawLandlordJpy",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "outEffectiveLife",
      "op": "logic.if",
      "args": [
        "$n.isNonDepTenant",
        {
          "int": "0"
        },
        "$n.effectiveLifeMonthsInt"
      ]
    },
    {
      "id": "outRemainingMonths",
      "op": "logic.if",
      "args": [
        "$n.isActiveDepreciate",
        "$n.remainingMonthsClamped",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "modeCleaning",
      "op": "logic.if",
      "args": [
        "$n.isNormalWear",
        {
          "literal": "cleaning_normal"
        },
        {
          "literal": "cleaning_clause"
        }
      ]
    },
    {
      "id": "modeFixedOrDep",
      "op": "logic.if",
      "args": [
        "$n.isFixedEffective",
        {
          "literal": "fixed"
        },
        {
          "literal": "depreciate"
        }
      ]
    },
    {
      "id": "modeNonClean",
      "op": "logic.if",
      "args": [
        "$n.isNormalWear",
        {
          "literal": "normal"
        },
        "$n.modeFixedOrDep"
      ]
    },
    {
      "id": "modeActive",
      "op": "logic.if",
      "args": [
        "$n.isCleaningEffective",
        "$n.modeCleaning",
        "$n.modeNonClean"
      ]
    },
    {
      "id": "resultMode",
      "op": "logic.if",
      "args": [
        "$n.isQuoteZero",
        "$n.catMode",
        "$n.modeActive"
      ]
    }
  ],
  "outputs": [
    {
      "id": "quoteJpy",
      "ref": "$n.checkedCost",
      "type": "integer",
      "unit": "JPY"
    },
    {
      "id": "tenantLiabilityJpy",
      "ref": "$n.tenantLiabilityJpy",
      "type": "money"
    },
    {
      "id": "landlordShareJpy",
      "ref": "$n.landlordShareJpy",
      "type": "money"
    },
    {
      "id": "tenantShareBps",
      "ref": "$n.tenantShareBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "pastLife",
      "ref": "$n.pastLife",
      "type": "boolean"
    },
    {
      "id": "effectiveLifeMonths",
      "ref": "$n.outEffectiveLife",
      "type": "integer",
      "unit": "months"
    },
    {
      "id": "remainingMonths",
      "ref": "$n.outRemainingMonths",
      "type": "integer",
      "unit": "months"
    },
    {
      "id": "resultMode",
      "ref": "$n.resultMode",
      "type": "text"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "chart"
      },
      {
        "type": "kpi",
        "refs": [
          "tenantLiabilityJpy",
          "landlordShareJpy",
          "quoteJpy"
        ]
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result",
      "detail"
    ]
  },
  "privacy": {
    "storage": "none",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "JP-TAIKYO-SPOT1-WALLPAPER-4Y-60K",
      "JP-TAIKYO-SPOT2-WALLPAPER-6Y-RESIDUAL-1",
      "JP-TAIKYO-SPOT3-WALLPAPER-3Y-50PCT",
      "JP-TAIKYO-SPOT4-NORMAL-WEAR-ZERO",
      "JP-TAIKYO-SPOT5-8Y-EQUIPMENT-2Y-80K",
      "JP-TAIKYO-FLOAT-HALF-UP-90-26M"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
