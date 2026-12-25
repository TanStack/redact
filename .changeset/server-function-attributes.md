---
'@tanstack/redact': patch
---

Server rendering no longer writes function values, such as a function `action` or `formAction`, into HTML attributes as source text. They are left out, as in React.
