# Test and production

Your app has a test registration, from its draft on, and a production one, made when Pickatale first publishes it. Each is a registration of its own, with its own Client ID and deployment.

| Registration | Who sees it in Apps | On the card |
| --- | --- | --- |
| Test | Once it is Approved for testing: Pickatale admins, you and its developers (teachers of your school you add to it) and test schools. Off again once it is published. | A Test chip |
| Production | Live in your school: that school’s teachers only. Live in all schools: every school with Apps. | Nothing extra |

A school sees published apps only with Pickatale's Third-party apps setting, and its teachers make and submit apps only with the App submissions setting: a school can have either one without the other, and a Pickatale admin turns them on. Your app's page in **My app submissions** gives each pair in its **Identifiers** panel: the test one from the draft on; once published, production's Client ID and the Deployment ID launches use (an app published to one school uses that school's deployment; to every school, the platform-wide one). An app a Pickatale admin added is published by the admin, who gives you its pairs.

One server can answer for both: with the SDK, give `registrations: [{ clientId, deploymentId }, …]` instead of `clientId` and `deploymentId`. Pickatale names the registration at each sign-in, the SDK checks the launch against that one, and `launchOf(req).platform` says which it was. Without the SDK, keep both pairs and pick the one the login's `client_id` names.
