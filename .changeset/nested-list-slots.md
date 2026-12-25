---
'@tanstack/redact': patch
---

Give each nested child array or iterable its own slot, as React does. Unkeyed siblings after a `.map()` list keep their state when the list changes length, sibling lists that reuse the same keys no longer leave orphaned DOM nodes, and a focused input inside a top-level iterable keeps its value and focus across updates.
