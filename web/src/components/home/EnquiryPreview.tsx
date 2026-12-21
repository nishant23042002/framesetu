"use client";

import { useId, useState } from "react";
import { Chip } from "@/components/ui/Chip";

export type EnquiryType = { label: string; fields: { label: string; placeholder: string }[] };

/**
 * The adaptive enquiry card from the preview: three enquiry types show three different field sets, to
 * explain the idea. It is a preview only: every field is disabled and the button is disabled and says
 * so. Sending enquiries is built in M4a (feature switch `enquiries`).
 */
export function EnquiryPreview({
  types,
  eyebrow,
  tabsLabel,
  note,
  consent,
  button,
  showFields,
  hideFields,
}: {
  types: EnquiryType[];
  eyebrow: string;
  tabsLabel: string;
  note: string;
  consent: string;
  button: string;
  showFields: string;
  hideFields: string;
}) {
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const base = useId();
  const type = types[active] as EnquiryType;

  return (
    <div className="enq">
      <p className="type-eyebrow">{eyebrow}</p>
      <div className="etabs" role="group" aria-label={tabsLabel}>
        {types.map((t, i) => (
          <Chip key={t.label} pressed={i === active} onClick={() => setActive(i)}>
            {t.label}
          </Chip>
        ))}
      </div>
      <p className="enq-note">{note}</p>
      <button
        type="button"
        className="enq-expand"
        aria-expanded={expanded}
        aria-controls={`${base}-fields`}
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? hideFields : showFields}
        <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <fieldset id={`${base}-fields`} className={expanded ? "fields is-expanded" : "fields"} disabled>
        <legend className="sr-only">{type.label}</legend>
        {type.fields.map((f, i) => (
          <div key={f.label} className={i < 2 || f.label.length > 22 ? "f w" : "f"}>
            <label htmlFor={`${base}-${active}-${i}`}>{f.label}</label>
            <input id={`${base}-${active}-${i}`} type="text" placeholder={f.placeholder} />
          </div>
        ))}
      </fieldset>
      <div className="consent">
        <i aria-hidden="true" />
        <span>{consent}</span>
      </div>
      <button
        type="button"
        disabled
        aria-disabled="true"
        className="btn-disabled inline-flex min-h-[46px] items-center justify-center rounded-full px-[22px] text-[15px] font-medium"
      >
        {button}
      </button>
    </div>
  );
}
