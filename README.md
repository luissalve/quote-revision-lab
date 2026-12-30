<a href="https://luissalve.github.io/quote-revision-lab/"><img src="./assets/cover.png" width="100%" alt="Quote Revision Lab"></a>

<h1 align="center">Quote Revision Lab</h1>

<p align="center">
  <strong>Trace a price change to the drawing that caused it.</strong><br>
  <a href="https://luissalve.github.io/quote-revision-lab/">Compare drawings</a> &nbsp;·&nbsp;
  <a href="./quote.js">Pricing logic</a> &nbsp;·&nbsp;
  <a href="./tests/quote.test.js">Tests</a>
</p>

A drawing revision can change material and machining costs after a quote has been approved. This model traces each cost difference to the drawing, rate and quantity behind it. A revision requires a fresh review while preserving the original approval.

The interactive model runs in the browser with a fictional order and downloadable approval records.

[![Revised plate dimensions and an itemized estimate for 50 units](./assets/preview.png)](https://luissalve.github.io/quote-revision-lab/)

## Try the revision

Open `index.html` locally. No installation, sign-in or network connection is required.

1. Switch between **Rev A** and **Rev B**, then choose **Compare**. Gold marks the new width and changed holes. Dashed outlines show the earlier right edge and holes.
2. Select **Aluminum blank** to trace the line to drawing MP-204. Compare the dimensions, rates and order quantities. Select the line again to close it.
3. Check **Aluminum blank** and **Through holes**. The button to approve revision B becomes available.
4. Change **Rev B qty** to **75**. The previous checks clear because the price now covers a different batch. Even the unchanged finish costs more across the order.
5. Check all three lines and approve revision B. Download both JSON records under **Approval history**. The first still covers 50 plates at $900. The second covers 75 plates at $1,687.50.
6. Use **Reset demo** to try another quantity.

## Where the extra $225 comes from

At the original quantity of 50, the design change accounts for the entire difference.

| Cost line | Pricing basis | Rev A per plate | Rev B per plate | Order change |
| --- | --- | ---: | ---: | ---: |
| Aluminum blank | $0.10 per mm of width at fixed height and thickness | $12.00 | $15.00 | +$150.00 |
| Through holes | $0.75 per hole | $3.00 | $4.50 | +$75.00 |
| Surface finish | $3.00 per plate | $3.00 | $3.00 | $0.00 |
| **Total** | **50 plates** | **$18.00** | **$22.50** | **+$225.00** |

The two original right-hand holes move with the edge. Only the two additional center holes increase drilling cost under this sample pricing rule.

## What the code preserves

- [Quote engine](./quote.js) builds frozen snapshots using integer cents. Every line carries the drawing number, revision, feature, quantity, operation count and rate, so a reader can recompute the total from the exported JSON.
- [Review workflow](./app.js) keeps the original approval available throughout the comparison. A quantity change clears all checks. Approval locks the revised quote and appends it to the history.
- [Drawing](./index.html) uses inline SVG with separate geometry for each revision and an overlay. The schematic is illustrative and dimensions are in millimeters.

## Verification

With Node.js 20 or later, run the [domain tests](./tests/quote.test.js).

```sh
node --test tests/quote.test.js
```

Tests cover cost deltas, per-line provenance, quantity changes, invalid inputs, incomplete reviews and immutable approval history.

## Scope

The two drawings, quantities and rates are synthetic fixtures. Approvals belong to a single tab and disappear on reset or reload unless downloaded. The example has no accounts, persistent audit store or server enforcement. A shared estimating system would need authorization and a transactional check of the current drawing, price list and quantity when saving approval.

---

[**Luis Monsalve**](https://github.com/luissalve) &nbsp;·&nbsp; [LinkedIn](https://www.linkedin.com/in/luissalve/) &nbsp;·&nbsp; [NovAIFlow](https://novaiflow.com/)
