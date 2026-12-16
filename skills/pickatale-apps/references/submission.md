# Submitting your app

You need a Pickatale teacher account at a school that has Pickatale's App submissions setting. Without it there is no **My app submissions**: ask your Pickatale contact, or Contact support in Pickatale, to turn it on for your school.

You submit from **Apps** → **My app submissions** → **Submit an app**, as one of two kinds:

- **An app on the web**: it runs on your own server and signs teachers in with LTI 1.3. Paste its configuration JSON (the document itself: the form does not fetch a URL, so open yours and copy what it shows) and press **Fill the form**, or fill in its listing and LTI addresses.
- **An HTML app**: one `.html` file of up to 5 MB, which Pickatale hosts (see [HTML apps](html-apps.md)). If Submit an app does not offer this option, build an app on the web instead.

It stays a draft, seen only by you and its developers, until its checks pass and you submit it for review. A Pickatale reviewer then decides, and you follow every step on your app's page. An app that registers itself with a link ([Dynamic Registration](dynamic-registration.md)) is added by a Pickatale admin instead.

## Step by step, in Pickatale

1. Sign in to `https://app.pickatale.com` as a teacher. In the menu on the left press **Apps**, then **My app submissions** (if your school only makes apps, **Apps** opens it directly), then **Submit an app**.
2. If Pickatale asks *What are you sending?*, choose **An app on the web** or **An HTML app**.
3. An app on the web: paste its configuration JSON under *Start from your app's configuration*, press **Fill the form**, check the fields, then **Save draft**. An HTML app: its name, its file, then **Save draft**.
4. The app's page opens. An app on the web: in **Identifiers**, copy *Test: Client ID* and *Test: Deployment ID* into the app's settings and restart it.
5. Under **Checks**, press **Run checks**. Each one that fails says why. Fix it and run them again until all five pass.
6. Press **Submit for review** and wait for Pickatale. The status becomes *Approved for testing* (or *Changes requested*, with a message).
7. Press **Open in test**. Your app opens inside Pickatale with you signed in.
8. When it is ready, press **Request publishing**, choose **Teachers in my school** or **Every school with Apps**, and press **Request**. Once it is live, add the production Client ID and Deployment ID from **Identifiers** to the app's settings.

## Your Client ID and Deployment ID

Your app's page in **My app submissions** shows them in its **Identifiers** panel: the test registration's pair from the draft on (the checks sign in with it), and once your app is published, production's Client ID and the Deployment ID launches use. An app published to one school uses that school's deployment; an app published to every school, the platform-wide one. Give your app the pair of the registration it serves; one server can serve both registrations (`registrations`, see [Test and production](environments.md)).

## Automatic checks

An app on the web passes five, run the way a teacher would open it:

- Its public keys load (Pickatale reads them at its JWKS URL).
- Its sign-in start sends the sign-in back to Pickatale. Give your app the draft's Client ID and Deployment ID first: without them the SDK answers 503 (`not_configured`).
- It asks for its own registered redirect URI.
- Its launch page refuses a visit without a Pickatale sign-in: an app that opens for anyone with the link is not published.
- Its pages allow Pickatale to show them (`frame-ancestors` names Pickatale's web origin): otherwise teachers would see a blank app.

An HTML app passes five too, read from its file:

- It is one HTML file under 5 MB.
- It does not call `window.claude`.
- It loads and calls nothing outside the file (Pickatale's SDK aside).
- No form sends anything outside the app.
- It loads no tracking or analytics script.

**Run checks** runs them again after you fix something; **Submit for review** needs them all passed on what you saved last.

## Statuses

| Status | What it means | What you can do |
| --- | --- | --- |
| Draft | Not sent yet: only you and its developers see it. | Edit it, Run checks, Submit for review, Archive. |
| In review | Pickatale is reviewing it. | Withdraw it: it goes back to a draft. |
| Changes requested | The reviewer’s message says what to change. | Edit it, run the checks and Resubmit. |
| Rejected | Not approved; the reviewer’s message says why. It is not reviewed again. | Archive it. |
| Approved for testing | Its test version is on: you, its developers and test schools open it from Apps. | Open in test; Request publishing, for your school or every school with Apps. |
| Publishing requested | You asked for your school or for every school with Apps; Pickatale reviews your request before it publishes it. | Cancel request. |
| Live in your school | Teachers of your school can open it, and no one else. | Open in Apps, Make a new version, Unpublish. |
| Live in all schools | Teachers of every school with Apps can open it. | Open in Apps, Make a new version, Unpublish. |
| Unpublished | Nobody can open it. | Publish again, Make a new version, Archive. |
| Suspended | Pickatale took it off everywhere after a problem and wrote why. Only Pickatale can lift it. | Read the reason. |
| Archived | Off, and listed under Archived at the end of your list. Only Pickatale can restore it. | Nothing. |

A new version (**Make a new version**) is a draft you edit, check and submit as before; teachers keep the published one until Pickatale publishes the new one. A version that adds a scope asks every teacher again. Add a teacher of your school as a developer by the email they sign in with: they see and edit the app as you do.
