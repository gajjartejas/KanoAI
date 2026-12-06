# Jodakshar SVG validation

**Grouping/IDs/index/p0 checks: PASS for all 62 SVGs.** Structure corrected in 59 files using the Barakhadi pattern; three already matched. Path geometry, transforms, paint styles, and stroke directions were preserved. Changed SVGs render pixel-identically to the pre-fix versions. Seven strokes in five files still exceed 14 anchor nodes (control handles excluded).

`—` = no finding under that check. Missing IDs do not prove missing drawn strokes. Curve and coverage flags need visual review. Natural Gujarati stroke order/direction remains unconfirmed for all files; reversed Layers-panel display order alone is valid.

| SVG / character | Grouping, IDs, zero-based indices / p0 | Possible missing stroke | Stroke nodes >14 | Sharp/uneven curve candidate | Direction/order candidate |
| --- | --- | --- | --- | --- | --- |
| [1_kra.svg](1_kra.svg) — ક્ર | PASS | Coverage candidate at (36.42, 1.42) (low confidence) | — | — | — |
| [2_pra.svg](2_pra.svg) — પ્ર | PASS | — | — | — | — |
| [3_tra.svg](3_tra.svg) — ત્ર | PASS | Coverage candidate at (9.41, 41.14) (low confidence) | — | — | — |
| [4_sva.svg](4_sva.svg) — સ્વ | PASS | — | — | — | — |
| [5_ska.svg](5_ska.svg) — સ્ક | PASS | — | — | — | — |
| [6_ksha.svg](6_ksha.svg) — ક્ષ | PASS | — | `g0s0`: **21** | — | — |
| [7_gnya.svg](7_gnya.svg) — જ્ઞ | PASS | — | `g0s0`: **20** | — | — |
| [8_kka.svg](8_kka.svg) — ક્ક | PASS | — | — | — | — |
| [9_chcha.svg](9_chcha.svg) — ચ્ચ | PASS | — | — | — | — |
| [10_tta.svg](10_tta.svg) — ત્ત | PASS | — | — | — | — |
| [11_dda.svg](11_dda.svg) — દ્દ | PASS | — | — | — | — |
| [12_nna.svg](12_nna.svg) — ન્ન | PASS | — | — | — | — |
| [13_ppa.svg](13_ppa.svg) — પ્પ | PASS | — | — | — | — |
| [14_tta.svg](14_tta.svg) — ટ્ટ | PASS | — | — | — | — |
| [15_tya.svg](15_tya.svg) — ત્ય | PASS | — | — | `g1s0`: junction 8 (54.1°) | — |
| [16_nya.svg](16_nya.svg) — ન્ય | PASS | — | — | `g0s1`: junction 8 (54.1°) | — |
| [17_dya.svg](17_dya.svg) — દ્ય | PASS | — | — | — | — |
| [18_dva.svg](18_dva.svg) — દ્વ | PASS | — | — | — | — |
| [19_stha.svg](19_stha.svg) — સ્થ | PASS | — | — | `g0s2`: junction 4 (81.6°), junction 7 (50.4°) | — |
| [20_shra.svg](20_shra.svg) — શ્ર | PASS | — | — | — | — |
| [21_dra.svg](21_dra.svg) — દ્ર | PASS | Coverage candidate at (3.58, 65.73) (low confidence) | — | — | — |
| [22_gra.svg](22_gra.svg) — ગ્ર | PASS | — | — | — | — |
| [23_shta.svg](23_shta.svg) — ષ્ટ | PASS | — | — | — | — |
| [24_shtha.svg](24_shtha.svg) — ષ્ઠ | PASS | — | — | — | — |
| [25_chchha.svg](25_chchha.svg) — ચ્છ | PASS | — | — | — | — |
| [26_lla.svg](26_lla.svg) — લ્લ | PASS | — | — | — | — |
| [27_tsa.svg](27_tsa.svg) — ત્સ | PASS | — | — | — | — |
| [28_dbhu.svg](28_dbhu.svg) — દ્ભુ | PASS | — | — | — | — |
| [29_nma.svg](29_nma.svg) — ન્મ | PASS | — | — | — | — |
| [30_jjva.svg](30_jjva.svg) — જ્જ્વ | PASS | — | `g0s0`: **17**<br>`g1s0`: **17** | — | — |
| [31_spha.svg](31_spha.svg) — સ્ફ | PASS | — | — | — | — |
| [32_kshya.svg](32_kshya.svg) — ક્ષ્ય | PASS | — | `g0s0`: **19** | `g1s0`: junction 8 (54.1°) | — |
| [33_rtha.svg](33_rtha.svg) — ર્થ | PASS | — | — | `g0s0`: junction 4 (81.6°), junction 7 (50.4°) | — |
| [34_rma.svg](34_rma.svg) — ર્મ | PASS | — | — | — | — |
| [35_sta.svg](35_sta.svg) — સ્ત | PASS | — | — | — | — |
| [36_spa.svg](36_spa.svg) — સ્પ | PASS | — | — | — | — |
| [37_gna.svg](37_gna.svg) — ગ્ન | PASS | — | — | `g0s0`: junction 0 (174.1°) | `g0s0`: local ~174° backtrack; review, not whole-stroke reversal |
| [38_kta.svg](38_kta.svg) — ક્ત | PASS | — | — | — | — |
| [39_ddha.svg](39_ddha.svg) — દ્ધ | PASS | — | — | — | — |
| [40_shva.svg](40_shva.svg) — શ્વ | PASS | — | — | — | — |
| [41_ssa.svg](41_ssa.svg) — સ્સ | PASS | — | — | — | — |
| [42_jja.svg](42_jja.svg) — જ્જ | PASS | — | `g0s0`: **18**<br>`g1s0`: **16** | — | — |
| [43_vya.svg](43_vya.svg) — વ્ય | PASS | — | — | `g0s1`: junction 8 (54.1°) | — |
| [44_dhya.svg](44_dhya.svg) — ધ્ય | PASS | — | — | `g1s0`: junction 8 (54.1°) | — |
| [45_shya.svg](45_shya.svg) — શ્ય | PASS | — | — | `g1s0`: junction 8 (54.1°) | — |
| [46_khya.svg](46_khya.svg) — ખ્ય | PASS | — | — | `g0s2`: junction 8 (54.1°) | — |
| [47_gya.svg](47_gya.svg) — ગ્ય | PASS | — | — | `g1s0`: junction 8 (54.1°) | — |
| [48_kya.svg](48_kya.svg) — ક્ય | PASS | — | — | `g0s2`: junction 8 (54.1°) | — |
| [49_shna.svg](49_shna.svg) — ષ્ણ | PASS | — | — | — | — |
| [50_shpa.svg](50_shpa.svg) — ષ્પ | PASS | — | — | — | — |
| [51_shcha.svg](51_shcha.svg) — શ્ચ | PASS | — | — | — | — |
| [52_dhva.svg](52_dhva.svg) — ધ્વ | PASS | — | — | — | — |
| [53_bda.svg](53_bda.svg) — બ્દ | PASS | — | — | — | — |
| [54_ththa.svg](54_ththa.svg) — ઠ્ઠ | PASS | — | — | — | — |
| [55_rya.svg](55_rya.svg) — ર્ય | PASS | — | — | `g0s0`: junction 8 (54.1°) | — |
| [56_rna.svg](56_rna.svg) — ર્ણ | PASS | Coverage candidate at (17.69, 54.33) (low confidence) | — | — | — |
| [57_rsha.svg](57_rsha.svg) — ર્ષ | PASS | — | — | `g0s0`: junction 5 (50.1°) | — |
| [58_tva.svg](58_tva.svg) — ત્વ | PASS | — | — | — | — |
| [59_sma.svg](59_sma.svg) — સ્મ | PASS | — | — | — | — |
| [60_mma.svg](60_mma.svg) — મ્મ | PASS | — | — | — | — |
| [61_bhra.svg](61_bhra.svg) — ભ્ર | PASS | — | — | — | — |
| [62_hma.svg](62_hma.svg) — હ્મ | PASS | — | — | — | — |

Curve junction numbers are zero-based segment indices. Node-count flags identify review candidates; they do not establish that simplification is safe. Source hashes were refreshed after the structure-only fixes. Remaining findings were mapped to the corrected IDs.
