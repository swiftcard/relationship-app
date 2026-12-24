import { defineDocs } from "../types";

// What SwiftCard IS, and what a card does once it exists. Shared by the
// marketing chat and the in-app helper — a visitor deciding and a customer
// using it need the same underlying facts, only framed differently.

export const productDocs = defineDocs([
  {
    id: "greeting",
    title: "Saying hello",
    audience: ["visitor", "user", "office-admin"],
    triggers: ["hello", "hi", "hey", "help me", "what can you help with", "are you there", "good morning"],
    answer:
      "Hi! I can help you find your way around SwiftCard and explain how things work. Try asking \"How do I create a card?\", \"How do I share my card?\", \"Where are my contacts?\", or \"What's included in Pro?\"",
    detail:
      "Answer a bare greeting warmly and offer two or three concrete example questions rather than a list of every feature.",
    commerce: true,
    nativeAnswer:
      "Hi! I can help you find your way around SwiftCard and explain how things work. Try asking \"How do I create a card?\", \"How do I share my card?\", or \"Where are my contacts?\"",
  },
  {
    id: "what-is-swiftcard",
    title: "What SwiftCard is",
    audience: ["visitor", "user"],
    triggers: [
      "what is swiftcard", "what is this", "what does swiftcard do", "how does it work",
      "what do you sell", "explain swiftcard", "what can you do",
    ],
    answer:
      "SwiftCard is a digital business card. You build a card once and share it by link, QR code, Apple Wallet pass, or an NFC card — the other person needs no app, because it opens in their browser and saves to their contacts in one tap. Everyone who shares their details back lands in your contacts, with follow-up that can run automatically. Build one free at swiftcard.me/cards/new; it goes live as soon as you save it.",
    detail:
      "One account can hold several cards. Every card gets two public pages: the card page at swiftcard.me/<your-url>, and a Swift Links page at swiftcard.me/links/<your-url> — a link-in-bio with your photo, bio, social icons, video previews and custom buttons. The same card also powers Swift Signature (your live card in your email footer) and the Apple Wallet pass. Nothing about receiving a card requires the recipient to install anything.",
  },
  {
    id: "no-app-needed",
    title: "The other person needs no app",
    audience: ["visitor", "user"],
    triggers: [
      "need an app", "download", "do they need", "receive my card", "no app",
      "without an app", "app required", "does the other person need",
      "what saves to their phone", "socials in the contact", "save contact missing",
    ],
    answer:
      "No app is needed on either side. Your card is a link — share it by QR, text, Apple Wallet, or an NFC card, and it opens in the other person's browser. They save your contact to their phone in one tap — their phone opens its own contact sheet with everything already filled in, and they tap \"Create New Contact\". The saved contact carries your headshot as its picture, or your company logo if the card has no headshot, or your initials on a blue tile if it has neither. It also holds your name, title, company, every phone number, email, website, address, every social on your card (LinkedIn, Instagram, TikTok, Facebook, X, Snapchat and YouTube), the Swift Links buttons your card shows, each under its own name (\"Book a call\"), a link back to your SwiftCard, and your Swift Links bio in the contact's Notes. Every link in the saved contact opens when tapped, on iPhone and Android.",
    detail:
      "On the public card page a visitor gets, in this order down the page: the card itself at the top; an optional \"What people say\" block of testimonials you've added; a one-tap save-to-contacts (a .vcf download); your Swift Links block (your bio, social icons and extra link buttons; the card page shows these itself and has no link out to your separate Swift Links page, which you share by its own link, for example in your Instagram bio); a \"Share your info\" form that sends their name, email and phone straight into your contacts; and a share sheet for passing your card on. There is a SwiftCard iOS app, but it is for card OWNERS to manage their own cards — nobody needs it to receive a card.",
  },
  {
    id: "swift-links",
    title: "Swift Links — the link-in-bio page",
    audience: ["visitor", "user"],
    triggers: [
      "swift link", "swift links", "swiftlink", "swiftlinks", "links page", "bio page",
      "linktree", "link tree", "bio link", "instagram bio", "link in bio",
    ],
    answer:
      "Every card comes with a Swift Links page at swiftcard.me/links/<your-url> — your photo, bio, social icons, video previews and custom link buttons on one page. It is what you put in an Instagram or TikTok bio.",
    detail:
      "You set the bio, socials and extra buttons on the Socials step of the card builder (step 3), or the \"Socials\" tab when editing a card. How the page LOOKS is the separate \"Social design\" step/tab: pick a named Look — one tap sets the whole scheme. The Looks sit in three groups that drop open one at a time — all three start closed, tap one to open it, and a closed group still shows the name of your current look: \"Solid\" (one clean color behind everything), \"Gradient\" (two colors, softly blended down the page) and \"Glass\" (frosted and see-through, with color glowing behind). Every page defaults to the \"Photo match\" Look (the first one in Solid, with the caption \"colors from your photo\"): the page takes its background color from the header photo, so the photo fades straight into the page — light text on a dark photo, dark text on a light one, picked automatically so it is always readable. A logo in the header counts as the header photo: it fills the cover or the circle exactly like an uploaded photo does, and Photo match takes the page color from it. With initials or a video in the header there is no photo to read, so Photo match looks exactly like the light \"Paper\" Look. Initials always sit on a tile in the page's own colors, in the same color as your name. To change the color, pick any other Look, or set your own Page background (Pro); picking Photo match again goes back to the photo color. Free can choose Photo match, the light \"Paper\" or the dark \"Onyx\" — all three live in Solid — while every other Look and the custom background/text/font pickers are Pro. On the live page the cover or banner photo stays pinned at the top while you scroll, the page slides up over it and the photo fades into the page color, and a slim bar with the small photo and name appears at the top once the photo is gone (in the editor preview the photo does not move, because the preview does not scroll). This works the moment the page appears, even before it has finished loading on a slow connection. Double-tapping a Swift Links page does not zoom it in (pinch to zoom still works), so the photo, the bar and the badge never slide out of place. Solid also holds Paper, Blush, Sand, Chrome, Forest, Midnight, Orchid, Claret and Sage. Gradient holds Dawn, Tide, Nebula, Ink, Linen, Meadow, Lagoon and Sunset. Glass holds Frost, Mist, Aurora, Ember, Bloom, Jade, Graphite and \"Aura\" — which uses the owner's own headshot, blurred and dimmed, behind the frosted sheet instead of a designed color (with a plain dark page as the fallback if the card has no photo). A \"Connect button\" control on the same step sets the page\u2019s action color — the Connect button, plus any social icons set to Accent, with Solid/Outline link rows following it unless given their own color; Default uses the Look\u2019s. The \"Social icons\" control on the same step restyles the social chips at the top of the page — shape (Circle, Squircle or Square) and color (each network's own Brand color, all in the Look's Accent color, or quiet Mono) — and is also Pro. Free allows {limit.links} additional link buttons, shown as slim rows; paid plans are unlimited, and how each link looks is chosen on the \"Social design\" step/tab under \"Link buttons\" — for every link: \"Featured\" (full-width tile), \"Grid\" (half-width pairs) or \"Compact\" (a slim row). Featured and Grid tiles show the link's own preview image, or tap \"Upload photo or video\" to use your own photo or a short video that plays muted on the tile; Compact rows get a \"Row style\" of \"Standard\", \"Solid\" or \"Outline\". The Socials tab is where links are added, removed, put in order (drag the dotted grip on a row) and edited (tap a link, change it, \"Save link\"). There is also an \"+ Add a section header\" option on Socials, under the list and above \"Button text\", to break a long page into titled sections; drag a header to where its section should start. The same headers also show in the links list inside the \"Swift Links\" box on your card page (the page your QR code and card link open): each one is a slim, small-caps title row above the links that follow it, in the same order as on the Swift Links page. A header with no link under it (one left at the end of the list, or straight before another header) is hidden there, since it would title nothing. Video previews, featured tiles, the grid, uploaded tile media and section headers are Pro. Visitors also see a small light lightning-bolt badge in the top-left corner of every Swift Links page (all plans) that stays in that corner while you scroll — tapping it opens a \"Create your own Swift Links\" invite with a free-signup button and a link to the SwiftCard site; it only appears for visitors on the web, never in the iOS app or the owner's editor preview.",
  },
  {
    id: "who-its-for",
    title: "Who SwiftCard is built for",
    audience: ["visitor"],
    triggers: [
      "who is this for", "is this for realtors", "real estate", "realtor", "contractor",
      "insurance agent", "loan officer", "lawyer", "photographer", "barber", "stylist",
      "car sales", "my industry", "for my business",
    ],
    answer:
      "SwiftCard works for anyone who meets people and wants to be remembered, and there are pages written for real estate agents (open-house QR sign-ins), contractors, insurance agents, loan officers, lawyers, photographers, barbers and stylists, and car salespeople. There's a dedicated page for each at swiftcard.me/for/<industry>, e.g. swiftcard.me/for/real-estate-agents.",
    detail:
      "The /for/[slug] pages (real-estate-agents, contractors, insurance-agents, loan-officers, lawyers, photographers, barbers-and-stylists, car-salespeople) walk through how that profession uses SwiftCard: where they share the card, what lead capture replaces (sign-in sheets, fishbowls, DMs), and industry-specific FAQ. When a visitor names their industry, point them at the matching page; when their industry isn't listed, the honest answer is that SwiftCard is industry-agnostic — cards, QR/NFC sharing, lead capture and follow-up work the same everywhere. For visitors comparing tools, swiftcard.me/compare has the full side-by-side table, and /compare/[slug] pages (linktree-alternative, popl-alternative, blinq-alternative, hihello-alternative, mobilo-alternative, linq-alternative) each compare SwiftCard against one competitor, using only what that company's own site says (checked December 2026). The short version of SwiftCard's side: the card, a link-in-bio page, a contacts list and follow-up you switch on per contact (email on every plan, texts on Pro), in one product. Never say a competitor lacks a feature: their pages not mentioning it isn't proof. Those pages show a competitor's price only where that company publishes it on its own pricing page (Blinq and HiHello); Linktree, Popl, Mobilo and Linq are shown without numbers. Linq's site says it no longer sells digital business cards. The old Dot page was taken down (its facts couldn't be checked) and redirects to /compare. Never quote a competitor's price from memory: point the visitor to the compare page or to the competitor's own site.",
  },
  {
    id: "sharing-a-card",
    title: "Every way to share a card",
    audience: ["visitor", "user"],
    triggers: [
      "share", "share my card", "how do i share", "send my card", "other ways to share",
      "share link", "how do people get my card", "qr", "qr code", "scan",
      "scan to connect", "full screen card", "show my card", "sideways", "landscape",
      "download qr", "download my card", "save qr code", "qr png", "card png", "save to photos",
    ],
    answer:
      "On the dashboard, the blue \"Show QR\" button opens a full-size QR code for the person in front of you to scan — just the code, in the same colors as the QR printed on your card, on a dimmed screen; hold the phone up, they point their camera at it, and your card opens on their phone; tap anywhere outside it to close. A switch under the code picks what it shares: \"Card link\" opens your card, and \"Contact · no signal\" saves your contact straight to their phone with no internet on either side (it's chosen for you when your phone has no signal). \"Share link\" under it opens your device's share sheet with your card link (in the iPhone app, version 1.0.7 or later, choosing Messages also attaches your contact card, so someone who hasn't saved your number can save you in one tap; every other app gets just the link) (on a computer, the Mac or Windows share panel; a browser without one, like Firefox, copies the link instead and says \"Link copied!\") — and \"Other ways to share\" opens everything else, in this order: \"Add to Apple Wallet\"; \"Save as a picture\" with \"Download card (PNG)\" (a picture of your card exactly as it looks) and \"Download QR (PNG)\" (the same QR code Show QR shows, in your card's colors); your card link to copy; and the NFC card writer. On an iPhone or in the app, a download opens the share sheet with the picture in it — tap \"Save Image\" to put it in Photos; if a \"Your picture is ready\" box appears instead, tap \"Save picture\" or press and hold the picture. On a computer it downloads like any file. There is no download button under the card itself, on any device — \"Download card (PNG)\" in \"Other ways to share\" is the one place to save it as a picture. You can also tap your card in the \"Your Card\" panel on a phone: it opens full screen and sideways, with the smaller QR code printed on the card itself.",
    detail:
      "The \"Links\" tab (/share) is where the Swift Links URL and the Swift Signature generator live. It has a switch at the top with three sides, \"Swift Links\", \"Swift Signature\" and \"Create +\", and opens on Swift Links. Create + is where you link anything to your SwiftCard (see the Create + entry). The Swift Links side shows a small preview of your real Swift Links page (tap it to open the page), the link with a Copy button, \"Open Swift Links →\", and \"Edit my links\", which opens the card editor on its Socials tab. The Swift Signature side shows your signature inside a sample email, with the \"Copy signature\" button and the setup steps right under it. Everything shares the same card page, so a printed QR or a written NFC card keeps working after you edit the card — they store the link, not the details. Each sharing surface tags itself, so the dashboard can tell you a visit came from a QR scan, an NFC tap, Apple Wallet, or a plain link.",
  },
  {
    id: "texted-link-not-clickable",
    title: "A texted card link isn't tappable or has no preview",
    audience: ["user"],
    triggers: [
      "link not clickable", "link isn't clickable", "link is not clickable", "can't click the link",
      "can't tap the link", "link not blue", "link won't open", "link doesn't open", "no preview",
      "preview not showing", "had to copy and paste the link", "paste it into safari",
      "link works for some people", "unknown sender", "texted my card", "texted my link",
    ],
    answer:
      "That's an iPhone rule, not your link or their iOS version: Messages switches off links, and doesn't load their preview, in a text from a number the person hasn't saved, until they save you or reply. People who already have you saved get the link and the preview normally. In the SwiftCard iPhone app (version 1.0.7 or later), texting your card from \"Share link\" (pick Messages) or from a contact's \"Share by text\" attaches your contact card too. They tap the card, tap \"Create New Contact\", and your link becomes tappable with its preview. In person, \"Show QR\" skips the problem entirely.",
    detail:
      "Apple added this against scam texts, and iOS 26's \"Screen Unknown Senders\" filters such messages into a separate list too. Nothing about the link can turn it back on; only the recipient saving the sender or replying does. The thing people get wrong: the contact card only makes you a known sender if it holds the mobile number you text from. If your card shows only an office line, they still get your contact, but the link stays off until they reply. Add your mobile under Dashboard → My Cards → \"Edit\" → Card info → \"How people reach you\" → \"+ Add number\". Older app versions and the website send the link alone, because a browser can't attach a file to a text; update the app from the App Store. Android's Messages doesn't switch off links from unknown numbers. Texts sent by SwiftCard itself (\"Share by both\" and follow-ups) come from SwiftCard's number, not yours.",
  },
  {
    id: "apple-wallet",
    title: "Apple Wallet pass",
    audience: ["visitor", "user"],
    triggers: [
      "apple wallet", "wallet", "wallet pass", "add to wallet",
      "google wallet", "android wallet",
    ],
    answer:
      "Your own card can go in Apple Wallet: dashboard → \"Other ways to share\" → \"Add to Apple Wallet\". In the iPhone app, a card you've just made also shows \"Add to Apple Wallet\" right above Show QR; tap it, or the X in its corner, and it goes away for that card for good. It's always still in Other ways to share. The pass is designed from your card — the same colors, the same texture, your headshot or logo, your name and title — with your phone and email below and a big QR, so it's a couple of taps away and shows on Apple Watch. On a Windows or Linux computer the same spot shows a QR code instead of the button: scan it with your iPhone's camera and the pass opens in Wallet on the phone. {wallet.android}",
    detail:
      "What the pass copies from the selected card: the top band is the card's main panel in its exact color or gradient, with the same finish (Linen, Carbon, Brushed and the rest) and the template's own details, such as Classic Pro's dot pattern and blue-to-violet bar along the bottom. Your name, title and company are set in the card's colors, and the PHONE and EMAIL labels use the card's accent color, so a pink card gets pink labels. A two-color card gives a two-color pass: Classic Pro is a navy band with a white lower half, because the card's details side is white. A one-color card stays one color top to bottom. What Apple doesn't allow, and people ask about: the QR code on the pass is always black on white, even when the QR on your card is colored. Apple Wallet draws that code itself and has no setting for its color. Only the top band can carry a texture, because Apple paints the rest of the pass one flat color. The typeface is Wallet's own. The pass keeps itself current: once it's in Wallet it registers with SwiftCard, so editing your card (colors, finish, details) updates the pass already on the phone, usually within moments and always within a day. There's no need to re-add it. Two things people expect that aren't there. There is no \"Add to Apple Wallet\" button on the public card page — a visitor cannot add SOMEONE ELSE's card to their Wallet, only save them as a contact. There IS an Apple Watch app now (see the Apple Watch answer) — the Wallet pass is no longer the only thing on the wrist. The website shows what a pass looks like (swiftcard.me/products/wallet) but cannot add one: a pass only exists once you've built a card and signed in.",
  },
  {
    id: "apple-watch",
    title: "SwiftCard on Apple Watch",
    audience: ["visitor", "user"],
    triggers: [
      "apple watch", "watch", "watch app", "watchos", "on my wrist", "wrist",
      "watch complication", "complication", "watch face", "share from my watch",
    ],
    answer:
      "If you have the iPhone app, SwiftCard is on your Apple Watch too. Open it and your card's QR code fills the screen for someone to scan — your name and company are just below. There is nothing to set up: the watch picks up whichever card is active on your phone.",
    detail:
      "It comes WITH the iPhone app (version 1.0.5 and later — on an older version, update SwiftCard from the App Store first; until then the Apple Wallet pass is how the card reaches the watch), as part of the same download — there is no separate watch app to install, though you may need to switch it on in the iPhone's Watch app under Available Apps. Add the complication to a watch face (\"My SwiftCard\") and your card is one tap from a raised wrist. Three things worth knowing. It works without your phone: the card is stored on the watch, so the QR still shows with the phone off or left at home. It follows your active card automatically — change cards on the phone, and the watch changes with it. And signing out on the phone clears the watch too. If the watch says \"Open SwiftCard on your iPhone\", open the iPhone app once while the watch is nearby and it will catch up. There is no Android or Wear OS version.",
  },
  {
    id: "offline",
    title: "Showing your card with no signal",
    audience: ["visitor", "user"],
    triggers: [
      "offline", "no signal", "no internet", "no wifi", "no service", "without internet",
      "works offline", "bad reception", "no connection", "airplane mode", "you're offline",
      "contact qr", "contact · no signal", "conference", "trade show", "bad service",
      "save without internet", "vcard qr",
    ],
    answer:
      "Your card works with no signal. On the dashboard tap \"Show QR\", then set the switch under the code to \"Contact · no signal\". That code holds your contact itself, and the other person's camera saves it straight to their contacts with no internet on either phone. When your own phone has no signal, Show QR opens on Contact by itself. The other setting, \"Card link\", opens your full card, which needs signal on their phone the first time. Once someone has opened your card, it stays on their phone: it opens again with no signal, and \"Save Contact\" still works.",
    detail:
      "What the Contact code carries: your name, title, company, phone numbers, email, website, address, and your card link. It can't carry your photo, bio or social links, because a QR code has no room for them. The card link in the saved contact brings all of that back once they have signal, and those visits show as \"Contact QR\" in your traffic. The scan itself is never counted as a view, because nothing reaches SwiftCard. A very full card drops the address first, then the website, to keep the code easy to scan.\n\n" +
      "For the person you meet: a card they've opened once is saved on their phone (their 25 most recent). It opens again with no signal, and \"Save Contact\" still hands over the full contact with your photo. If they press \"Share your info\" with no signal, they see \"Saved on your phone\". It is sent to you by itself once they're back online with the page open, or the next time they open any SwiftCard page. Their views, saves and link taps are kept and sent the same way. The limits are real: the very first time anyone opens a card needs signal. iPhone Safari clears saved cards after about 7 days without a visit to swiftcard.me. In-app browsers (Instagram, LinkedIn, Gmail) and private browsing keep nothing.\n\n" +
      "Opening SwiftCard yourself with no signal: in a browser or the Android app you get a \"You're offline\" screen. It shows your card's QR codes, Contact first, with the same switch, plus the cards saved on that phone. Your codes are there as long as you opened your dashboard on that phone with signal at some point. The iPhone app, version 1.0.6 and later, shows \"You're offline\" with your card's link QR full screen. Older versions show a blank screen, so update from the App Store. That screen shows the card that was active the last time the app was open with signal, with your name, company and card link, plus a \"Try again\" button, and it reloads by itself the moment the connection is back. If the app is already open when the signal drops, Show QR there has the Contact switch too. If you've never opened the app signed in, or you signed out, there is no saved card and it only says \"You're offline\". Signing out also removes your codes from the browser's offline screen.\n\n" +
      "Other ways to show your code with no signal: the Apple Wallet pass, the \"My SwiftCard QR\" home-screen widget and the Apple Watch app all keep your link QR on the device, and a blank NFC card or tag needs no signal on your side either. Those only carry your card's link, so the other person's phone needs internet to open it. Use the Contact code when theirs has none.",
  },
  {
    id: "nfc",
    title: "NFC cards and tags",
    audience: ["visitor", "user"],
    triggers: ["nfc", "tap to share", "nfc card", "nfc tag", "tap my phone", "write nfc"],
    answer:
      "Buy any blank NFC tag or card, then write your card link to it once — after that a tap opens your card on the other person's phone, with nothing for them to install. The writer is on the dashboard under \"Other ways to share\" → \"NFC card\".",
    detail:
      "Writing a tag from the browser only works on Android Chrome, so that is the only place the \"Write to a tag\" button appears. On an iPhone, in the app or on a computer, the NFC card section gives you the link with a Copy button and points you at a free app like NFC Tools, where you write the same link by hand. IMPORTANT and often misunderstood: NFC goes from a CARD or TAG to a phone — it does not work phone-to-phone. An iPhone cannot present itself as a readable tag to another phone, so \"tap my phone against yours\" is not something SwiftCard or anyone else can do. Say \"NFC card\" or \"NFC tag\", and offer the QR code or the link for the phone-to-phone case.",
  },
  {
    id: "swift-signature",
    title: "Swift Signature — your card in your email",
    audience: ["visitor", "user"],
    triggers: [
      "signature", "email signature", "swift signature", "gmail signature", "outlook signature",
      "signature generator",
    ],
    answer:
      "Swift Signature turns your card into an email signature for Gmail, Outlook, Apple Mail and the rest. Open the \"Links\" tab (/share) and tap \"Swift Signature\" in the switch at the top (the page opens on Swift Links, which is the usual reason people can't find it). Your signature is shown there inside a sample email: tap \"Copy signature\" under it (it's ready straight away; right after you change your card it shows \"Generating from your card…\" for a few seconds while it makes the new picture, then \"Copied ✓\"), then open your email with the Gmail, Outlook or Yahoo button, paste it into the Signature box and save. In Gmail the button opens Settings on the General tab — scroll down to \"Signature\", paste, then click \"Save Changes\" at the very bottom (forgetting that button is the usual reason a signature vanishes). The Outlook button opens personal Outlook; a work or school account uses the \"Open it here\" link under the buttons. It's on every plan.",
    detail:
      "The signature is a picture of your card that links back to your card page, so anyone replying to an ordinary email can still save you or share their details back. It is the card exactly — same fonts, sizes, spacing, colors, logo and photo. If a signature ever looks slightly different from the card (smaller text, more space between the lines), it's an older picture: opening the Swift Signature side redraws it from the card automatically, and the picture already pasted in your email updates itself once the mail app refreshes its copy. Because it's a snapshot rather than a live render, changing your card design takes about a day to show up in signatures already pasted into inboxes — mail apps cache the image. The Links page (and the \"Update your email signature\" notification) prompts you to re-copy only when the card itself changed (card info or card design): an amber note on the Swift Signature side, and a small amber dot on the \"Swift Signature\" switch so you see it from the Swift Links side too. Edits on the \"Socials\" and \"Social design\" tabs never trigger it — socials aren't drawn on the card, so the signature doesn't change. The one exception is a Custom-design card with a socials block turned on, because those handles are on the card. Automated follow-up emails sign off with the same card image automatically, and texts end with your card link, which unfurls into a card preview in messaging apps.",
  },
  {
    id: "create-link-anything",
    title: "Create + — link anything to your SwiftCard",
    audience: ["user", "office-admin"],
    triggers: [
      "create", "create +", "create plus", "link anything", "link my signature", "my own signature", "existing signature",
      "make my signature clickable", "link a picture", "link a photo", "clickable picture", "clickable image",
      "attach my link", "paste my signature", "add link to image",
    ],
    answer:
      "Create + is the third side of the Links tab (/share). Paste your own email signature, any text, or a picture into the box — on a computer click the box and press ⌘V / Ctrl+V or drag a picture onto it; on a phone use \"Choose a picture\", or long-press the box and pick Paste (the \"Paste\" button does the same where the browser allows it). It comes back looking exactly the same, and every word and picture in it now opens your SwiftCard. Tap \"Copy\" once and paste it anywhere: in email, Google Docs, Word, Notion or a website it pastes just as you saw it and is clickable; in texts and social apps (iMessage, WhatsApp, Instagram) it pastes as your link, and that link's preview is the picture or signature you linked. Create + is part of Pro and Office.",
    detail:
      "What it does to a pasted signature: keeps every font, size, color, spacing and underline, and turns every piece of text and every picture into a link to the same address — including links that were already in it (their old website or LinkedIn link now opens the SwiftCard too). The address is swiftcard.me/<card url>/p/<code>; it opens the card itself, and visits from it show as \"Create link\" (contacts say \"via Create link\"). Pictures that were inside the pasted signature are stored by SwiftCard so they still show in other people's inboxes; a picture that lived only on the sender's computer (Outlook and Apple Mail sometimes paste these) can't be kept — the box says so, and it can be added with \"Choose a picture\". A single picture shows at its own size, up to 600px wide (the width of an email). Gmail only accepts signatures up to 10,000 characters; if the result is longer the box warns, and it still works in emails, Outlook and documents. The last thing you made is remembered on that phone or computer; \"Start over\" clears it. It normally comes back in a second or two; if the connection is too slow to store it, the box says \"That took too long\" instead of spinning, and pasting it again is all that's needed. The text-app preview takes a moment to appear the first time a new link is shared, and some apps cache an old preview for a while. A Free account sees the tab with an explanation instead of the box.",
  },
  {
    id: "lead-capture",
    title: "How a share becomes a contact",
    audience: ["visitor", "user"],
    triggers: [
      "lead capture", "capture leads", "how do i get leads", "share your info",
      "share my info", "who saved my card", "collect contact",
      "continue with google", "continue with apple", "fill with google",
      "share as", "share your details with",
    ],
    answer:
      "Anyone looking at your card can use \"Share your info\" to send you their name, email and phone. That lands in your Contacts straight away, tagged with which card it came from and how they reached you — and it can trigger an automatic follow-up.",
    detail:
      "The form is on every public card page, and it asks for contact details only — no consent box, because sharing details is not signing up for texts (changed 2026-09-20). A contact captured this way is never texted automatically: text follow-ups start only when you set one up for that person and confirm you have their permission. Email follow-ups are unaffected. Saving your contact (the .vcf) is a separate action and does not by itself tell you who saved you — the \"Share your info\" form is what creates a contact. Every time someone taps Save Contact on your card (or scans its QR code to save you), a \"Let <your first name> have yours too\" sheet opens asking for their name and phone (email optional), already filled in if they have shared before; \"No thanks\" closes it. Above the boxes on all three share forms (that sheet, \"Share My Info\" on the card, and \"Connect with <name>\" on Swift Links), \"Continue with Google\" fills in their name and email from the Google account they pick in a small Google window. They still type their phone and tap the form's own share button: nothing reaches you until they do, nothing is saved before that, and no SwiftCard account is made. \"Continue with Apple\" works the same way where it is switched on; Apple shares a name only the first time someone uses it with SwiftCard, and a \"Hide My Email\" address is left out because mail from your own inbox can't reach it. The buttons don't show inside Instagram, Facebook or TikTok's built-in browser (Google blocks sign-in there), in the SwiftCard app, or when the form is already filled in from an earlier share. Someone who has shared their details on any SwiftCard before gets a one-time \"Share your details with <your first name>?\" sheet a couple of seconds after opening your card or Swift Links page, with the name, phone and email they shared last time filled in and editable. \"Share as <their first name>\" sends them to you exactly like the share form does: a named contact, with this visit and every later one under their name. \"Not now\" or ✕ sends nothing, and they stay anonymous to you. It shows once per browser for each card owner, and never to someone who has never shared, someone who already shared with you, someone who opened your personal link, on your own card, or on top of the Save Contact sheet or the free-card invite.",
  },
  {
    id: "made-with-swiftcard-badge",
    title: "The \"Made with SwiftCard\" badge",
    audience: ["visitor", "user"],
    triggers: ["badge", "made with swiftcard", "branding", "remove branding", "white label", "your logo on my card"],
    answer:
      "There's a small \"Made with SwiftCard — Get yours free\" badge: on a card page it appears once a visitor taps Save Contact, on every plan. A Swift Links page ends with a \"Made with swiftcard.me\" footer link only on the Free plan — Pro and Office pages don't show it, though the small lightning-bolt badge in the top-left corner of every Swift Links page stays on all plans. On the Free plan, the bottom of the card page also has a gradient \"Create your free SwiftCard\" button (with the SwiftCard logo) under \"Share this card\"; Pro and Office cards don't show that button. A paid plan also removes SwiftCard's branding on the automated emails and texts you send.",
    detail:
      "Be precise here, because it's easy to overstate and it's a paid promise. Paying removes two things: SwiftCard branding in automated follow-up emails and texts, and the gradient \"Create your free SwiftCard\" button at the bottom of the card page under Share this card (Free cards only since 2026-10-05). It does NOT remove the \"Made with SwiftCard\" badge that appears after Save Contact, or the visitor invites below — those are universal, on Free, Pro and Office alike. If someone asks whether upgrading takes the badge off their card page, the honest answer is no. Some marketing copy still says \"no SwiftCard branding anywhere\", which overstates it. The unsubscribe link in follow-up emails is never removed on any plan either; that's a legal requirement, not branding. VISITOR INVITES: someone viewing a card who saves the contact sees an invite to make their own EVERY time they save — phone or computer, by the Save Contact button or by scanning the card's QR code — right after the \"Share your info\" sheet closes. Someone who shares their info or taps a link may see the same invite once. It has a \"See how yours looks for free\" button and an example SwiftCard; on a Swift Links page every such invite is the same \"Create your own Swift Links\" sheet the lightning-bolt badge opens. It never shows to someone who already has a SwiftCard account, on the owner's own card, or inside the iPhone app — so to see it yourself, open a card in a private window where you are signed out.",
  },
  {
    id: "multiple-cards",
    title: "Having more than one card",
    audience: ["visitor", "user"],
    triggers: [
      "multiple cards", "more than one card", "second card", "switch card", "select a card",
      "select card", "my cards", "active card", "another card",
    ],
    answer:
      "You can hold several cards on one account — one per business, role, or language, each with its own URL, design, contacts and analytics. The \"My Cards\" section of the dashboard switches which card you're working on. Free is limited to {limit.cards} card; paid plans are unlimited.",
    detail:
      "Each card is genuinely separate: its own headshot, its own template, its own contacts. A card with no headshot will not borrow one from another card. If an account drops below a paid plan, extra cards stop loading for visitors — the QR codes and NFC cards pointing at them stop working until the account is paid again. The cards and their data are not deleted.",
  },
]);
