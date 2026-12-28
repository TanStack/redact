---
'@tanstack/redact': patch
---

Server rendering no longer writes a function `action` or `formAction` into HTML as source text. Like React, it writes a placeholder URL that stops the browser from submitting the form before hydration.
