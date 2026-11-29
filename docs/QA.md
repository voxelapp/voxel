# QA

`npm run qa` builds the app and walks ten pages in light and dark at 1351 px and in dark at 390 px. It exits with an error when it finds text under 4.4:1 contrast, clipped text without an ellipsis, content past the window edge or a horizontal scrollbar. It needs Chrome at /usr/bin/google-chrome and puppeteer-core installed.

`npm test` runs the unit tests.
