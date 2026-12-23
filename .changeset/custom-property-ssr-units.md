---
'@tanstack/redact': patch
---

Server rendering no longer adds `px` to numeric CSS custom properties such as `style={{ '--h': 262 }}`, so they hydrate without a style mismatch, matching React.
