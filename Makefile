# The pipeline's own site: the demo board at / and these docs at /docs/.
SITE_BASE ?= /42-pipeline

.PHONY: board board-serve docs docs-serve site e2e og help

board:			## build the demo board into apps/dashboard/dist/
				cd apps/dashboard && npm ci && npm run build

board-serve:	board  ## the board on http://localhost:8010
				cd apps/dashboard/dist && python3 -m http.server 8010

docs:			## build the docs site into website/out/
				cd website && npm ci && DOCS_BASE_PATH=$(SITE_BASE)/docs npm run build

docs-serve:		## docs with live reload on http://localhost:3000
				cd website && npm ci && DOCS_BASE_PATH= npm run dev

site:			board docs  ## board at /, docs at /docs/, in site/ as deployed
				rm -rf site && cp -r apps/dashboard/dist site && cp -r website/out site/docs

e2e:			site  ## Playwright on site/ served under the real base path
				cd apps/dashboard && npx playwright test

og:				## re-render the preview cards (needs Playwright's Chromium)
				cd apps/dashboard && npm run og

help:			## list the targets
				@grep -E '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/'
