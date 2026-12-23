# Messaging paperwork: what to start now (WhatsApp Business API and SMS)

Date: 2026-12-23. Decision 8 of the architecture report: launch with the website confirmation page, email and admin-assisted WhatsApp, and **start the WhatsApp Business API and SMS paperwork now** so those channels can be switched on later without rebuilding.

**Who does what.** Accounts, registrations and anything paid are for the owner (or the company) to create and approve. I do not sign up, enter business documents or pay. I will build the sending layer so each channel is a setting, and I will plug each provider in once its credentials exist.

This checklist is from public vendor and Meta pages read on 2026-12-23. Fees and rules change, so check the current official pages before paying anything. Prices from resellers vary and include their own markup.

---

## 0. First: one decision about the legal entity

Both routes register a **business**, with a PAN and business proof. Which legal entity will own FrameSetu's messaging? The email domain `velocityventuresgroup.in` suggests Velocity Ventures Group may be the entity, but I have not been told so. Please confirm the exact registered name, and whether FrameSetu will later move to its own entity (re-registering is slow; best to decide now).

---

## 1. WhatsApp Business Platform (Cloud API), for the confirmation link and follow-ups

**What it is.** Meta's official way for a business to send WhatsApp messages from a system. Messages that start the conversation must use **pre-approved templates** (for FrameSetu these are "utility" messages such as "please confirm your booking" and "did you get in touch with X?").

**Steps**
1. Create a **Meta business portfolio** (formerly Business Manager) for the company. Sources say you can start without verification, with limits: unlimited replies to customers who message you first, and business-started conversations to only **50 unique customers per rolling 24 hours**.
2. **Business verification** with Meta (company documents). Needed to raise those limits. The display-name review starts after verification.
3. Choose a **business phone number**. Per Meta, a number already used in the ordinary WhatsApp or WhatsApp Business **app** needs a special onboarding path; the simplest route is a **fresh number** used only for the Cloud API. Decide which number FrameSetu will use (the +91 77439 31331 number is on the website; do not move it to the API without deciding, because the app on that number would stop working normally).
4. Pick the **display name** (must relate to the business and follow Meta's naming rules).
5. Add a **payment method** in the Meta account (template sends fail without one).
6. Write and submit the **message templates** (I can draft the exact wording; each is reviewed by Meta automatically and must show APPROVED before use). Planned set: (a) "Your enquiry FS-… was sent to [creator]"; (b) the booking confirmation with creator, service, date and amount and Yes/No buttons; (c) follow-ups after 2, 7 and 15 days; (d) the after-event "was the service done?" check; (e) an alert for the admin.
7. Choose a **provider** if we do not talk to Meta directly (a "business solution provider" can simplify setup and billing, at a markup). The sending layer I build works with either.

**Opt-in is required.** Meta requires the customer's permission before template messages are sent. So the enquiry form must include a clear, unticked-by-default line such as "Message me about this enquiry on WhatsApp", and we record it (we already planned consent records).

**Cost (indicative, not final).** Since July 2025 Meta charges per delivered template message, by category and country. Sources quote roughly **₹0.11 to ₹0.15 per utility message** in India (before tax and any reseller markup) and about ₹0.86 to ₹1.09 for marketing messages; they disagree because some include reseller markups. FrameSetu's messages are utility, so a customer who gets 5 messages (confirmation, 3 follow-ups, after-event check) costs on the order of a rupee, plus tax. Confirm on Meta's official pricing page.

---

## 2. SMS in India (DLT), for sign-in codes later and as a backup channel

**Why.** Indian telecom rules require every business that sends SMS through a gateway to register on the telecom operators' DLT system. Without it, messages are blocked. (This is the same paperwork that has blocked real sign-in codes for creators and admins; one registration covers both.)

**Steps (order matters)**
1. Register the company as a **Principal Entity (PE)** on one operator's DLT portal. Vendor guides list: **PAN** of the entity, an address proof, and business proof (for example GST registration or company registration). You get a **PE ID**.
2. Register the **sender name (header)**, six letters (for example "FRMSTU"), per category (transactional / OTP). Since 6 May 2025 operators add a suffix to headers.
3. Register every **message template** and get its **template ID**. Each SMS carries the PE ID and the template ID. Wording is fixed except for the variable parts.
4. Choose an **SMS provider** that accepts DLT IDs (the sending layer I build works with any).

**Cost.** Sources disagree (some say entity registration is free, others quote a header fee of about ₹5,900, plus per-SMS prices). Check at registration.

---

## 3. What I need from you to proceed

1. The **legal entity** (section 0) and who in the company will hold the Meta and DLT accounts.
2. Which **phone number** will be the WhatsApp Business API number (a new number is simplest).
3. Whether you want a **provider** (easier, a markup) or **direct with Meta** (cheaper, more setup).
4. Approval before any account or payment is created. I will not create accounts or enter documents.

When 1 to 3 are answered I will draft the exact **template wordings** (WhatsApp and SMS), the **opt-in line** for the enquiry form, and the **sending layer** design.

## Sources

- [Meta: pricing on the WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- [Meta: WhatsApp accounts and messaging accounts](https://developers.facebook.com/docs/whatsapp/overview/business-accounts)
- [Meta: template fundamentals](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview)
- [Meta: about the WhatsApp Business display name](https://www.facebook.com/business/help/338047025165344)
- Reseller price comparisons (indicative only): [MyOperator, India 2026](https://myoperator.com/blog/whatsapp-business-api-pricing-india-2026), [Cashify](https://www.cashify.in/news/business-whatsapp-messages-price-revised-in-india-new-rates-explained)
- DLT: [Plivo's registration process](https://www.plivo.com/docs/sms/concepts/dlt-registration-process), [AWS: India sender ID registration](https://docs.aws.amazon.com/sms-voice/latest/userguide/registrations-sms-senderid-india-register.html), [Infobip DLT](https://www.infobip.com/docs/essentials/asia-registration/dlt-registration), [WebEngage: TRAI DLT regulations](https://docs.webengage.com/docs/trai-sms-dlt-regulations-india)
