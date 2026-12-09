# [Clock Changes](https://coolcode.ca/clockchanges/)

By Jeffrey Dyer. Replay a civil time change, compare three clocks and investigate a local time that occurred twice or never occurred.

<!-- coolcode:guide -->
Start in St. John’s on October 30, 1988. Press Replay jump and watch Sunday turn back into Saturday. Check the suggested local time to see both matching UTC instants. Try Samoa to find a missing Friday. Choose another zone and year to see every transition in that year.
<!-- /coolcode:guide -->

For zones included in the Data Drawer clocks collection, the history link compares January and July offsets. Keep the zone list in web/app.mjs aligned with that collection when expanding it.

## Evidence and privacy

This is a fixed reconstruction from the public-domain [IANA tzdata 2026f](https://data.iana.org/time-zones/releases/tzdata2026f.tar.gz) release. Each row in web/zones.json gives an inclusive UTC start in POSIX seconds, the signed offset in seconds and the abbreviation. Equal tables share storage. Zone names remain independently selectable. The conversion tries each distinct offset and checks that the resulting instant maps back to the requested local time. The first row is a range boundary. Label changes with equal offsets are shown separately from jumps. No leap seconds. Pre-1970 records may be incomplete and historical local practice may differ within a modern zone. Future dates reflect published rules in this edition.

City shortcuts are a selection and adaptation of [GeoNames cities500](https://download.geonames.org/export/dump/cities500.zip), downloaded 2026-12-09 UTC, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The zone label identifies the actual clock used. Searches stay in the browser. The share fragment contains zones and the replay position. CoolCode’s shared page counter does not need those choices.

## Expand or customize

For an updated edition download the desired IANA tzdata tarball and GeoNames ZIP. With Python 3.12 and zic installed, run `python scripts/compile_zones.py tzdata2026f.tar.gz cities500.zip`. Adjust the population or country selection there for additional shortcuts, or add a named-zone example and UTC instant to web/app.mjs. Each export includes input hashes. Review changed historical transitions and update the edition here. This reference edition changes on review, independently of the timezone database installed on a visitor’s computer.

Run `node --test tests/*.test.mjs`, `python -m unittest discover -s tests -v`, and `python scripts/build.py`. Preview with `python -m http.server -d dist`. Install tests/browser-requirements.txt and Playwright Chromium, then run `python tests/browser_smoke.py`. Push the reviewed files to main. GitHub Actions tests and publishes Pages. Run the browser check again with CHECK_URL=https://coolcode.ca/clockchanges/.
