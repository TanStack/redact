---
'@tanstack/redact': patch
---

Match React by skipping blur handlers during DOM mutations. In Chrome, removing a focused input can otherwise run its `onBlur` handler during the same commit.
