import type { Metadata } from "next";
import { Suspense } from "react";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import "@/styles/studio-plan.css";

export const metadata: Metadata = { title: "Enquiries" };

export default function EnquiriesPage() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

/** The stages an enquiry will move through, as the approved enquiry design names them in plain words. */
const STAGES = [
  ["New", "A customer has written to you."],
  ["Contacted", "You have replied or called."],
  ["Quotation sent", "They have your price."],
  ["Booked", "The date is agreed."],
] as const;

/**
 * Enquiries are not open yet, so this screen says so and shows what one will look like. The example is clearly
 * marked, holds no real person, and none of it is stored anywhere.
 */
async function Body() {
  const locale = await getLocale();
  await requireRole("creator", "/creator/enquiries", locale);
  return (
    <div className="se">
      <header className="sx-head">
        <div>
          <h1>Enquiries</h1>
          <p>Messages from customers, and where each one stands.</p>
        </div>
      </header>

      <section className="sx-card se-pad se-note">
        <i aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 10h8M8 13h5" />
          </svg>
        </i>
        <div>
          <b>Enquiries open soon</b>
          <p>Customers cannot send one yet, so there is nothing for you to do here today.</p>
        </div>
      </section>

      <ul className="se-stages" aria-label="Your enquiries by stage">
        {STAGES.map(([name, what]) => (
          <li key={name}>
            <b>0</b>
            <span>{name}</span>
            <small>{what}</small>
          </li>
        ))}
      </ul>

      <section className="sx-card se-pad se-example" aria-labelledby="se-example">
        <h2 id="se-example">
          What one will look like <span className="se-tag">Example only</span>
        </h2>
        <div className="se-who">
          <i aria-hidden="true">SC</i>
          <div>
            <b>Sample customer</b>
            <small>New · sent today</small>
          </div>
        </div>
        <dl className="se-facts">
          <div>
            <dt>What they need</dt>
            <dd>Wedding photography</dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>14 February</dd>
          </div>
          <div>
            <dt>Place</dt>
            <dd>Alibag</dd>
          </div>
          <div>
            <dt>Package</dt>
            <dd>Wedding day, 12 hours</dd>
          </div>
        </dl>
        <p className="se-msg">“We are looking for someone for our wedding in February. Are you free on the 14th?”</p>
        <p className="se-fine">You will reply, call, and mark where it stands. Nothing on this card is real.</p>
      </section>
    </div>
  );
}
