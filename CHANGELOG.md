# Changelog

All notable changes to `@datastreamapp/data-schema` are documented in this file.

The format is loosely based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [3.2.1] - 2026-12-15

### Fixed

- **Straight quotes in messages** — the `en-CA` and `fr-CA` messages no longer contain curly quotes or apostrophes, which showed as garbled characters (for example `Äú`) in `errors.csv` when opened in Excel on a Mac. A test now fails if one returns.
- **Well-interval depth messages** — `error-WellOpenIntervalTopMeasure-Depth` and `error-WellOpenIntervalBottomMeasure-Depth` now have the final English and French wording, replacing the temporary placeholder shipped in 3.2.0.
- **`MonitoringLocationType` with groundwater** — `Unspecified` and `Wetland` are no longer rejected with `ActivityMediaName` `Groundwater` or `Porewater` (`error-MonitoringLocationType-SurfaceWaterOnly-ActivityMediaName`).

## [3.2.0] - 2026-12-04

### Added

- **WQX update** (`wqx` `3.0.298` → `3.0.299`): `CharacteristicName` gains `2,6-Dimethyloctadecane`. Two existing legacy names, `2-Cyclohexen-1-one, 2-bromo-3,5,5-trimethyl-6-[2,2,2-trifluoro-1-hydroxy-1-(trifluoromethyl)ethyl]-` and `Flow stream stage (choice list)`, now carry the `**-**` prefix in the legacy list.
- **Groundwater well-interval depth errors** — `WellOpenIntervalTopMeasure` must be above `WellOpenIntervalBottomMeasure`, `BoreholeDepthMeasure` and `WellDepthMeasure` (`error-WellOpenIntervalTopMeasure-Depth`). `WellOpenIntervalBottomMeasure` must not be deeper than `BoreholeDepthMeasure` or `WellDepthMeasure` (`error-WellOpenIntervalBottomMeasure-Depth`). Depths are compared only when both are numbers in the same unit. The rules apply to the `extract` and `frontend` schemas. The message text is a temporary placeholder until the Data Specialists supply the wording.

### Changed

- **Build** — `extract` and `frontend` compile with Ajv `$data`, so a rule can compare two fields.

## [3.1.0] - 2026-11-27

### Added

- **Q4 2026 WQX update** (`wqx` `3.0.276` → `3.0.298`): new values across `CharacteristicName`, `MeasurementUnit`, `MethodSpeciation`, `MonitoringLocationType`, `ResultAnalyticalMethodContext`, `ResultDetectionQuantitationLimitUnit`, `ResultUnit`, `SampleCollectionEquipmentName` and `SampleCollectionMethodContext`.
- **`ActivityDepthAltitudeReferencePoint` value** — one new allowed value.
- **`CharacteristicWQXGroup` lookup entries** — four `CharacteristicName` entries added: `2-Chloroethylvinylether`, `3-Iodo-2-propynyl butyl carbamate`, `Perfluorodecanesulfonate` and `Perfluoropentanesulfonic acid`.
- **`Rhodium` in the `ResultSampleFraction` rule** — added to the rule for `CharacteristicName`.
- **New Groundwater errors** — for `Water level elevation` (`ResultValueType` must be `Calculated`, `ResultAnalyticalMethodName` rule), `MultilevelWell` locations (`WellOpenInterval` required), and `ActivityDepthAltitudeReferencePoint` `Subaqueous sediment` with porewater.
- **Groundwater and Surface water consistency errors** — new errors that keep `Groundwater` and `Surface water` values of `ActivityMediaName` consistent with `MonitoringLocationType` and `CharacteristicName`.
- **`Ground surface` warning** — when `ActivityDepthAltitudeReferencePoint` is `Ground surface`, the measure should be 0.

### Changed

- **`ResultValue-DOY-Range` is now an error** — the `ResultValue` day-of-year range check was a warning.
- **Water level elevation message reworded** — `error-CharacteristicName-WaterLevel-ActivityDepthAltitudeReferencePoint`.
- **`qc-ResultUnit-Elevation` deactivated** — the `ResultUnit` elevation warning no longer runs.
- **English and French messages** — English messages updated and the matching French messages added. Both files list messages in the same order.
- **`qc-ResultValue-Minimum`** — the `ResultValue` minimum check now covers an updated set of `ResultUnit` values.
- **Surrogate `ActivityType` and metal `ResultSampleFraction` rules** — quality-control rules updated.
- **Build enum limit** — the build loops over enums longer than 1500 values (was 2000), because the longer `CharacteristicName` list overflowed the stack when compiled inline.

### Deprecated

