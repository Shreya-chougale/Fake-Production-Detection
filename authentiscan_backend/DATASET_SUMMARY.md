# Dataset summary (for the report)

Numbers come from the cleaning I ran on your two zips (`Originalzip.zip` and `Images.zip`). Items marked **[YOU]** need your own facts.

## Sources
| | Photos | Notes |
|---|---|---|
| Genuine ("Original") | 399 in 9 product folders | 35 set aside while cleaning (duplicates, tiny or blurry, wrong brand, 2 possible fakes) -> 364 kept |
| Fake | 370 in the same 9 product folders (40, 40, 40, 40, 41, 41, 40, 40, 48) | |

## Cleaning when building data.zip
- 24 duplicate genuine photos and 29 duplicate fake photos removed (kept the first copy).
- 1 very blurry fake photo removed.
- 15 pictures were found in BOTH the genuine and the fake folders (30 files). Both copies were removed, because one picture cannot be both. One of them was a "tampered labels and fake batch" example of Ghar soap.
- Photos resized to at most 640 px on the long side.

## Final dataset (split BY PRODUCT, so test products were never seen in training)
| Split | Products | Genuine | Fake |
|---|---|---|---|
| Train | 1 Mamaearth, 2 Pilgrim, 4 Simple, 5 The Derma Co, 6 Nivea, 8 Dot & Key | 233 | 212 |
| Validation | 9 Ghar Soaps | 33 | 43 |
| Test | 3 Cetaphil, 7 Dove | 59 | 70 |
| **Total** | 9 products | **325** | **325** |

Per product (genuine / fake): P1 42/35, P2 44/30, P3 31/32, P4 36/40, P5 36/31, P6 34/38, P7 28/38, P8 41/38, P9 33/43.

## Limitations to state honestly in the report
- The test set is small (2 products, 129 photos), so the accuracy has a wide margin of error. Say which products were held out.
- Many fake photos look edited or generated: visible misspellings ("Dot & Kay", "Bluberry"), altered barcodes, some with annotation callouts. A model can learn those editing traces or the image style instead of real counterfeit traits. The genuine photos are a mix of web listing photos and phone photos, which differ in style from the fakes.
- Product 3 mixes several variants (cream jar and tube, lotion), and Product 7 mixes shampoo and soap packs.
- **[YOU]** How many fake photos are real counterfeit packs you photographed, how many are edited, and how many were generated or downloaded. Put the three numbers here.
- **[YOU]** Where the genuine photos came from (own photos vs listing images), with approximate counts.
- **[YOU]** After training: accuracy, precision, recall and the confusion matrix on the test split, and results on a few new phone photos taken after training.

## Sentences you can adapt
"The dataset contains 650 images of 9 skincare and personal-care products (325 genuine, 325 counterfeit). Images were de-duplicated, and pictures appearing in both classes were removed. The data was split by product (6 train, 1 validation, 2 test) so that the test products were never seen during training."


---

## Update: cleaned dataset now in `data/` (replaces the numbers above for CNN training)
Built from the full fake/genuine photo collection (`dataset.zip`, 808 fake and 540 genuine files): unreadable and tiny files removed, exact and near-duplicate images removed, all formats (jpg/png/webp/avif) converted to RGB JPEG at most 1024 px, and both classes balanced per product.

| Split | Genuine | Fake |
|---|---|---|
| train | 402 | 402 |
| val | 63 | 63 |
| test | 63 | 63 |
| **Total** | **528** | **528** |

- Per product: 7 val + 7 test images per class, the rest in train (46 train when a product had 60 usable images; Product 1, 4, 8, 9 have fewer because fewer unique photos exist).
- Near-duplicate photos never cross splits (val/test images have no look-alike in train).
- **Important difference from the table above:** this split is made *within* each product (all 9 products appear in train, val and test). It is NOT split by product, so test accuracy will be higher than on unseen products. State this in the report.
- The same limitations still apply: many fake photos look edited or generated, and a model may learn image style instead of counterfeit traits. Test it on new phone photos after training.
