import { defineDocs } from "../types";

// Contacts: how they arrive, what you can do with them, and the follow-up
// automations that run off them.

export const contactsDocs = defineDocs([
  {
    id: "contacts-page",
    title: "Finding your contacts",
    audience: ["user"],
    triggers: [
      "contacts", "leads", "my leads", "see contacts", "where are my contacts",
      "who saved my card", "view contacts", "contact list", "find a contact", "search contacts",
    ],
    answer:
      "\"Contacts\" in the top nav (or the Contacts tab in the mobile bottom bar) opens /contacts. It lists everyone captured by the card you currently have selected, with a search box that matches name, email, phone and company, and a sort dropdown offering Alphabetical, Recently Added, and Follow-up Date. Every contact in the list has round Call (green), Text (blue) and Email (purple) buttons on the right that open the phone's dialer, Messages or mail app with their details filled in; a button only shows when the contact has that detail (no phone number, no Call or Text). The small dot at the far right of a row marks it read or unread (filled = unread). Tapping anywhere else on the row opens the contact.",
    detail:
      "Contacts are per card and there is deliberately no \"All cards\" option on this page — the grey line above the search box tells you which card you're looking at. To see another card's contacts, switch the selected card on the dashboard. A brand-new card comes with one seeded sample contact, \"Jordan Rivera\", so the screens aren't empty; it is not a real person and deleting it is safe.",
  },
  {
    id: "add-contact",
    title: "Adding a contact yourself",
    audience: ["user"],
    triggers: [
      "add contact", "add a contact", "enter a contact", "manual contact", "type in a contact",
      "new contact",
    ],
    answer:
      "The blue \"Add contact\" button at the top of the Contacts list (it is only there — the dashboard no longer has one). The form asks for Full name (required), Email, Phone, Company, \"Where you met\" and Notes.",
    detail:
      "Contacts you add by hand are not marked unread, so they never show the blue dot — only shares through your card do. They count towards the Free monthly contact cap just like captured ones. The source badge shows \"Added by hand\".",
  },
  {
    id: "card-scanner",
    title: "Scanning a paper business card",
    audience: ["user"],
    triggers: [
      "scan", "scanner", "scan a business card", "scan card", "camera", "ocr",
      "photo of a card", "business card scanner",
      "scanner frame", "frame not turning green", "move closer", "camera won't open", "scan from photos",
    ],
    answer:
      "On Contacts, tap \"Scan a card\" (or open \"Add contact\" and tap \"Scan a business card\"). The camera opens with a card-shaped frame: line the card up inside it. If the card is too far away it says \"Move closer\"; when the card fills the frame, the frame turns green, and if you hold still for about half a second it takes the photo by itself — or tap the round shutter button any time. The name, email, phone and company then fill themselves in, ready for you to check and save. It's a Pro feature.",
    detail:
      "There's no separate Scanner page or tab — both buttons open the same Add contact form, and the scan fills it but does not save on its own: you still press Add contact. Job title and website are read but not transferred into the form. If the frame never turns green (a white card on a white table is the usual reason), put the card on a plain, darker surface, or just tap the shutter — green is a guide, not a lock. \"Choose photo\" at the bottom left of the camera scans a picture you already took. If the camera won't open in the iPhone app, camera access is off: iPhone Settings → SwiftCard → Camera; in a browser, allow the camera for the site. If nothing could be read, the form says so with a \"Try again\" link. There is no free scan allowance at all: it is Pro from the first scan, and on Free the scan button says so instead of opening the camera. Scanning reads the card with AI, so it needs your permission: on the website the first scan shows a short notice naming the AI companies before anything is sent (\"Allow\" or \"Don't allow\"); in the app the same question is asked once for every AI feature.",
  },
  {
    id: "read-unread",
    title: "Read and unread contacts",
    audience: ["user"],
    triggers: ["read", "unread", "mark read", "mark as read", "mark unread", "blue dot", "envelope"],
    answer:
      "New contacts who shared their info arrive unread, shown by a blue dot and a filled envelope. Tap the envelope on the row, or the pill at the top of an open contact, to switch between read and unread.",
    detail:
      "There is no \"mark all as read\" on the Contacts page and no filter for unread only. Contacts you added yourself or scanned are never flagged unread.",
  },
  {
    id: "contact-detail",
    title: "What's inside a contact",
    answer:
      "Open a contact and you get Call, Share and \"Save contact\" buttons (on a narrow phone it just says \"Save\"), then two tabs: \"Conversation\" (a read-only timeline of their activity and every message sent to them) and \"Contact info / Presets\" (their details, Notes, \"Where did you meet?\", and the follow-up automations). \"Save contact\" adds them to your address book (on a computer it downloads a contact file you can open in Outlook or Contacts), with a picture when one can be found: if the email they shared is on their own SwiftCard, it is their headshot (or their card's logo); if it is a company email address, it is that company's logo. A personal address like Gmail or iCloud saves without a picture.",
    audience: ["user"],
    triggers: [
      "conversation", "message", "they sent", "what they wrote", "their message",
      "contact details", "edit a contact", "contact notes", "where did you meet",
    ],
    detail:
      "The Conversation tab is read-only — there is no reply box anywhere in Contacts, so you cannot send a one-off message from SwiftCard; use Call, or the Share menu, or your own phone. Editing under \"CONTACT INFO\" covers Name, Company, Email and Phone only; the source badge and the date added can't be changed. Notes and \"Where did you meet?\" are worth filling in properly, because they are exactly what the AI reads when it writes follow-up messages. There is no status or pipeline dropdown on this page. The Conversation timeline shows only what really happened: \"shared their info with you\" appears only for someone who did — a contact you typed in, scanned or imported says \"You added … to your contacts\", someone who used Connect on your Swift Links says they \"tapped Connect on your Swift Links and shared their info\", someone who shared after downloading your contact card says so, and the sample contact says it isn't a real person. Views and link taps come only from the browser that person shared from (never from someone else who later used that browser, and never your own) — the visit they shared in, and their visits after it; a visit SwiftCard couldn't tie to one person (two people on one shared tablet) is in neither contact's history. If you tapped \"Wrong person?\" on a returning-contact alert, those visits come off. With more than one card, each line says which card it happened on. A message they send by sharing their details again appears as its own line at the time they sent it. Every message is shown exactly as it was sent, marked Sent, Sending, Delivered, Not delivered (a text the carrier dropped, or an email that bounced) or Not sent. In the follow-up automation, a step that did not go because they unsubscribed or have no email or phone says \"Not sent\", never \"Sent\". Nothing can be sent to the sample contact.",
  },
  {
    id: "share-your-card-with-a-contact",
    title: "Sharing your card with a contact",
    audience: ["user"],
    triggers: [
      "share my card", "share button", "send my card", "send my contact information",
      "share contact info", "share by text", "share by email", "share by both",
      "share from my phone", "prefilled message", "pre-filled", "now email",
      "who is the email from", "via swiftcard", "went to spam", "spam folder",
    ],
    answer:
      "The Share button on an open contact has four options. Three of them use your own phone: \"Share by text\" opens Messages already addressed to that contact with the message and your card link written, so you just press send; \"Share by email\" opens your mail app already addressed to them with the subject, the message and your signature written; \"Share from my phone\" opens the phone's share sheet with just the card link, for WhatsApp, AirDrop or anything else; on a computer that option is \"Copy my card link\" and copies the link instead. \"Share by both\" is different — SwiftCard sends the text and the email for you, straight away, without opening any app. The button shows \"Sending…\", then tells you what went: \"Texted and emailed them\", or exactly which one went and why the other didn't. In the SwiftCard iPhone app (version 1.0.7 or later), \"Share by text\" also attaches your contact card to the text, and \"Share from my phone\" attaches it when you pick Messages; every other app gets just the link. Someone who hasn't saved your number can tap the card, tap \"Create New Contact\", and then your link opens.",
    detail:
      "Text and email leave from your own number and mailbox, so they arrive from you — no \"via SwiftCard\" line, and nothing for a spam filter to object to. Those two don't appear in the contact's Conversation tab, because SwiftCard can't see whether you pressed send. \"Share by both\" does show up there, one entry for the text and one for the email, because we sent them: the text comes from the SwiftCard number and ends with \"Reply STOP to opt out\", and the email comes from your name with your card underneath. It works this way because a phone can only open one app per tap — the old version opened Messages and asked you to come back for the email, and the email half usually never got sent. \"Share by both\" is greyed out unless the contact has both a phone and an email; if you've switched texts off for someone, they get the email only and the button says so. Tapping twice can't send twice.",
  },
  {
    id: "personal-link",
    title: "The short code on the end of your card link",
    audience: ["user"],
    triggers: [
      "personal link", "copy personal link", "tracked link", "ct=", "why is there a code in my link",
      "know when they come back", "recognise a contact", "returning contact",
    ],
    answer:
      "Texts and emails SwiftCard sends to a contact for you (follow-up automations, messages from the Conversation tab, and \"Share by both\") put a short code on the end of your card link that belongs to that one contact. When they open it, SwiftCard knows that phone or computer is theirs, so their later visits show up on their contact. There's nothing to set up and no button for it. There is no \"Copy personal link\" button on a contact any more.",
    detail:
      "\"Share by text\", \"Share by email\" and \"Share from my phone\" (\"Copy my card link\" on a computer) hand your plain card link to your own apps, without the code. The code is removed from the address bar as soon as the page opens, so if they copy the address and send it on, the code doesn't go with it. If they forward your original message and up to two more devices open it, those visits are shown as \"your link was opened on another device\", never under the contact's name. Link-checking robots in email systems don't count, because nothing is recorded until a real person has had the card open for a couple of seconds. If someone unsubscribes from email, their links stop recognising anyone.",
  },
  {
    id: "returning-contact-alerts",
    title: "When a contact comes back to your card",
    audience: ["user"],
    triggers: [
      "re-opened your card", "came back", "returning contact", "wrong person", "not them",
      "stop alerts for a contact", "mute a contact", "alert me when they come back",
      "shared again", "duplicate contact", "same person twice",
      "what did they tap", "they tapped my instagram", "contact activity", "activity and messages", "tapped my phone number",
    ],
    answer:
      "When someone you already have as a contact opens your card again, the notification names them (\"Priya re-opened your card\") and tapping it opens their contact. Everything they do on that visit — opening the card or your Swift Links, tapping a link, your Instagram, your phone number, your email, downloading your contact card — goes into their Activity & Messages, every visit, for as long as they're your contact, and the same notification lists what they tapped (\"They tapped your Instagram and phone number\") without buzzing again. Someone who isn't one of your contacts is never added to Contacts by visiting: their visit and taps show only in the notification bell and the dashboard's Recent visits. It only says \"re-opened\" when they really had opened that page before — a contact you added yourself who opens the link you texted them for the first time reads \"Priya opened your card\" — and \"downloaded your contact card again\" only after an earlier download. \"met Oct 20\" is the day on your own clock. There is no per-contact switch for this any more: to stop a contact's phone alerts, mark them Not interested or Closed. Their visits still show in the bell and in their history. To stop returning-contact alerts for everyone, use the Returning contacts switch in Settings → Notifications and preferences. If someone who already shared their details shares them again with the same phone number — however it's typed, \"(917) 905-7335\" and \"917-905-7335\" are the same number — (the \"Share your info\" sheet opens on every Save Contact, filled in from last time), it stays one contact: no duplicate, no second new-contact alert, and on Free it doesn't use up another of the month's contacts. When they share again from the same phone or computer as before, a missing email or company is added to the contact and a new message is added under the old one. From a different device the contact is left exactly as it is, because a phone number someone types can't prove who they are; they still see \"Info shared!\".",
    detail:
      "SwiftCard only recognises someone who shared their details with you from that phone or computer, or who opened a link made for them: a text or email SwiftCard sent them for you, or Share → Text or Share → Email on their contact, which sends their own link to your card (it looks like your normal link with a short code on the end, which disappears from the address bar once they open it). That is the way to have a contact you typed in or scanned recognised when they visit. Copy my card link and the phone's share sheet send your plain link, because you might send it to someone else. A visit from a different phone, or from inside the Instagram or LinkedIn app, can't be tied to them until they open a link made for them there — no website can recognise a person across browsers. If the same person ended up as two contacts (same email or phone), each contact's Activity & Messages shows their visits. If a named notification was about the wrong person, tap \"Wrong person?\" on it in the notification bell, then Confirm: that device is no longer tied to the contact, those visits come off their history, and the notification is removed. If two different people have shared their details from the same device (a shared iPad, say), SwiftCard names neither of them. Contacts marked Not interested or Closed never set off a phone alert. On the Free plan the name is blurred and the alert says \"A contact re-opened your card\"; where you met them still shows, but tapping the alert opens the dashboard (the alert waits in the bell) rather than the contact, and there is no \"Wrong person?\" on it.",
  },
  {
    id: "follow-up-automations",
    title: "Automated follow-up sequences",
    audience: ["user"],
    triggers: [
      "follow up", "followup", "follow-up", "automation", "automations", "sequence",
      "sequences", "ai message", "ai follow up", "generate message", "write a message",
      "drip", "cadence", "light medium aggressive",
    ],
    answer:
      "Open a contact → \"Contact info / Presets\" tab → \"FOLLOW-UP AUTOMATIONS\". Email and Text are separate switches and you can run either or both. Flip one on, choose a cadence — Light (2 touches), Medium (3) or Aggressive (4) — and SwiftCard sends the messages for you. Email follow-ups work on every plan; text follow-ups and AI-written messages are Pro.",
    detail:
      "On Pro the messages are AI-written from that contact's \"Where did you meet?\" and Notes, plus the Swift Links bio on the card they came in through (that is how the AI knows what you do), so a contact with neither gets generic copy — fill those in first. A channel with nothing to send to is disabled (\"No email on file for this contact\"). Texts only go to a contact you switch texts on for — the switch reads \"Only switch this on if [name] agreed you could text them.\" Sharing their details on your card never signs anyone up for texts (there is no consent box on that form), and a STOP reply ends texts for good. Free accounts get ready-made wording instead of AI-written messages — AI drafting is Pro-only.",
  },
  {
    id: "export-contacts",
    title: "Exporting contacts",
    audience: ["user"],
    triggers: [
      "export", "csv", "download contacts", "export contacts", "spreadsheet", "excel",
      "backup my contacts", "import contacts",
    ],
    answer:
      "\"Export CSV\" at the top of the Contacts page, next to the contact count. It downloads name, email, phone, company, status, notes, follow-up date and date added, newest first — the selected card's contacts, or all of them if no card is selected. Export is a Pro feature.",
    detail:
      "The button only appears once you have at least one contact, and it's limited to a handful of exports per ten minutes. There is no import — contacts cannot be bulk-loaded from a file, they have to be captured, added by hand, or scanned.",
  },
  {
    id: "delete-contact",
    title: "Deleting a contact",
    audience: ["user"],
    triggers: ["delete contact", "remove contact", "delete a lead", "get rid of a contact"],
    answer:
      "Open the contact and use the red \"Delete contact\" link at the bottom, then confirm. It's permanent — there's no undo and no trash.",
    detail:
      "Deleting does not give back a slot in the Free monthly contact meter; that counter tracks contacts captured during the month, not contacts currently held. Deleting a CARD is far more destructive: it also deletes every contact that card captured, along with their message history — export first if there's any doubt.",
  },
  {
    id: "locked-contacts",
    title: "Contacts that are locked or hidden",
    audience: ["user"],
    triggers: [
      "locked", "locked contacts", "hidden contacts", "blurred", "waiting for you",
      "missing contacts", "cant see my leads", "where did my leads go",
    ],
    answer:
      "On Free, contacts captured beyond {limit.leads} in a month are still captured and stored — they're just held back until the account is on a paid plan, with a banner telling you how many are waiting. Nothing is lost, and they all appear the moment the account is paid.",
    detail:
      "When a Free account's last free contact of the month comes in, the bell says so once (\"That's {limit.leads} of {limit.leads} new contacts this month\") — never as a phone notification — so the next one being held back is not a surprise. An amber banner on the dashboard counts the free contacts used as the limit gets close; at the limit it says all {limit.leads} are used, and once more arrive it says how many new contacts are locked this month. The visitor never sees a failure — their share always succeeds. The counter resets on the 1st and counts per account, so deleting a card or a contact doesn't reset it. The same holds after a downgrade: contacts are hidden, never deleted.",
  },
]);
