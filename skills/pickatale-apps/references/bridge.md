# The bridge API

Inside Pickatale's frame your page talks to Pickatale through the bridge: versioned messages that Pickatale checks in the page and again on its API. The browser SDK wraps them in promises. Load it from Pickatale (`https://teacher-api.pickatale.com/apps/sdk/v1/pickatale-apps-sdk.js`, allow that origin in your `script-src`) or serve the copy in the package (`@pickatale/apps-sdk/client`). A teacher's launch may call every method its scopes allow. A pupil's launch (an app their teacher turned on for the class) may call context.get, progress.report, ui.toast, ui.resize, ui.navigate, ui.return; anything else is refused.

In your page:

```js
// In your page, after the SDK's <script>: Pickatale's bridge.
pickatale.configure({ origin: 'https://app.pickatale.com' });

const { user, class: chosen } = await pickatale.context.get();
const { books } = await pickatale.books.search({ query: 'ship', limit: 5 }); // scope books:read

try {
  // Pickatale asks the teacher in its own dialog (scope assignments:write).
  await pickatale.assignments.create({
    classId: chosen.id,
    bookIds: [books[0].id],
    dueDate: '2027-01-15',
  });
  await pickatale.ui.toast(`Assigned to ${chosen.name}`);
} catch (error) {
  if (error.code === 'declined') {
    // The teacher pressed Cancel.
  } else if (error.code === 'consent_required') {
    // The teacher has not allowed this scope yet: Pickatale asks again next time.
  } else {
    throw error;
  }
}
console.log(`${user.name} has ${books.length} books about ships`);
```

To pin it, load the version instead (`https://teacher-api.pickatale.com/apps/sdk/v1.0.0/pickatale-apps-sdk.js`, which never changes) with an `integrity` of `sha384-` and what `curl -s https://teacher-api.pickatale.com/apps/sdk/v1.0.0/pickatale-apps-sdk.js | openssl dgst -sha384 -binary | openssl base64 -A` prints, and `crossorigin="anonymous"`. `v1` follows the latest 1.x. Either way the file talks only to Pickatale's web origin, written into it; a copy you serve yourself needs `pickatale.configure({ origin })`.

## Methods

| Call | Params (the message) | Scope | Answer |
| --- | --- | --- | --- |
| `context.get()` | `none` | none | { user: { sub, name, role }, class: { id, name } \| null, locale }; in a pupil's launch role 'pupil', no name, locale null |
| `classes.list()` | `none` | classes:read | { classes: [{ id, name, pupilCount }] } |
| `roster.list(classId)` | `{ classId }` | roster:read | { pupils: [{ id, name }] }: each id is the pupil's sub in their own launch of your app; first name and last initial, never an e-mail or a surname, a repeated one numbered in the list's order (Sam P., Sam P. (2)) |
| `books.search({ query, language?, level?, ageMin?, ageMax?, limit? })` | `{ query, language?, level?, ageMin?, ageMax?, limit? }` | books:read | { books: [{ id, title, coverUrl, level, language }] }, at most 20 |
| `books.open(bookId)` | `{ bookId }` | books:read | { opened: true, bookId }: Pickatale's reader opens over your app |
| `assignments.create({ classId, bookIds, dueDate?, title?, pupilIds? })` | `{ classId, bookIds, dueDate?, title?, pupilIds? }` | assignments:write | { assignmentId, assignmentIds } once the teacher presses Assign in Pickatale's dialog (which names the pupils); declined on Cancel. Up to 10 books, dueDate YYYY-MM-DD, pupilIds from roster.list (the whole class without them). Assigning a book the class already has replaces that assignment (its pupils and due date): the dialog tells the teacher what changes, and assignmentId stays the same |
| `assignments.list(classId)` | `{ classId }` | assignments:read | { assignments: [{ id, bookId, title, dueDate, progress: { notStarted, reading, finished } }] } |
| `progress.report({ activity, score, maxScore, completed, pupilId? })` | `{ activity, score, maxScore, completed, pupilId? }` | progress:write | { saved: true }: the card shows “Your class: N activities completed this week”. pupilId (from roster.list, a teacher's launch) files it for that pupil (“Your pupils: …”); a pupil's launch reports for themselves |
| `ui.toast(message)` | `{ message }` | none | { shown: true, message }: Pickatale's toast, after your app's name (140 characters) |
| `ui.resize(height)` | `{ height }` | none | { height }: the frame’s height in pixels, 200 to 4000 |
| `ui.navigate(path)` | `{ path }` | none | { path }: Pickatale's address becomes /apps/<your app>/<path> (no query, no . or ..). Reloading or sharing that address launches your app with it: the custom claim pickatale_path, launchOf(req).path with the SDK |
| `ui.return()` | `none` | none | { }: back to Pickatale's Apps page |
| `feedback.open()` | `none` | none | { opened: true }: Pickatale’s rating dialog for your app, once per visit (refused when Pickatale already asked in this visit) |

Ids (classes, pupils, assignments, the user) are made for your app: stable for you, different for every other app. Your session: `session.token()`, `session.signedIn()` and `session.fetch(url, init)`, which sends it to your server as `Authorization: Bearer`.

## Errors

A refused call rejects with a `PickataleError`. Branch on its `code`; its `message` is a sentence for people.

| code | When |
| --- | --- |
| `unknown_method` | No such method in this version. |
| `invalid_params` | The params do not fit the method: its row above says what it takes. |
| `scope_not_declared` | Your registration does not ask for the method’s scope. |
| `consent_required` | The teacher has not allowed the scope (yet): Pickatale asks again next time. |
| `rate_limited` | Too many calls this minute. |
| `not_found` | No such class, book or assignment for this teacher. |
| `declined` | The teacher pressed Cancel in Pickatale’s dialog. |
| `refused` | Not now: a second request while one waits, a second rating in one visit, or a method a pupil's launch may not call (“Not for pupils”). |
| `failed` | Pickatale could not do it; try again later. |
| `timeout` | No answer in time (15 seconds; 15 minutes for a dialog). |
| `no_platform` | The page is not inside Pickatale. |
| `no_session` | session.fetch on a page not opened from Pickatale. |

## Limits

120 calls a minute per teacher and app; ui.toast 5, assignments.create 10, progress.report 30 a minute. Every call is audited.

## The messages under the SDK

To `window.parent`: `{ subject: 'pickatale.books.search', message_id, v: 1, params }`. Pickatale answers your origin only, with `{ subject: 'pickatale.books.search.response', message_id, v: 1, result }` or `{ …, error: { code, message } }`. Messages from anything but the frame Pickatale opened, or from an origin you did not register, get no answer.
