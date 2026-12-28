# Finding a coach or a doctor inside GYMAK — audit and smallest build (2026-12-28)

Scope: can a normal user find a coach or nutrition doctor in the app and start
talking to them without Kareem doing anything per user? Read-only audit of the
code that exists today, then the smallest complete slice that ships on
`feat/coach-discovery-2026-12-28`.

## What already works (verified in code, not assumed)

- `/professionals` (`src/pages/Professionals/Professionals.jsx`) lists people from
  `professional_directory_v2`, filters all / coach / doctor, and is reachable
  from the chat tab (`BottomNav` matches `/professionals`) and from the chat
  inbox "جديد" panel.
- A user sends a contact request (`professional_request_send`), sees its status
  on the card, and can cancel it. Requests are rate-limited to 10 a day.
- The professional answers from the same page (`professional_request_answer`),
  and the chat tab shows incoming pending requests above the threads.
- Accepting opens a private chat (`chat_start_v2`); the trainee's training data
  is never shared by the request itself.
- A professional is listed only when the owner gave the role **and** their card
  is published.

## What is actually missing, numbered

1. **No search in the directory.** Only the three kind filters exist, so a user
   who wants "تخسيس" or a specific name has to read every card.
   Fix: filter by name + bio with loose Arabic matching, pulling another page
   while the search is empty. Size: S. **Built in this branch.**
2. **The card says almost nothing.** `professional_cards` carries a name and a
   free-text bio: no specialty, session type, languages, city or price, so a
   user cannot choose by need and the directory cannot be filtered by goal.
   Fix: add nullable columns + chips in the owner form + filters. Size: M,
   needs a migration and Kareem's approval.
3. **Nothing tells a user whether the professional is around.** The card shows
   the verification badge only.
   Fix: show the last-seen line when the professional made it visible
   (`chat_peer_presence`), and nothing when they hid it. Size: S.
4. **A new request does not notify the professional.** `chat_push_queue` only
   fires on messages (`0046`), so a coach learns about a request only by
   opening the page.
   Fix: enqueue a queue row on `professional_requests` insert, same shape as a
   message push, generic text only. Size: S, needs a migration and approval.
5. **Applying to become a coach/doctor is buried in the chat tab.**
   `RoleRequestPanel` lives in the chat inbox; the directory, where a user
   looking for professionals actually lands, never mentions it.
   Fix: link the panel from the directory. Size: S. **Built in this branch.**
6. **No count anywhere.** A pending request is visible only on `/professionals`;
   neither the chat tab nor the bottom nav carries a number.
   Fix: reuse the existing unread badge for pending incoming requests. Size: S.

## What this branch ships (item 1, smallest complete slice)

- `src/lib/professionalSearch.js`: Arabic-loose normalisation (tashkeel, tatweel,
  hamza forms, ta marbuta), all-words match over name + bio, a filter that drops
  rows without an account, and the paging rule (pull one more page only while a
  search is empty-handed, at most three times).
- `Professionals.jsx`: a search field above the kind filters, the filtered list,
  and a separate "nothing matched" state so an empty result never reads as
  "no professionals exist".
- `tests/professional-search.test.js`: 7 cases over the matching and the paging
  rule, plus source checks that the page uses them.
- The directory now links `RoleRequestPanel` (item 5), so someone who wants to
  be listed can apply from the page where a user looks for professionals
  instead of only from inside the chat tab.

## Not done, on purpose

- No new tables, no columns, no publish, no merge.
- Items 2, 4 need a database migration, which needs Kareem's approval.
- Items 3 and 6 are small and client-only; they are the next slice.
