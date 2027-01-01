---
"@tanstack/redact": patch
---

Skip render work in a resolved Suspense boundary when its children stay the same. Pending state and context updates still render inside the boundary.
