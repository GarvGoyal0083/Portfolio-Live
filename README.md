# Garv: portfolio

My portfolio as a drive through a white miniature city. Scroll the page and a small red car
drives past one stop for each part of the site. Red marks the things that are mine.

Built with **Vite**, **React** and **React Three Fiber** (three.js). The whole city is made in
code. Only the red car and the police cars are 3D model files (`car.glb` and `police.glb` in `src/city`),
made in Blender from my own car models.

**Live site:** https://garv-portfolio-3d.vercel.app

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install      # download the libraries (only needed once)
npm run dev      # start the site, then open http://localhost:5173
```

```bash
npm run build    # make the final version in the dist folder
npm run preview  # look at the final version on http://localhost:4173
```

## Change the content

All texts are in `src/data`. You don't need to touch the rest.

| File | What is in it |
|---|---|
| `site.js` | name, intro, college, email, social links, contact form ID |
| `projects.js` | the projects: title, description, details, tags, link |
| `services.js` | the three services |
| `skills.js` | skills, and what I'm learning |

- A project only gets a "Visit site" button if its `live` link is filled in.
- A social link that is empty (`''`) is hidden.

### Make the contact form send messages

1. Make a free form on [formspree.io](https://formspree.io).
2. Copy the last part of its address: `https://formspree.io/f/xayzabcd` → `xayzabcd`.
3. Paste it into `formspreeId` in `src/data/site.js`.

Until then, "Send message" opens the visitor's email app with the message filled in.

## Folders

```
prerender.js       writes the text into index.html during the build, so it shows immediately
src/
  App.jsx          puts the page together
  styles.css       all colours, fonts and layouts
  data/            the content (see above)
  sections/        the parts of the page: Header, Home, About, Projects, Services, Contact
  components/      MiniMap, ErrorBoundary (keeps the page working if the 3D part fails)
  hooks/           useDevice: phone or desktop? fast or slow? less motion?
  city/            the 3D city
    settings.js    colours, road shape, letter size
    stops.js       where every stop is and how the camera films it
    drive.js       turns the scroll position into a place on the road
    layout.js      where the buildings, trees and lamps stand
    car.glb        the shapes of my red car (no textures)
    police.glb     the shapes of the police car, used for both of them
    realCar.js     paint, glass, reflections, steering, leaning and brake lights of these cars
    Car.jsx        the simple car (parked cars, and the stand-in for the detailed cars)
    models/        one file per stop: Campus, ComputerShop, Canteen, Hostel, OpenWorld, DriveIn
```

## Common changes

- **Camera at a stop:** `src/city/stops.js`. `distance`, `height` and `subjectAt` do the most.
- **Colours of the page:** the list at the top of `src/styles.css`.
- **Colours of the city:** `src/city/settings.js`.
- **The red car and the police cars:** colours and movement are in `src/city/realCar.js`. For another model,
  replace `car.glb` or `police.glb`. It needs an object called `body` and one called `wheel`, the front has to
  point to +x, and the materials need the names used in `makeMaterials`. The sizes at the top of `realCar.js`
  must fit the model.
- **New project:** add it to `src/data/projects.js`, add a stop with the same `id` in
  `src/city/stops.js`, build a model in `src/city/models/` and add it to `src/city/CityScene.jsx`.

## Good to know

- The text shows up first. A big red "GARV" in plain HTML stands in until the 3D city is ready,
  and it stays if a device can't show 3D.
- The city is only drawn when something moves (`src/city/view.js`). While the car is parked, the
  graphics card rests, except at the three stops with a moving flag, warden or helicopter.
- Simple cars made in code drive until `car.glb` and `police.glb` are loaded. If a file is missing, they just
  keep driving.
- Phones get smaller shadows and no extra effects. Computers only get the effects if their graphics
  card is clearly fast. If the drive is not smooth, the sharpness goes down in small steps, and up
  again later (`src/city/Quality.jsx`). This waits until the car is parked, because it stops the picture for
  a moment.
- In the climb to Contact, the shadows are only drawn for every second picture (`src/city/Camera.jsx`).
- The message field in the contact form has no resize grip on purpose: drawing it froze the drive for a moment.
- Don't test a build only with `npm run preview`: it hides missing files instead of showing a 404.
- `public/preview.jpg` is the picture people see when you share the link. Its tags, and the address of the
  site, are in `index.html`.
- If a visitor has "reduce motion" switched on, the camera jumps from stop to stop.

## Deploy

The site needs no server. Connect the GitHub repo to [Vercel](https://vercel.com), and every
push to `main` goes live. Vercel finds the right settings by itself.

The font is [Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License).