- **Duplicate `CharacteristicName`** — "2,4-Dichlorophenol mixt. with 2,5-Dichlorophenol" is deprecated. It stays in the locale files.

### Fixed

- **Locale build** — it failed because `qc-Date-Future` was defined after the messages that refer to it.

## [3.0.0] - 2026-07-14

Introduces **Groundwater support** to the DataStream schema.

### Added

- **Groundwater media** — `Groundwater` added to `ActivityMediaName`, plus new Groundwater-related fields covering well identification, aquifer attributes, well construction depths, sample-collection method, and depth-altitude reference:
  - `MonitoringLocationVerticalAccuracyMeasure`, `MonitoringLocationVerticalAccuracyUnit`, `MonitoringLocationVerticalCollectionMethod`, `MonitoringLocationVerticalCoordinateReferenceSystem`
  - `WellID`, `WellIDContext`, `WellUseType`
  - `AquiferCode`, `AquiferUnitName`, `AquiferType`, `AquiferUnitPorosityType`, `LithologyType`
  - `BoreholeDepthMeasure` / `Unit`, `WellDepthMeasure` / `Unit`, `WellOpenIntervalTopMeasure` / `Unit`, `WellOpenIntervalBottomMeasure` / `Unit`
  - `ActivityDepthAltitudeReferencePoint`, `ActivityDepthAltitudeReferencePointMeasure`, `ActivityDepthAltitudeReferencePointUnit`
  - `SampleCondition`, `SampleCollectionMethodID`, `SampleCollectionMethodContext`, `SampleCollectionMethodName`
- **Groundwater conditional logic rules** (errors block submission):
  - `GroundwaterFields-ActivityMediaName-Groundwater` — Groundwater-only fields require `ActivityMediaName` of `Groundwater` or `Porewater`.
  - `ActivityMediaName-Groundwater-DepthMeasure` — at least one depth measure required.
  - `ActivityDepthHeightMeasure-ActivityDepthAltitudeReferencePoint` — reference point required when depth is reported.
  - `CharacteristicName-WaterLevel-ActivityDepthAltitudeReferencePoint` — reference point required for water-level observations.
  - `MonitoringLocationType-Well-WellUseType` — well/piezometer locations require `WellUseType`.
  - `MonitoringLocationType-Well-SampleCondition` — well/piezometer locations require `SampleCondition` (except continuous time series).
- **Groundwater-related enum additions** (forward-compatible):
  - `MonitoringLocationType`: `Borehole`, `Dug Well`, `Multilevel Well`, `Nested Well`, `Other-Ground Water`, `Piezometer`, `Seep`, `Sump`, `Well`
  - `MonitoringLocationHorizontalCoordinateReferenceSystem`: `OTHER`
  - `MonitoringLocationVerticalUnit`: `ft`, `m`
  - `SampleCollectionEquipmentName`: `Air line`, `Bailer`, `Hydrasleeve`, `Snap sampler`, `Tubing`, `Water level meter`, `Wetted tape`
  - `CharacteristicName`: `Water level elevation`, `Water level in well, depth from a reference point`
- **`EventID` field** — optional free-text identifier (max 255 characters) for grouping observations by field sampling event; available for all data types.
- **Input-safety checks on new free-text ID/name fields** — `EventID`, `WellID`, `AquiferCode`, `SampleCollectionMethodID`, and `SampleCollectionMethodName` now get the same CSV-injection and leading/trailing-whitespace checks as existing text columns like `LaboratorySampleID`.
- **`ResultStatusID` deprecation warning** — new quality-control warning `ResultStatusID-Deprecated`: `Final` and `Accepted` are flagged as no longer recommended (use `Preliminary`, `Provisional`, or `Validated`). The values remain valid in the enum; the warning does not block submission.
- **Q2 2026 WQX update** (`wqx` `3.0.260` → `3.0.276`): new values across `CharacteristicName`, `ActivityType`, `ResultAnalyticalMethodContext`, and `SampleCollectionEquipmentName`.

### Changed

- **`AnalysisStartTime` / `AnalysisStartTimeZone` co-dependency relaxed** — `AnalysisStartTime` without `AnalysisStartTimeZone` is no longer an error; it is now a quality-control warning (`AnalysisStartTime-AnalysisStartTimeZone`). The reverse — `AnalysisStartTimeZone` without `AnalysisStartTime` — remains an error.
- **`ActivityType`, `ResultSampleFraction`, and `ResultValueType` restricted to a curated subset** in the strict flavors (`primary`/`frontend`/`extract`); these now use an allowed-value list (`subset/`) rather than a removal list (`subtraction/`). Values outside the subset stay accepted by the loose `backend` import flavor.

### Breaking

