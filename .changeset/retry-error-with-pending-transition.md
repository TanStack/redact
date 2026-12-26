---
'@tanstack/redact': patch
---

Retry a render that throws once with the root's pending transition before reporting the error, like React. An urgent update that only works together with a waiting transition now shows the Suspense fallback instead of emptying the root.
