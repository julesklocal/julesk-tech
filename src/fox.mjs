import { guideFor } from './db.mjs';

// Fox: prepares an editable draft reply from the category's guide. Staff
// always review and edit before Lynx/approve makes it visible to the customer.
export function draftReply({ ticket, staffName }) {
  const guide = guideFor(ticket.category);
  const firstName = ticket.name.split(' ')[0];
  const tips = guide ? guide.tips : 'Thanks for reaching out — we will take a look and follow up here shortly.';

  return [
    `Hi ${firstName},`,
    '',
    `Thanks for reaching out about "${ticket.subject}".`,
    '',
    tips,
    '',
    "Let us know if that resolves it or if you're still running into trouble.",
    '',
    staffName
  ].join('\n');
}
