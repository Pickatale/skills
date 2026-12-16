# HTML apps (made with Claude)

If **Submit an app** does not offer **An HTML app**, build [an app on the web](quickstart.md) instead.

A single `.html` file, such as a quiz or a game you made with Claude, can be an app with no server of your own. Pickatale hosts it on an origin of its own and serves it only after a signed launch, so it opens only from Apps.

sound-quiz.html:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Sound quiz</title>
    <script src="https://teacher-api.pickatale.com/apps/sdk/v1/pickatale-apps-sdk.js"></script>
    <style>
      body {
        font-family: system-ui, sans-serif;
        margin: 2rem;
      }
      button {
        font-size: 1.25rem;
        padding: 0.75rem 1.5rem;
      }
    </style>
  </head>
  <body>
    <h1>Which word starts with "sh"?</h1>
    <p id="who">Open this app from Pickatale.</p>
    <button type="button" data-word="ship">ship</button>
    <button type="button" data-word="chip">chip</button>
    <script type="module">
      const { user } = await pickatale.context.get();
      document.getElementById('who').textContent = `Good luck, ${user.name ?? 'reader'}!`;
      document
        .querySelectorAll('button')
        .forEach((button) =>
          button.addEventListener('click', () =>
            pickatale.ui.toast(
              button.dataset.word === 'ship' ? 'Yes! Ship starts with sh.' : 'Try again.',
            ),
          ),
        );
    </script>
  </body>
</html>
```

## The rules

- One file, under 5 MB: styles and scripts inside it, images as data URLs.
- **No `window.claude`.** An artifact made in Claude can call `window.claude.complete()`, which exists only inside Claude; in Pickatale the call fails and your app breaks. The automatic check refuses a file that uses it: replace those calls with fixed content.
- It may load exactly one script from outside: Pickatale's SDK (`https://teacher-api.pickatale.com/apps/sdk/v1/pickatale-apps-sdk.js`), which the check allows. Nothing else outside the file: no other script, style, font or image host, and no call to any server (`connect-src 'none'`).
- It runs in a sandboxed frame with no storage: `localStorage` and IndexedDB throw. Keep its state in memory, or ask the bridge again.
- No form that posts outside the app, and no tracking or analytics scripts.
- Context only: `context.get` and the `ui` methods. Other scopes are for apps with a registration of their own.

## Submit it

From **Apps** → **My app submissions** → **Submit an app** → **An HTML app**: its name, the file and, if you like, a description. That choice is offered only where Pickatale hosts apps. Five checks run on the file (see [Submitting your app](submission.md)), and you can replace the file while it is a draft or changes were asked for.

Once published, its card says *Made by a teacher*, with your first name and last initial. You ask for your school (*Live in your school*: its teachers only) or every school with Apps (*Live in all schools*), and Pickatale reviews your request before it publishes it. A new version goes to review while the published one keeps serving.
