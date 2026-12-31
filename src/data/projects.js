// ------------------------------------------------------------
// Your projects. To add a new one, copy an object and edit it.
//   description: short text shown on the card (about 2 lines)
//   details:     bullet points shown in the detail view when the card is clicked
//   live / code: links; set to null and that button shows as unavailable
//   image:       put a screenshot in /public/projects/ and write '/projects/my-shot.png'
//                (while it's null, the card shows a glowing icon instead)
//   icon:        fallback icon name from src/components/Icon.jsx
//   status:      short label shown on the card (e.g. 'Client project', 'Godot game')
// ------------------------------------------------------------
export const projects = [
  {
    id: 'ambey-pc',
    title: 'Jai Ambey Computer',
    description:
      'WooCommerce store for a computer shop in Bharatpur, with partial COD, order emails, SEO and a Gemini AI chatbot.',
    details: [
      'Full online store for a real local computer shop, built on WordPress + WooCommerce.',
      'Partial cash-on-delivery: customers pay a small advance online and the rest on delivery.',
      'Automatic order emails for the customer and the shop owner.',
      'On-page SEO so the shop shows up in local Google searches.',
      'A Gemini-powered AI chatbot that answers product questions.',
    ],
    tags: ['WordPress', 'WooCommerce', 'SEO', 'Gemini AI'],
    live: 'https://ambeypc.com',
    code: null,
    image: null, // TODO: '/projects/ambeypc.png'
    icon: 'store',
    status: 'Client project', // small label on the card
  },
  {
    id: 'hostel-canteen',
    title: 'Hostel Canteen POS',
    description:
      'Canteen management web app that tracks udhaar (credit) and keeps UPI and cash records for every order.',
    details: [
      'Point-of-sale app made for my college hostel canteen.',
      'Udhaar (credit) tracking per student, so nobody forgets who owes what.',
      'Separate UPI and cash records for every sale, with daily totals.',
      'Runs in the browser on any phone and is deployed on Vercel.',
    ],
    tags: ['JavaScript', 'Web App', 'Vercel'],
    live: 'https://hostel-canteen.vercel.app',
    code: null, // TODO: GitHub repo URL
    image: null,
    icon: 'app',
    status: 'Live web app',
  },
  {
    id: 'hostel-escape',
    title: 'Hostel Escape',
    description:
      'A stealth game about sneaking out of a college hostel at night without getting caught by the warden.',
    details: [
      'Stealth game made in Godot.',
      'Avoid the warden’s line of sight, hide in rooms and time your moves.',
      'Inspired by real hostel life.',
    ],
    tags: ['Godot', 'GDScript', 'Game Design'],
    live: null,
    code: null,
    image: null,
    icon: 'gamepad',
    status: 'Godot game',
  },
  {
    id: 'open-world',
    title: 'Open-World City Game',
    description: 'A GTA-style open-world game made in Godot, with a city to explore, vehicles and free roam.',
    details: [
      '3D open-world game built in the Godot engine.',
      'Explore a city on foot or by vehicle.',
      'A big learning project in 3D movement, cameras and level design.',
    ],
    tags: ['Godot', '3D', 'GDScript'],
    live: null,
    code: null,
    image: null,
    icon: 'gamepad',
    status: 'Godot game',
  },
  {
    id: 'shadow-gaming',
    title: 'Shadow_Gaming',
    description: 'My YouTube gaming channel: gameplay videos, thumbnails and the full channel branding.',
    details: [
      'Gaming channel I run on YouTube.',
      'Designed the logo, banner and thumbnail style myself.',
      'Recording and editing gameplay videos.',
    ],
    tags: ['YouTube', 'Branding', 'Video'],
    live: 'https://www.youtube.com/@shadow_gaming08',
    code: null,
    image: null,
    icon: 'youtube',
    status: 'YouTube channel',
  },
];
