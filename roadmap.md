# Roadmap

- [x] Review and approve compatible identity/signature changes; add tested local access contracts without changing administrative flows
- [ ] Create the isolated mobile technician environment sharing the existing Firebase (blocked at the approved security prerequisite: administrative credentials were not supplied and current published rules are unavailable)
- [ ] Enforce technician-only linked-patient access and own-evolution writes in Firebase while preserving administrative access (requires access to current published rules and authorized accounts)
- [ ] Validate technician login, linked patients, signed evolution creation, administrative readback and denied access with real authorized accounts

- [x] Make dashboard counts and latest evolutions dynamic
- [x] Standardize patient statuses and fit patient table on desktop
- [x] Add technician create, list, edit, and delete with localStorage
- [x] Add evolution create, list, view, and edit with localStorage
- [x] Fix the technician parent route so list, create, and edit pages render correctly
- [x] Keep patient actions visible by tightening only the table layout
- [x] Verify technician CRUD persistence and patient table width in the browser
- [x] Use Firestore exclusively in lists, forms, indicators and relationships; preserve legacy browser storage without displaying or migrating it
- [x] Remove remaining demonstration lists and replace fixed profile information with authenticated account data
- [x] Verify ordering, date filters, compilation and public navigation at desktop, tablet and phone widths
- [ ] Verify authenticated CRUD, cross-browser persistence, authenticated layouts and deployed Firestore permissions; identify possible test records for confirmation (blocked by unavailable authorized Firebase session and Console rules access)
- [x] Document implemented technologies and architecture/security limitations without adding Node/REST or changing frameworks
