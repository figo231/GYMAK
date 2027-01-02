# Chat storage on the free plan — measured budget (2026-12-29)

Kareem's worry is that chat makes the database too big. This is what the code
actually allows, what changed, and what stops working at the ceiling.

## What is bounded today (read from the migrations, not assumed)

- A chat photo: at most **204 800 B** (`chat_photos.bytes` check, bucket
  `chat-delivery` `file_size_limit`).
- A voice note: at most **204 800 B** (`chat_voice` / bucket cap).
- Per account: **10 photos and 10 voice notes per 24 h** (the send functions
  count them), 20 messages a minute / 300 a day.
- Server copies do not stay: a photo row expires after **7 days**, and
  `pg_cron` job `gymak-chat-photo-expiry` calls the `chat-photo` cleanup hourly
  (`0048_chat_free_schedules.sql`), so only undelivered/unsaved media occupies
  space at any moment.
- The whole media budget is capped at **400 MB** of the 1 GB free tier
  (`chat_storage_budget_check`, `0047_chat_photo_free_guard.sql`). It counts
  every bucket, avatars and report evidence included.
- An avatar is a single object per account, overwritten in place, ≤ 102 400 B.
- Message rows are small (≤ 2 000 characters) and are **never deleted** — this
  is the only part that grows without a ceiling.

## What changed in this branch

`src/lib/chatPhotos.js`:

| | before | after |
|---|---|---|
| cap used when uploading | 204 800 B | **140 000 B** |
| compression ladder | 1280/.75 → 1024/.65 → 800/.5 → 600/.42 | 1280/.7 → 1280/.6 → 1120/.6 → 960/.55 → 840/.5 → 720/.45 → 620/.4 |
| cap used when opening a photo | 204 800 B | 204 800 B (unchanged) |

The reading cap stays where it was on purpose: every photo already sent is up
to 200 KB and must keep opening. Only new uploads get smaller.

## Numbers (measured, not estimated)

Test image: a photo-like 3024×4032 JPEG (gradients, 1 400 shapes, blur), 915 KB
source, compressed with the same dimensions and qualities the app uses
(LANCZOS resize + JPEG).

| | before | after |
|---|---|---|
| first step that fits | 1280 px q75 → **148 384 B** | 1280 px q72 → 140 527 B (over cap) → 1120 px q66 → **108 400 B** |
| bytes per photo | 148 KB | 108 KB (**−27 %**) |
| worst case per photo | 200 KB | 140 KB (**−30 %**) |
| per user per day, worst case (10 photos) | 2.0 MB | 1.4 MB (**−30 %**) |
| photos the 400 MB budget holds, worst case | 2 048 | 2 995 (**+46 %**) |
| photos the 400 MB budget holds, typical | ≈ 2 830 | ≈ 3 880 (**+37 %**) |

A busy photo (more detail than the sample) lands at 140 KB instead of 200 KB;
a simple one still lands near 100 KB, as before.

## What stops working when the budget fills

`chat_storage_budget_check` raises `photo_storage_full`, which the client shows
as "مساحة الصور المجانية وصلت للحد الآمن" and uploads stop: photos, voice
notes **and** avatars (the guard counts every bucket). Text messages, reactions,
read receipts and push keep working — they cost no storage.

## Not changed, and why

- Voice: the 24 kbps / 200 KB setting lives in the native recorder
  (`VoiceNote` plugin), so lowering it needs a new APK, not a web build.
- Local device copies (`gymak_chat_photos_v1`, `gymak_chat_voice_v1`) are never
  pruned: the server deletes its copy after delivery, so a pruned local file is
  a photo the user loses for good.
- Message retention: deleting old messages is a product decision for Kareem,
  not a cleanup step to take quietly.

## Live totals

The Supabase dashboard did not load usable usage data from the cloud browser
(empty page, twice), so the actual table and bucket sizes are still unmeasured.
The numbers above are the limits and per-item costs the code enforces; getting
the live totals needs either dashboard access that loads or a SQL read.
