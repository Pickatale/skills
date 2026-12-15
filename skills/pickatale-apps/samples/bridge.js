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
