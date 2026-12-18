---
'@tanstack/redact': patch
---

Re-render context readers inside a suspended Suspense boundary when a provider change commits before the boundary retries, instead of resolving the boundary with the old context value.
