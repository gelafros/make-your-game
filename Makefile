PORT ?= 8080

.PHONY: run serve

run: serve

serve:
	@echo "Serving at http://localhost:$(PORT)"
	@python3 -m http.server $(PORT)
