# NeuroCircuits AI

Mohammed Haque · York College · Fall Semester 2026

A small front end for exploring donor sampling and immune cell composition in the Seattle Alzheimer's Disease Brain Cell Atlas (SEA-AD). It runs in a browser and calculates its own groups from the included metadata. Analysis runs locally in the browser. No account, installation or API key is required.

[**Open the live dashboard**](https://neurocircuits-seaad-lab.dicediguana7.chatgpt.site)

## Run locally

Download and extract the repository or clone it using Git. Open **[docs/index.html](docs/index.html)** in Chrome, Edge, Firefox or Safari. Keep its supporting files in place. To make a separate offline HTML file, see the Python command below.

## GitHub Pages

The static site lives in `docs/` on the `main` branch. Select that branch and folder under **Settings → Pages → Deploy from a branch**. No package installation or build step is needed. All app assets use paths relative to the site, so it also works under a project URL.

## Demonstrate the application

- From **Overview**, change the regional chart from Nuclei to Donors. Open MEC to compare the 63,137 nuclei with the 81 distinct donors in that region.
- Choose **No dementia** and **High pathology**, with all regions selected. The interface shows 11 donors and 38,320 nuclei. Open **Donors** and select a donor code to inspect the underlying regional counts. Search matches partial codes. Use the column headings to sort.
- Try **Dementia** with **Not AD**. The empty selection has no export. Use **Reset** to restore the cohort.
- In **AI clustering**, choose k = 2 and then 3. The mean silhouette changes from 0.396 to 0.292. The two-group solution contains 33 and 51 donors. The model uses all eight immune supertype shares. Each dot shows just two of them. Select a code under **Cluster members** to inspect one profile.
- **Export CSV** downloads a row per matching donor, including all matching pages on the Donors screen. The AI screen exports the entire cohort used to fit the model, including assigned letters, k, and mean silhouette. The member selector affects the displayed list only.
- **Data guide** explains terms, data sources and units. Press Escape to close a dialog. The MH button opens the project information.

## What the code does

| File | Responsibility |
| --- | --- |
| docs/index.html | Accessible shell, navigation, native selectors, dialogs and live messages |
| docs/style.css | Responsive layout, focus states, chart presentation and table reflow |
| docs/app.js | Interaction state, rendering, data guide and downloads |
| docs/analysis.js | Pure JavaScript aggregation, filtering, search, sorting, CSV and machine learning |
| docs/data.js | 84 coded records, including 532 donor-region arrays with eight counts per array |
| docs/assets | Local brain illustration, vector brand mark, DM Sans and its license |
| tests/core.test.js | Fourteen repeatable checks using the Node standard library |
| tools/prepare.py | Optional reconstruction from the original SEAAD_inspection.zip |
| tools/standalone.py | Optional generator for the one-file copy |

The source table lists 240,651 unique immune nuclei and 36,601 gene features. No expression matrix is bundled. Each record stores only an app-specific donor code, two categorical annotations, and region-level counts. The display codes are specific to this project. The source archive, source identifiers and crosswalk are excluded. Please respect donor privacy and use the data only for noncommercial research and education. This is an independent student project.

## AI method and limits

The clustering preview and the AI screen call the same local k-means implementation. The model uses one vector per donor. It pools the selected regions for that person, divides the eight counts by the donor's total and takes square roots. Euclidean distance on these vectors is proportional to Hellinger distance. The transformation reduces the dominance of the largest shares. Region coverage and technical sampling can still change the result.

A seeded generator starting at 2026 creates 24 k-means++ initializations per fit. Each run alternates nearest-center assignments and mean updates, stopping at unchanged assignments. The implementation rejects empty clusters or starts that fail to converge within 100 iterations. It keeps the smallest within-cluster sum of squared distances. Cluster letters follow ascending mean Micro-PVM_2 share. The plotted x and y coordinates are the original Micro-PVM_2 and Micro-PVM_2_3-SEAAD percentages.

The mean silhouette compares within-group with nearest-other-group distances in the transformed eight-dimensional space. A singleton gets zero. At least 2k donors and k distinct vectors are required as interface safeguards. This does not guarantee statistical adequacy. Changing filters refits the model. Changing just the member selector does not. Cognitive status and pathology can restrict the cohort but never serve as model features.

These clusters describe the composition of recorded samples. They cannot establish microglial gene expression states, disease stages, causation, diagnostic accuracy or treatment effects. More rigorous investigation of the original research question requires expression measurements, careful cell selection and independent validation.

## Optional verification and rebuilding

The application itself needs only a browser. To repeat the tests, open a terminal in this folder with Node.js 20 or later installed and run

```sh
node --test tests/core.test.js
```

The tests exercise every combination of the three filters, each value of k, empty and small selections, deterministic fits, hand-calculated silhouette values, sorting, search, and CSV structure. No package installation is needed.

Two optional utilities use only the Python 3.9+ standard library. After changing source files, rebuild the standalone copy from this folder with

```sh
python tools/standalone.py
```

To recreate the included data table from the exact June 2026 inspection ZIP used for the project, run the following with its actual location. The original archive is unnecessary for running the app and is omitted from this repository.

```sh
python tools/prepare.py "/path/to/SEAAD_inspection.zip"
```

The converter checks nucleus identifiers, allowed categories, donor-level consistency and record counts before it replaces docs/data.js. Rebuild the standalone copy after changing that file.

## Attribution

- Allen Institute. (2026). [Seattle Alzheimer's Disease Brain Cell Atlas](https://brain-map.org/consortia/sea-ad/our-data) [Data set]. June 2026 multiregion immune nuclei, aggregated from the project inspection export.
- Travaglini, K. J., Gabitto, M. I., Ding, Y., et al. (2026). [Multiregional single-cell profiling reveals shared and specialized cellular vulnerability in Alzheimer's disease](https://doi.org/10.64898/2026.07.01.734821) [Preprint]. bioRxiv.
- [Allen Institute terms](https://alleninstitute.org/legal/terms-of-use) and [citation policy](https://alleninstitute.org/legal/citation-policy) apply to the source data.
- DM Sans is provided under the SIL Open Font License 1.1, reproduced in docs/assets/OFL.txt. The decorative brain illustration was generated with AI. It is not an image of a study participant or an analytical result.
