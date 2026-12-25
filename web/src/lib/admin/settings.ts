/** Which settings an admin may change from the console, and what each one does. Everything else is read only. */
export type EditableSetting = { key: string; label: string; hint: string; kind: "number" | "hours" | "flag"; min?: number; max?: number; later?: boolean };

export const EDITABLE_SETTINGS: readonly EditableSetting[] = [
  { key: "visibility_threshold", label: "Creators needed before a category or place is shown", hint: "Below this number it stays hidden from visitors.", kind: "number", min: 0, max: 100 },
  { key: "min_portfolio_items", label: "Photos needed to send a page for approval", hint: "Counted when a creator presses Send for approval.", kind: "number", min: 1, max: 60 },
  { key: "verification_recheck_months", label: "Months a Verified badge lasts", hint: "Used when you mark a creator as verified.", kind: "number", min: 1, max: 60 },
  { key: "taxonomy.confirmed_by_client", label: "Starter lists are confirmed", hint: "Tick once categories, services, styles and places have been checked.", kind: "flag" },
  { key: "max_recipients", label: "Creators one enquiry can go to", hint: "", kind: "number", min: 1, max: 10, later: true },
  { key: "expiry_hours", label: "Hours before an unanswered enquiry expires", hint: "", kind: "number", min: 1, max: 720, later: true },
  { key: "reminder_hours", label: "Remind the creator after these hours", hint: "Separate with commas.", kind: "hours", later: true },
  { key: "daily_enquiry_cap", label: "Enquiries one number can send in a day", hint: "", kind: "number", min: 1, max: 50, later: true },
  { key: "duplicate_window_days", label: "Days a repeated enquiry is flagged", hint: "", kind: "number", min: 1, max: 90, later: true },
];
