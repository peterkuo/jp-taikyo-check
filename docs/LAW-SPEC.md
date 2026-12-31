# LAW-SPEC: Japan Move-Out Restoration Cost & Depreciation (`jp-taikyo-check`)

## 1. Metadata & Effective Window
- **App Slug**: `jp-taikyo-check`
- **Jurisdiction**: Japan (JP)
- **Statute / Scheme**: MLIT *Guidelines on Restoration to Original Condition* (*原状回復をめぐるトラブルとガイドライン*, Revised Edition) & Civil Code Art. 621 — Straight-Line Useful-Life Depreciation (Wallpaper 6 yrs, Flooring partial repair non-depreciated vs full replacement building life)
- **Active Law Window**: `2020-04-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: JPY (¥); tenant depreciated share rounded to nearest integer yen (residual value floor ¥1 at useful life).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Ministry of Land, Infrastructure, Transport and Tourism (国土交通省 / MLIT) | 原状回復をめぐるトラブルとガイドライン（再改訂版）— 経過年数による減価償却（クロス6年等） | https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000020.html |
| S2 | e-Gov Law Search (Digital Agency) | 民法 第621条（賃借人の原状回復義務 — 通常損耗・経年変化の除外） | https://laws.e-gov.go.jp/law/129AC0000000089 |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `replacementCostJpy` | integer | `>= 0` | `60000` | Replacement cost of damaged fixture/finish due to tenant negligence (*故意・過失*). Normal wear & tear (*通常損耗*) = ¥0 tenant liability. |
| `usefulLifeYears` | integer | `>= 1` | `6` | MLIT guideline useful life (e.g., wallpaper/cushion floor = `6` yrs; Tatami base/equipment = `6` or `8` yrs). |
| `occupancyYears` | number | `>= 0` | `4` | Years elapsed since installation/move-in. |
| `isNormalWear` | boolean | `true` \| `false` | `false` | `true` = ordinary wear/aging (Civil Code Art. 621 -> tenant pays `¥0`). |

### 3.2 Core Statutory Constants (MLIT Guidelines & Civil Code Art. 621)
1. **Normal Wear & Tear Exclusion**: Tenant owes **`¥0`** for aging (*経年変化*) and normal use (*通常損耗*, S2).
2. **Straight-Line Depreciation (e.g. Wallpaper = 6 Years)** (S1):
   - Remaining value ratio = `max(0, 1 - occupancyYears / usefulLifeYears)`.
   - At `occupancyYears >= usefulLifeYears`, residual material value reaches **`¥1`** (effectively `0%` of new replacement cost).

### 3.3 Exact Calculation Algorithm
```text
if isNormalWear:
  tenantSharePct = 0
  tenantLiabilityJpy = 0
elif occupancyYears >= usefulLifeYears:
  tenantSharePct = 0
  tenantLiabilityJpy = 1 # MLIT ¥1 residual value convention
else:
  ratio = 1 - (occupancyYears / usefulLifeYears)
  tenantSharePct = round2(ratio * 100)
  tenantLiabilityJpy = round0(replacementCostJpy * ratio)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Wallpaper ¥60,000, 6y life, 4y occupancy -> 33.33% = ¥20,000)**: `replacementCostJpy=60000, usefulLifeYears=6, occupancyYears=4, isNormalWear=false, tenantSharePct=33.33, tenantLiabilityJpy=20000` (S1).
2. **Case 2 (Wallpaper ¥60,000, 6y life, 6y occupancy -> residual ¥1)**: `replacementCostJpy=60000, usefulLifeYears=6, occupancyYears=6, isNormalWear=false, tenantSharePct=0, tenantLiabilityJpy=1` (S1).
3. **Case 3 (Wallpaper ¥60,000, 6y life, 3y occupancy -> 50% = ¥30,000)**: `replacementCostJpy=60000, usefulLifeYears=6, occupancyYears=3, isNormalWear=false, tenantSharePct=50, tenantLiabilityJpy=30000` (S1).
4. **Case 4 (Normal wear / sun-fading -> ¥0 tenant liability)**: `replacementCostJpy=60000, usefulLifeYears=6, occupancyYears=2, isNormalWear=true, tenantSharePct=0, tenantLiabilityJpy=0` (S2).
5. **Case 5 (8-year equipment ¥80,000, 2y occupancy -> 75% = ¥60,000)**: `replacementCostJpy=80000, usefulLifeYears=8, occupancyYears=2, isNormalWear=false, tenantSharePct=75, tenantLiabilityJpy=60000` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified MLIT Restoration Guidelines (6-year wallpaper straight-line depreciation to ¥1 residual) and Civil Code Art. 621 normal-wear exclusion across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | r0-auditor-p2t1b5 | `verified-enacted-in-force` | Independent read-only audit vs `app.js`: 72-month (6y) wallpaper straight-line depreciation, ¥1 residual floor, and Civil Code Art. 621 normal-wear ¥0 tenant liability all match. | S1, S2 |
