# Material Hunt · open track

A museum educator has 24 collection links and wants a short activity where learners can compare two works made with the same material or technique. Reading the title alone hides important differences. The same word can describe a support, a decorative detail or the whole object. The teacher gets a linked question sheet, a key with the museum’s exact medium, and a review list.

## Predeclared checks

- Input is the [24-object metadata capture](met-2026-12-28T063545.json) obtained with [collect.py](collect.py) from the [Met Open Access API](https://metmuseum.github.io/). Titles, identifiers and media are collection facts. Only [CC0 collection data](https://github.com/metmuseum/openaccess) are used. No object images, personal inputs, paid services or network tools for the model.
- Each record must have its own source and catalogue URL, no duplicate identifier, and exactly one disposition. Keep the original medium in the answer key or on the review list. No outside object, title or material may enter the guide.
- Use one independent short local Spark response per object. The local model receives the museum title and medium. It chooses a workshop from oil painting, ceramic, metal, wood, stone, textile or review. It never writes factual text or selects files. Only a permitted class can pass. Missing, malformed, time-limited or conflicting responses go to review. Never infer a score from a missing run.
- A narrow reading of the published medium is a second gate. Admit simple supports, fired ceramics with surface treatment or a single unambiguous material. Hold transfers, uncertain identifications, unrelated processes, and mixed objects for the teacher. Require review for IDs 446081 (uncertain) and 469960 (multiple materials). An oil-on-oak painting belongs with paintings. A painted porcelain jar belongs with ceramics.
- Require at least two distinct groups of two accepted objects for a usable exercise. Pair the first two by frozen input order in each qualifying group. Keep all other accepted rows for swaps. The instructor should inspect the linked works before classroom use. The independent reference routing is a conservative editorial decision, not official museum classification.
- Re-open both files, check every row and link, and apply SparkACEHarness’s delivery check on disk. Measure agreements and model failures out of all 24, elapsed time, checks and hold counts. Rule-only output is independently useful as a teacher’s prep sheet. It is ineligible as an entry on its own.

No claimed score, endorsement, registration, award or release. The model download requires explicit approval before any first transfer under the [organizer instructions](https://github.com/XHToken/spark-ace-harness/issues/7).
