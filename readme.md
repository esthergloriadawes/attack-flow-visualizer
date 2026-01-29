# Attack Flow Visualizer

Interactive web app for exploring security report data as an attack-flow graph and an entity relationship graph. Upload a JSONL report, then switch between MITRE ATT&CK technique mapping and a force-directed entity view.

## Features
- Upload JSONL reports and preview report metadata
- Attack Flow view with MITRE ATT&CK technique mapping
- Entity Graph view for subjects/objects relationships
- Client-side parsing (no upload server required in dev)

## Tech stack
- React + Vite
- TypeScript
- Tailwind CSS + Radix UI
- React Flow + D3
- Express (production static server)

## Getting started

Requirements:
- Node.js 18+
- pnpm 10+

Install dependencies:

```bash
pnpm install
```

Run dev server:

```bash
pnpm dev
```

Open the app at `http://localhost:5173` (Vite default) or the printed dev URL.

## JSONL input format
The app expects **one JSON object per line**. Each object should include the following shape (fields can be empty arrays):

```json
{
  "text": "<raw report text>",
  "spo_list_pred": [
    {
      "subject": "<entity name>",
      "subject_type": "<entity type>",
      "predicate": "<relationship>",
      "object": "<entity name>",
      "object_type": "<entity type>"
    }
  ],
  "mitre_technique_list_pred": [
    {
      "technique_id": "T1059",
      "technique_name": "Command and Scripting Interpreter",
      "tactics": ["Execution"],
      "is_subtechnique": false,
      "confidence": "high",
      "evidence": "<supporting excerpt>"
    }
  ]
}
```

Notes:
- File extensions accepted: `.jsonl`, `.json`, `.txt`
- The UI currently visualizes the **first** JSONL record in the file.

## Scripts

```bash
pnpm dev       # Vite dev server
pnpm build     # Build client and server bundle
pnpm start     # Run production server (serves dist/public)
pnpm preview   # Preview built client
pnpm check     # Typecheck
pnpm format    # Prettier
```

## Production build

```bash
pnpm build
pnpm start
```

Server runs on `http://localhost:3000` by default. Set `PORT` to override.

## Project structure

- `client/` Vite React app
- `server/` Express static server
- `shared/` Shared types/utilities (if any)

## License
Esther Gloria Dawes