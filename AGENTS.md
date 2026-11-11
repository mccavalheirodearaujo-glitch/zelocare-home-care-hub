<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep Firebase configuration and authentication unchanged during UI finalization; existing cloud and legacy browser records must remain intact.
- Use the shared browser-safe ordering helpers for all named lists and evolution histories so cloud refreshes follow the same ordering rules.
- Use Firestore as the only record source in active screens; leave legacy browser records untouched and never migrate them automatically, to avoid mixing demonstration data with real records.
- Store technician-patient relationships in the Firestore vinculos collection with deterministic pair IDs and batched changes so associations sync across browsers without duplicate links.
- Preserve TanStack Start with React and TypeScript; do not claim a Node REST backend because published server execution is not a standalone Node service.
- Never seed or reinsert demonstration records; empty storage must produce empty lists.
- Use responsive labeled tables for patient and technician lists so all fields and actions remain accessible without horizontal scrolling.
- Technician access contracts live in a browser-safe module; they are UX checks only and must never replace deployed Firebase authorization rules, because client checks are bypassable.
