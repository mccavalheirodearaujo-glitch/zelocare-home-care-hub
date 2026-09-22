# ZeloCare functional prototype expansion

## Implementation
- Replace fixed dashboard metrics and recent-evolution rows with values derived from the prototype’s localStorage-backed patient, technician, and evolution records.
- Standardize patient statuses to Ativo, Internado, Óbito, and Suspenso across persisted data, forms, lists, and dashboard counts.
- Compact the patient table so all requested columns and actions fit a typical desktop content area without horizontal scrolling.
- Add localStorage-backed technician creation, listing, editing, and confirmed deletion, preserving CPF, date, and phone validation patterns.
- Add localStorage-backed evolution creation, listing, full-detail viewing, and editing without deletion; populate patient and technician selectors from current records.
- Keep Users unchanged, Vínculos hidden, and all existing patient, login, signature, masks, and navigation behavior intact.

## Technical details
- Add focused data modules for technicians and evolutions, including fictional seed rows plus persisted overrides without duplicate display.
- Add route files for technician and evolution create/edit/detail views, matching TanStack route IDs and rendering child content through layout outlets.
- Use storage events/custom events or route remount reads so dashboard and lists reflect changes immediately after navigation.

## Validation
- Test the full demonstration flow: create patient, create technician, register evolution, view and edit it, then confirm dashboard totals and recent rows update.
- Confirm patient edit/delete remains functional, allowed statuses are exact, and patient CPF remains one line without desktop horizontal scrolling.