- **New error — `ActivityDepthHeightMeasure` not allowed for depth characteristics** — new conditional logic rule `CharacteristicName-Depth-ActivityDepthHeightMeasure` (blocks submission): when `CharacteristicName` measures depth/height (e.g. `Depth of water column`, `Water level`, `Depth, Secchi disk depth`), `ActivityDepthHeightMeasure` and `ActivityDepthHeightUnit` must not be populated. Records that previously validated with a depth characteristic paired with an activity depth/height will now be rejected.
- **Top-level `$id`s now end in `.json`**, mirroring filesystem paths so JSON Schema URL resolution works without filesystem fallbacks. Consumers must update `$ref`s when upgrading:
  - `https://datastream.org/schema/data/backend` → `…/backend.json`
  - `…/frontend` → `…/frontend.json`
  - `…/primary` → `…/primary.json`
  - `…/extract` → `…/extract.json`
  - `…/quality-control` → `…/quality-control.json`
  - `…/definitions` → `…/definitions.json`
- **All value-file `$id`s renamed** from `.loose.json` / `.strict.json` to `.legacy.json` / `.primary.json` (≈50 files each). Any `$ref` to a `values/*.loose.json` or `values/*.strict.json` URL must be updated.
- **Misplaced `$id`s corrected** (drifted from their filesystem paths):
  - `logic/ResultUnit-Salinity.json` (was `quality-control/ResultUnit-Salinity.json`)
  - `quality-control/ResultDetectionQuantitationLimitMeasure-Minimum.json` (was `…MinimumMeasure-Minimum.json`)
- **`ActivityGroupType` values replaced** — `ActivityGroupType` is now a DataStream-defined enum (`Continuous Data`, `Field Measure`, `Lab Sample`, `Other`, `Quality Control - Field Measure`, `Quality Control - Lab Sample`, `Unspecified`) instead of the inherited WQX set (`Field Set`, `QC Sample`, `Replicate`, `Subsample`, `Trip` dropped; `Other`/`Unspecified` kept). The published `database/ActivityGroupType.json` value list and the `ActivityType` → `ActivityGroupType` mapping (`lookup/ActivityType-ActivityGroupType.json`) change accordingly. Downstream consumers that store ActivityGroupType values or UUIDs must migrate.
- **`ResultStatusID` value `Rejected` removed** from the allowed (strict) value set — records with `ResultStatusID` of `Rejected` are now rejected by `primary`/`frontend`/`extract` (the value remains in the loose `backend` enum for historical import).
- **New error — `ActivityDepthHeightMeasure` must be negative for certain media** — new conditional logic rule `ActivityMediaName-ActivityDepthHeightMeasure-Maximum` (blocks submission): when `ActivityMediaName` is `Ocean Water`, `Rainwater`, `Stormwater`, `Subsurface Soil/Sediment`, `Surface Water`, or `Surface Water Sediment`, `ActivityDepthHeightMeasure` must be reported as a negative value. For `Groundwater`/`Porewater`, a positive depth instead raises the existing quality-control warning.

## [2.29.0] - 2026-03-12

### Added

- Q1 2026 WQX update: new values across `CharacteristicName`, `CharacteristicGroup`, `ActivityType`, `MeasurementUnit`, `ResultDetectionQuantitationLimitUnit`, `ResultUnit`, `SampleCollectionEquipmentName`.

## [2.0.0] - 2020-07-26

- Rewrite build process to:
  - Pull the latest version of WQX values and simplify future updates
  - Improve maintainability and audit control
- `MonitoringLocationID` is now required
- `MonitoringLocationWaterbody` is now deprecated
- `MethodSpeciation` has new conditional requirements
- `ActivityMediaName` has new allowed values: `Ambient Air`, `Surface Water Sediment`, `Pore Water`, `Ocean Water`
- Additional checks to prevent the common issues people run into surrounding Dissolved Oxygen, Hardness, and others. See `src/logic/ResultValue-*.json`.

## [1.0.0] - 2019-10-12

Starting from US EPA WQX:

- `ProjectName` → `DatasetName` to be more generic.
- `ActivityDepthHeightMeasure` — added maximum restriction due to only recording water samples.
- `ResultAnalyticalMethodName` — added for readability.
- `ResultAnalyticalMethodID` — removed allowed values.
- `LaboratorySampleID` — added to improve metadata.
- `AnalysisStartTimeZone` — changed format to follow ISO 8601 (e.g. `-0600`).
- `ActivityStartTimeZone` / `ActivityEndTimeZone` — removed because they can be inferred from the location.
- `State` and `County` → `MonitoringLocationRegion` to allow for a broader meaning that can be applied internationally.