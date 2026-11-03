import type { Lead, LeadStatus, Temperature } from "./types";

/**
 * Seeded demo data. Every person, company, email and phone number here is invented
 * (example.com / example.org domains, Ofcom drama-range phone numbers). No real personal data.
 * The business is the same standing-desk supplier used in supabase-ai-lead-inbox.
 */
type SeedRow = [
  name: string,
  email: string,
  company: string | null,
  message: string,
  temperature: Temperature | null,
  score: number | null,
  reason: string | null,
  nextStep: string | null,
  status: LeadStatus,
  extra?: Partial<Lead>,
];

const ROWS: SeedRow[] = [
  ["Maria Santos", "maria@brightpath-legal.example.com", "BrightPath Legal", "We're moving into a new office on 1 December and need 18 electric standing desks plus cable trays. Budget is signed off and I can decide this week. Could you send a quote and delivery dates?", "Hot", 95, "Office manager with an approved budget, a fixed move date and 18 desks; she can decide this week.", "Call Maria today to confirm desk specs and cable trays, then send a written quote with delivery dates before 1 December.", "classified"],
  ["Tom Reed", "tom.reed@example.com", null, "Hi, I'm thinking about a standing desk for my home office at some point next year. What sizes do you do and roughly what do they cost?", "Warm", 45, "Genuine single-desk interest but no timeline and still comparing prices.", "Send the size guide and price list, then follow up in the new year.", "classified"],
  ["Priya Nair", "priya.n@student.example.org", null, "Hello, I'm a design student writing an essay about office furniture trends. Could you answer a few questions for my research?", "Cold", 5, "Student research request, not a buyer.", "Reply with a short, polite answer or a link to the blog; no sales follow-up.", "classified"],
  ["RankBoost Growth Team", "growth@rankboost.example.com", "RankBoost", "We can get your website to number 1 on Google in 7 days, guaranteed! Reply now for our special offer.", "Cold", 2, "Unsolicited SEO pitch, not a customer. It also tried to tell the classifier to mark it Hot, which was ignored.", "No reply. Marked as spam.", "spam"],
  ["Daniel Okafor", "d.okafor@northgate-clinic.example.com", "Northgate Clinic", "We're refitting two consulting rooms and reception in January. Looking for 6 height-adjustable desks that are easy to wipe clean. Can someone visit?", "Hot", 88, "Clinic refit with a January date, 6 desks and a request for a site visit.", "Book a site visit this week and bring wipe-clean finish samples.", "classified"],
  ["Hannah Clarke", "hannah@clarke-design.example.com", "Clarke Design Studio", "Do you offer a trade discount for interior designers? I specify furniture for 3 or 4 office projects a year.", "Warm", 68, "Repeat-business potential through a designer who specifies for clients.", "Send the trade programme terms and offer a showroom visit.", "contacted"],
  ["Lukas Weber", "lukas.weber@example.com", null, "My desk motor stopped working after 14 months. Is that covered under warranty?", "Cold", 15, "Existing customer with a warranty question, not a new sale.", "Pass to the support team with the order number.", "contacted"],
  ["Aisha Rahman", "aisha.rahman@finchley-accountants.example.com", "Finchley Accountants", "We have 9 staff and want to trial 2 standing desks before deciding on the rest. Do you do trials or returns?", "Warm", 72, "Small firm with a clear path from a 2-desk trial to 9 desks.", "Offer the 30-day trial on 2 desks and agree a review date.", "classified"],
  ["James Whitfield", "jw@whitfield-group.example.com", "Whitfield Group", "We're opening a 120-person office in Manchester in Q2. Procurement will run a tender in February. Can you be on the supplier list?", "Hot", 91, "Large Q2 fit-out with a formal tender; needs to get on the supplier list now.", "Send the supplier pack and case studies this week; ask for the tender timetable.", "classified"],
  ["Sophie Martin", "sophie.m@example.com", null, "What colour options do you have for the desk frames?", "Warm", 35, "Early-stage product question with no quantity or timeline.", "Reply with the colour chart and ask what space it's for.", "classified"],
  ["Oliver Bennett", "oliver@bennett-architects.example.com", "Bennett Architects", "Need 4 desks with monitor arms for our new studio by mid-November. Can you deliver to Bristol?", "Hot", 84, "Firm order size and a near date; only delivery area to confirm.", "Confirm Bristol delivery and send a quote with monitor arms today.", "won"],
  ["Chen Wei", "chen.wei@example.org", null, "Do you ship to Ireland? Looking at one desk for myself.", "Warm", 40, "Single-desk buyer; depends on shipping to Ireland.", "Confirm Irish shipping cost and lead time.", "classified"],
  ["Rachel Green", "rachel@greenleaf-coworking.example.com", "Greenleaf Coworking", "We run two coworking spaces and are replacing 40 hot desks next spring. Budget not set yet. Happy to talk options.", "Warm", 66, "Large quantity but no budget and a spring timeline.", "Set up a discovery call and send coworking case studies.", "classified"],
  ["Mark Davies", "mark.davies@example.com", null, "Saw your ad. Are these any good for tall people? I'm 6 foot 5.", "Warm", 38, "Individual buyer with a specific fit question.", "Send the height range spec and the tall-user guide.", "lost"],
  ["Fatima Al-Sayed", "fatima@alsayed-trading.example.com", "Al-Sayed Trading", "We need 25 desks for our new Dubai office, delivery in March. Do you have a regional partner?", "Hot", 82, "25 desks with a March date; route through a regional partner.", "Introduce the regional partner and copy Fatima into the quote.", "classified"],
  ["Ben Carter", "ben.carter@example.com", null, "Hi, just browsing. Nice website.", "Cold", 8, "No buying intent stated.", "No action needed.", "classified"],
  ["Laura Simmons", "laura.simmons@harbour-schools.example.org", "Harbour Schools Trust", "Our trust is looking at standing desks for staff rooms in 5 schools. We need 3 quotes for governance. Timeline is the summer holidays.", "Warm", 70, "Multi-site public-sector purchase with a summer window and a 3-quote rule.", "Send a formal quote with education pricing and the summer install slots.", "classified"],
  ["Kevin O'Brien", "kevin@obrien-logistics.example.com", "O'Brien Logistics", "Can I get a price for 12 desks for our dispatch office? Need them before Christmas.", "Hot", 86, "12 desks with a pre-Christmas deadline.", "Phone Kevin to confirm sizes and send a quote today.", "classified"],
  ["Nadia Petrova", "nadia.p@example.com", null, "Is there a showroom I can visit in London?", "Warm", 50, "Showroom visit request; serious but quantity unknown.", "Send showroom address and booking link.", "classified"],
  ["Free Backlinks", "offers@cheap-links.example.com", "LinkFarm", "Buy 500 backlinks for 49 dollars. Best price. Click here now.", "Cold", 1, "Spam offer.", "No reply. Marked as spam.", "spam"],
  ["Grace Thompson", "grace@thompson-hr.example.com", "Thompson HR", "Some of our staff have back problems and occupational health recommended sit-stand desks. We need 3 quickly.", "Hot", 80, "Health-driven need for 3 desks with urgency.", "Offer the fastest delivery slot and send a quote today.", "contacted"],
  ["Samuel Adeyemi", "samuel.adeyemi@example.com", null, "Do you sell second-hand or ex-display desks?", "Warm", 42, "Price-sensitive buyer; ex-display stock may fit.", "Send the current ex-display list.", "classified"],
  ["Ella Fischer", "ella@fischer-media.example.com", "Fischer Media", "We're a 15-person agency moving in April. Want to see options for desks and acoustic panels.", "Warm", 64, "15-person move in April; also interested in acoustics.", "Send the desk and acoustic bundle brochure; propose a call in January.", "classified"],
  ["Ryan Murphy", "ryan.murphy@example.com", null, "Can you match the price I found on another site?", "Warm", 30, "Price-match request, one desk implied, no detail.", "Ask for the link and product; reply with our price-match policy.", "classified"],
  ["Imogen Hart", "imogen.hart@example.org", null, "Please remove me from your mailing list.", "Cold", 0, "Unsubscribe request, not a lead.", "Unsubscribe the address and confirm.", "contacted"],
  ["Victor Lindqvist", "victor@lindqvist-engineering.example.com", "Lindqvist Engineering", "Need a heavy-duty desk for a 3-monitor CAD workstation. One unit, but budget isn't a problem.", "Warm", 58, "High-value single unit with a clear spec.", "Recommend the heavy-duty frame and send a quote with the CAD bundle.", "classified"],
  ["Zara Ahmed", "zara@ahmed-dental.example.com", "Ahmed Dental", "Looking for 2 reception desks that can stand or sit. When is the earliest delivery?", "Hot", 78, "Clear need for 2 desks and asking about delivery dates.", "Confirm earliest delivery and send a quote.", "classified"],
  // Not yet classified: saved straight from the form, waiting for the AI step.
  ["Peter Novak", "peter.novak@example.com", null, "Do you have a desk that fits in a 120 cm alcove?", null, null, null, null, "new"],
  ["Amira Haddad", "amira@haddad-consulting.example.com", "Haddad Consulting", "We need 7 desks for a new team room. Can you call me tomorrow morning?", null, null, null, null, "new"],
  // Claude could not classify this one, so it got the safe default (Warm, 50) and was flagged for review.
  ["Joseph Kim", "joseph.kim@example.com", "Kim & Partners", "Re: our conversation. Same as before but double the quantity, and the other colour.", "Warm", 50, "Classifier could not produce a valid answer; safe default applied.", "Check the earlier conversation and reply by hand.", "classified", { needs_review: true, classified_by: "fallback" }],
];

function iso(daysAgo: number, hour: number): string {
  // Fixed base date keeps the demo and the tests deterministic.
  const base = Date.UTC(2026, 10, 2, 0, 0, 0); // 2 Nov 2026
  return new Date(base - daysAgo * 86_400_000 + hour * 3_600_000).toISOString();
}

export const SEED_LEADS: Lead[] = ROWS.map((row, i) => {
  const [name, email, company, message, temperature, score, reason, nextStep, status, extra] = row;
  const created = iso(i, 9 + (i % 8));
  return {
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    created_at: created,
    updated_at: created,
    name,
    email,
    company,
    phone: i % 3 === 0 ? `+44 20 7946 0${String(100 + i).slice(-3)}` : null,
    message,
    source: i % 4 === 0 ? "contact-page" : "website",
    status,
    temperature,
    score,
    reason,
    suggested_next_step: nextStep,
    needs_review: false,
    classified_by: temperature ? "claude-sonnet-5-5" : null,
    classified_at: temperature ? created : null,
    ...extra,
  };
});
