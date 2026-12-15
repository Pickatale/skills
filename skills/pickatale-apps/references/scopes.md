# Scopes and what teachers see

Every app knows who opened it and with which class (`context`). Anything more through the bridge is a scope your registration asks for. The first time a teacher opens your app, Pickatale asks them in its own words, *“<Your app> would like to:”* with the list below, and **Allow** or **Not now**. Allow is remembered for that teacher and app, and can be taken back from your app's card (**Remove access**); Not now opens your app without them and asks again next time. Pupils are never asked.

| Scope | What the teacher reads | Methods |
| --- | --- | --- |
| `context` | Know your name, your role and the class you open it with | context.get (and the ui and feedback methods) |
| `classes:read` | See your classes' names and how many pupils each has | classes.list |
| `roster:read` | See your pupils' first names and last initials, linked to the codes the app has for them | roster.list |
| `books:read` | Search Pickatale books and open them in Pickatale's reader | books.search, books.open |
| `assignments:read` | See the books assigned to your classes and how far pupils are | assignments.list |
| `assignments:write` | Ask to assign books to your classes (you confirm each one) | assignments.create |
| `progress:write` | Save your class's activity results in Pickatale | progress.report |
