// Openings and suspensions that the sources don't show, up to 22 December 2026, for the notes. Lines that closed are in left-out.mjs.
// The sources' dates: National Transit Map compiled 23 September 2026 (from agencies' timetables of earlier dates), Amtrak Routes
// updated 12 May 2026.
// en and type: a line of lines.mjs. kind: 'opened' (an extension the source lacks) or 'suspended' (no trains now, not formally ended).
// what: one sentence for the note. date: when it happened.
export const changes = [
  { en: 'Red Line', type: 'stlouis', kind: 'opened', date: '2026-11-30', what: 'Extended 5.2 miles east from Shiloh-Scott to MidAmerica St. Louis Airport on 30 November 2026.', source: 'https://scctd.org/midamerica-st-louis-airport-metrolink-extension-2/' },
  { en: 'Skyway', type: 'jacksonville', kind: 'suspended', date: '2026-10-30', what: 'No trains since 30 October 2026: the Skyway stopped for lack of staff, three days before a planned pause to save money, with no date to reopen.', source: 'https://www.actionnewsjax.com/news/local/jta-shuts-down-skyway-earlier-than-planned-over-staffing-issues-no-reopening-date-announced/3JKR5AEACZCT5BOOYU3L6RO6OY/' },
  { en: 'Capitol Limited', type: 'cr', kind: 'suspended', date: '2024-11-10', what: 'Since 10 November 2024 Amtrak has combined it with the Silver Star as the Floridian, for a limited time.', source: 'https://media.amtrak.com/2024/09/amtrak-launching-the-floridian-with-daily-service-between-chicago-and-miami/' },
  { en: 'Silver Star', type: 'cr', kind: 'suspended', date: '2024-11-10', what: 'Since 10 November 2024 Amtrak has combined it with the Capitol Limited as the Floridian, for a limited time.', source: 'https://media.amtrak.com/2024/09/amtrak-launching-the-floridian-with-daily-service-between-chicago-and-miami/' },
];
