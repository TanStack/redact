---
'@tanstack/redact': patch
---

Synthetic events no longer read Firefox's deprecated `mozPressure` and `mozInputSource` getters, so handling a click in Firefox no longer logs deprecation warnings.
