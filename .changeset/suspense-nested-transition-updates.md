---
'@tanstack/redact': patch
---

Show ready content again when nested Suspense boundaries wait at the same time, and hide the fallback of an inner boundary while its outer boundary waits.

Apply `startTransition` updates of components that a waiting Suspense boundary hides, instead of losing them or repeating the update without end.
