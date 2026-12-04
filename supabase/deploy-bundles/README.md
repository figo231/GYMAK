# Deployed edge-function bundles (2026-12-04)

These are the exact single-file bundles deployed through the Supabase dashboard editor,
because that editor takes one self-contained file per function. The source of truth stays
`supabase/functions/<name>/` in this repo; regenerate a bundle with:

    ./node_modules/.bin/esbuild supabase/functions/<name>/index.ts --bundle --format=esm \
      --platform=neutral --target=deno1 --external:https://* --outfile=supabase/deploy-bundles/<name>.ts

sha256 of what was deployed:
- dispatch-scheduled.ts        ca6ccac959c25b59794f3e89ea26b58ad06d9a47c66cc82330861e642edd5136
- dispatch-batch.ts            1b371b3c9dcacc8bf0d2d0cdc894880a23a70d8e4ce307d0ecf5df8db530d1bc
- retry-failed-deliveries.ts   5b79ddd3cd2b6e379eda65c6a4fadc2984a588b3362e8ceeb039158c511b2028
