# Abhishek Kumar — Portfolio

A responsive portfolio with a pointer-responsive introduction, project cards, and an interactive 3D works district.

## Run locally

From this directory, run `npm run dev` and open [http://localhost:5173](http://localhost:5173).

## Portfolio AI assistant

The terminal section has a local portfolio FAQ fallback, so common questions
work without credentials. For generative answers, it can use a server-side
OpenAI API proxy. Set `OPENAI_API_KEY` in the server environment; the key is
never sent to the browser. `OPENAI_MODEL` is optional and defaults to
`gpt-4o-mini`. Do not commit API keys.

Run `npm run build`, then `npm start` to serve the production build. Static-only
hosting supports the local FAQ; deploy the Node server for generative answers.

## Sketch corridor

Open **Corridor** and scroll over the preview to enter. Scroll, swipe vertically, or use the arrow keys to travel through the finite corridor. Click a door to enter its room, or use the paper map to jump directly to a room. At the exit, scrolling continues to the Arcade section.

- **Gallery** — drag or scroll across the rooftop and select a hanging project card to inspect it. Open the project to see its portfolio overview.
- **About** — scroll or swipe through the story.
- **Studio** — drag to rotate the floating monitors.
- **Contact** — select a sign to view its action. Add your public profile URLs to `contactLinks` in `room-scenes.js` to enable direct social links.
- The trophy opens locally saved achievements. The speaker toggles optional ambient audio. Use the back arrow to return to the corridor and × to exit.

The corridor uses Three.js and locally drawn textures. Room illustrations and interactive controls are in `room-scenes.js`, with styles in `corridor.css`.

## Works district

Open **Arcade**, then select **Play game**. Move with WASD or the arrow keys, jump with Space, and drag to look around. Click a project screen or press E near one to open its overview. Collect all three signals and reach the portal. The game includes touch controls, a works browser, pause, restart, and optional sound.

The district uses WebGL and a locally bundled copy of Three.js. If WebGL is unavailable, the page shows a static project preview. The original 3D scene and artwork are in `arcade.js`. Three.js is licensed under MIT in `vendor/THREE-LICENSE.txt`.

## Personalize

- Edit the name, role, introduction and email address in `index.html`.
- Edit profile and project descriptions in `app.js` and the works district data in `arcade.js`.
- Set the contact email in `nexus-data.js` before sharing.
- Adjust styles in `styles.css`.

The landscape photograph is from [Unsplash](https://images.unsplash.com/photo-1470252649378-9c29740c9fa8). Anton is distributed under the SIL Open Font License in `FONT-LICENSE.txt`.

## NEXUS PLAYER hub

The existing Abhishek Kumar hero, navigation, corridor and Arcade remain in place.
The Nexus hub adds a player profile, an interactive skill tree, project previews,
illustrated inspiration thumbnails and visitor milestones. Skill levels count
explored nodes and milestones are saved in the visitor's browser.

Edit `nexus-data.js` to add real project `live` and `github` URLs and
`contactEmail`. These fields are intentionally empty until supplied. The
existing projects are labeled as concepts.

## Production build

Run `npm run build` to validate the JavaScript and copy the static site into
`dist/`. Run `npm run preview` to serve that directory on port 4173.
Use `npm run dev` for the source site on port 5173.

## Interaction layer

`experience.js` and `experience.css` add reading progress, project filters,
interactive artwork, pointer lighting and one-time scroll entrances.
Magnification effects on the main navigation and interactive controls respect
the reduced-motion preference.
The main navigation also magnifies links by pointer distance and adds a glass
highlight that follows the pointer inside the existing navbar capsule.
That proximity effect extends to project cards, skill nodes, filters, and
other grouped controls; gameplay touch controls are intentionally unchanged.
