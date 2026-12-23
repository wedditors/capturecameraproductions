// Everything the chatbot can say. Change the text here; no other file is needed.
// ask: the button. say: the reply, one paragraph per line. words: typed words that lead to this answer.
export const HELLO = ['Hi. I’m the studio’s quick-answer bot.', 'Pick a question, or type your own.'];

export const ANSWERS = [
  {
    ask: 'What do you do?',
    say: ['We’re a post-production studio. We edit, grade, mix sound, design titles and graphics, and make 3D animation.', 'We can also shoot the film for you.'],
    words: 'what do services service offer edit editing editor video colour color grade grading sound audio mix titles graphics captions subtitles logo 3d animation help kaam karte kya क्या काम करते एडिट एडिटिंग सर्विस',
  },
  {
    ask: 'What does it cost?',
    say: ['There’s no fixed price list. The price follows what your project needs.', 'Send us the brief through the form or by email. We’ll talk it through and give you a quote for exactly that.'],
    words: 'cost price prices pricing rate rates charge charges fee fees budget quote money expensive cheap much kitna kitne paisa paise rupees daam कितना कितने पैसे पैसा दाम रेट कीमत खर्च',
  },
  {
    ask: 'How does it work?',
    say: ['First you send the brief: what you need, the footage you have and the date.', 'Then we talk it through and agree the scope, the price and the delivery date.', 'From there the project follows a set workflow, and we track it from brief to delivery.'],
    words: 'how work kaam karte काम करते process workflow works steps stages track tracking status progress system manage kaise tarika कैसे प्रोसेस तरीका ट्रैकिंग स्टेटस',
  },
  {
    ask: 'How long does it take?',
    say: ['That depends on the project. Tell us the date you need it by, and our reply will include a delivery date.'],
    words: 'long time days day weeks week deadline delivery deliver fast urgent quick soon turnaround when din samay jaldi kab दिन समय जल्दी कब टाइम',
  },
  {
    ask: 'Show me your work',
    say: ['Which kind would you like to see?'],
    work: true,
    words: 'work portfolio samples sample examples example showreel reel films projects previous show dikhao काम दिखाओ पोर्टफोलियो सैंपल',
  },
  {
    ask: 'Can you shoot it too?',
    say: ['Yes. Our crew films commercials, promos, interviews, documentaries, music videos, products, fashion, resorts and events.', 'The same studio then takes the footage into the edit.'],
    words: 'shoot shooting film filming camera crew shoots record videographer cameraman shut शूट शूटिंग कैमरा',
  },
  {
    ask: 'Which software do you use?',
    say: ['Premiere, Final Cut or Resolve. You can choose in the form, or leave it to us.'],
    words: 'software premiere final cut resolve davinci program project file सॉफ्टवेयर',
  },
  {
    ask: 'Where are you?',
    say: ['We’re in Delhi, India. The enquiry form takes projects from any country.'],
    words: 'where located location based delhi india city address office country abroad international kahan कहाँ कहां पता ऑफिस दिल्ली',
  },
  {
    ask: 'How do I reach you?',
    say: ['Write to contact@capturecamera.com, or start a project here and we’ll reply by email.'],
    email: true,
    words: 'contact email mail reach phone call number whatsapp talk speak human person sampark संपर्क ईमेल नंबर फोन बात',
  },
];

export const START = {
  ask: 'Start a project',
  words: 'start project hire book enquiry inquiry begin order new shuru शुरू प्रोजेक्ट',
  steps: [
    { key: 'services', say: 'What do you need? Choose all that apply.', many: true, options: ['Video editing', 'Colour grading', 'Sound', 'Titles and graphics', '3D animation', 'Shoot and edit'] },
    { key: 'type', say: 'What kind of video is it?', options: ['Commercial or promo', 'Corporate or event', '3D product video', 'Resort or real estate', 'E-commerce', 'Social reels', 'Music video', 'Something else'] },
    { key: 'footage', say: 'Is the footage ready?', options: ['Yes, all of it', 'Some of it', 'Not filmed yet'] },
  ],
  done: 'Good. I’ve filled that into the form. A few more answers there and your brief is ready.',
};

export const LOST = ['I don’t have an answer for that one.', 'Email contact@capturecamera.com and the studio will reply, or pick a question below.'];
export const GREETING = /^(hi+|hey+|hello+|hlo|how are you|kaise ho|namaste|namaskar|नमस्ते|हाय|हेलो|हैलो)$/i;
