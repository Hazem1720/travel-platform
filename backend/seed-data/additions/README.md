# Additions to the official datasets

The files one level up are exact copies of the official `Mock Data.xlsx` and stay that way.

These files add the records that the final evaluation's Seed List (SP1 Final Evaluation Student Pack, December 2026) needs but the official datasets do not contain:

| Record | Why |
|---|---|
| City `luxor` (Luxor, EG) | Seed rows F1, F2, H4 and I1: flights CAI to LXR, a Luxor hotel, an itinerary with Luxor days |
| Airport `LXR` (Luxor International Airport, `Africa/Cairo`) | Seed rows F1 and F2 |

Same columns as the official files. `loadReferenceData()` merges them after the official rows, and the same validation runs on the result, so an addition can never point at an unknown country or city.
