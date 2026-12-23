# Handoff: Capture Camera website

Last updated: 24 Dec 2026 (IST), after the no-prices note for the chatbot.
Read this first when continuing the work, in any tool. Update it after every change that goes live.

## हिंदी में, एक नज़र में

- **मकसद:** capturecamera.com के लिए एक पेज की बहुत प्रीमियम वेबसाइट, जिसमें सबसे ज़्यादा ज़ोर एडिटिंग और पोस्ट-प्रोडक्शन पर हो, और जो क्लाइंट लाए।
- **अभी कहाँ है:** साइट बन चुकी है और Hostinger पर लाइव है (मुफ़्त पते पर)।
- **आखिरी काम:** शूट सेक्शन में धुंधली फ़ोटो की जगह 3D लेंस, नया फुटर लाल आइकन के साथ, काम वाले सेक्शन में स्टार टैब (5 खास वीडियो), पूरी साइट पर लाल रंग और एनिमेशन, अंडरलाइन हर जगह से हटी।
- **चैटबॉट:** साइट पर बटन वाला चैटबॉट है, बिना API key के। सवाल-जवाब `src/chat-answers.js` में हैं।
- **आगे:** अच्छी क्वालिटी के वीडियो/फ़ोटो, Google Sheet से फ़ॉर्म जोड़ना, फिर असली डोमेन।

## Goal

A single-page site for Capture Camera Productions, a video studio in Delhi. It should win clients, mainly for **post-production** (edit, colour, sound, titles, 3D animation), with shoots second. The owner wants it very premium, fresh and aesthetic, with 3D and scroll animation. The owner writes in Hindi/Hinglish: reply in simple Hindi.

## Where things are

| What | Where |
| --- | --- |
| Live site | https://punctual-green-hummingbird-25.hostingersite.com/ (Hostinger, static files) |
| Source code | GitHub `wedditors/capturecameraproductions`. Newest code: branch `main`, or an open pull request if there is one |
| This file | Repository root, and on Hostinger next to `public_html` (not public) |
| Old GitHub Pages copy | https://wedditors.github.io/capturecameraproductions/ Rebuilt on every push to `main`. Not the site we show clients |
| capturecamera.com | Still the old Wix site. DNS is at Wix, email is on Google |

How to run the code and where to change text, films, video and colours: `README.md`.

## Decisions from the owner

- **Hostinger is the main place.** Every change goes live there first. GitHub keeps the source and this file.
- **No studio phone numbers or WhatsApp links** anywhere. Only contact@capturecamera.com.
- Contact form works like the one on wedditors.com. Google Sheets gets connected later, when asked.
- **Do not connect capturecamera.com yet.** Asked on 24 Dec, the answer was "not now".
- **No underlines, ever,** on links, tabs, headings or anything else. Hover changes colour only: white (or black) turns red.
- **Red `#f80000`, the logo dot, is the main accent.** The second line of every headline is red. Use it well across the site.
- **Work tabs:** no film counts and no "All" tab. The first tab is a plain star icon with 4 to 5 special films (gym, 3D, travel, colour grading) that turn with the scroll.
- **Animation in every section.**
- Social links are icons, not words.
- **No prices anywhere, chatbot included.** The price is agreed with each client after talking through what they need. Work is presented as a set workflow, tracked from brief to delivery.
- **Chatbot:** the owner chose the kind with buttons and fixed answers, no API key. An AI bot only if asked for.
- Current photos and videos come from the old site and are placeholders until better files arrive.
- wedditors.com and app.wedditors.com are on the same Hostinger plan. Never touch them.

## Design in short

Black, near-black and a light studio grey for the opening and the form. The only colours are the footage and record red `#f80000`. The logo's red dot is a 3D ball: it ends the headline, becomes the timeline playhead, then the play button. The opening is a curved ribbon of film that unrolls into an editing timeline on scroll, then the showreel. The owner disliked the first version (scattered flat rectangles), so do not go back to it.

Page order: hero and showreel, services, grading slider, work drum (29 films), shoots, contact form, footer.

The shoot section is a 3D cinema lens built in code (`src/lens.js`): its iris opens on scroll and the showreel plays inside. `public/media/lens*.webp` are stills of it for browsers without 3D. The featured films are the `PICKS` list in `src/data.js`.

The chatbot (`src/chat.js`, all wording in `src/chat-answers.js`) runs in the page and sends nothing anywhere. It answers from buttons or typed words (English, Hinglish, Hindi; replies are in English), shows work by category, and "Start a project" fills the first answers into the contact form. It says only what the site already says: no prices and no day counts. Its button hides over the opening and from the contact form down, where it would cover other buttons.

## Done

1. Whole site built: 3D scene, all sections, five-step form, film player, reduced-motion and no-3D fallbacks.
2. Opening redesigned as the film ribbon. Phone numbers removed.
3. Put on GitHub Pages, then moved to Hostinger as a new, separate website.
4. Mobile pass: cut-off headline fixed (it was measured before the fonts arrived), 320 px phones, phones held sideways, tap targets, first load on a phone from about 3.8 MB to 0.8 MB.
5. Red pass, on the owner's notes: blurry projector photo replaced by the 3D lens, dark services and grading sections, red headlines and hovers, all underlines removed, featured star tab, work section pinned so the scroll turns the films, new black footer with red icons, arrival animations everywhere.
6. Chatbot added.

## Open

- [ ] Better videos and photos from the owner
- [ ] Tracking system: the owner mentioned one. Ask whether clients should see it on the site or only the team
- [ ] Google Sheet: put the Apps Script URL in `ENQUIRY_ENDPOINT` in `src/config.js`, build, deploy, send a test enquiry. Until then the answers open in the visitor's email app
- [ ] Domain, only when the owner says so: add it in Hostinger, change A/CNAME at Wix, **leave the MX records alone**. Link previews (`og:image`) already point to www.capturecamera.com and work only after this
- [ ] Owner may want the visitor's WhatsApp field removed from the form (asked, not answered)
- [ ] Never tested: smoothness on real phones, YouTube playback inside the player

## Deploy to Hostinger

1. `npm ci && npm run build`
2. Zip the **contents** of `dist/`, so `index.html` is at the top of the zip.
3. Put it on the website above: hPanel → File Manager → `public_html`, or the Hostinger connector (`hosting_files_start-upload`, then `hosting_websites_deploy-static-site-archive`). This replaces everything in `public_html`.
4. Make sure the zip is gone from `public_html`, then open the site on a phone and a computer.
5. Update this file here and on Hostinger, and push the source to GitHub.

## Watch out

- The GitHub repository is public. No passwords, keys or private numbers in it. The removed phone numbers are still in its old history.
- A push to `main` also rebuilds the old GitHub Pages copy.
- After changing the opening, check 320, 390, 768 and 1366 px and a phone held sideways. `src/stage.js` places the ribbon relative to the headline.
- The owner may open the old Claude preview link instead of the live site. Update it with every change, or it shows old designs.
- `public/.htaccess` makes browsers check for a new page on every visit.
- In shaders, clamp what goes into `exp()`: an overflow there once painted part of the lens iris black.
