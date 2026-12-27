---
'@tanstack/redact': patch
---

Hiding a `<form>` inside `<Activity mode="hidden">` no longer throws when the form has a field named `style`, which shadows `form.style`. Redact now handles it as React does.
