---
"@tanstack/redact": patch
---

Keep updates in other roots moving when removing a DOM node fails, and report the error to the nearest boundary or the affected root.

Report each failed DOM removal to the same error boundary when several fail during one update.
