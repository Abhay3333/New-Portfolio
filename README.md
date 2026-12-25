# Veteran Cowboy — Frontier Portfolio

First-person Western developer portfolio built with React, Vite, Tailwind CSS, Three.js, React Three Fiber and Drei.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Renderer and cinematic effects

The R3F/Drei renderer is imported directly. If actual initialization or rendering fails, the scene automatically retries using the native Three.js renderer. A passive canvas fallback does not mark an otherwise healthy renderer as failed. A subtle dark-only vignette and ACES tone mapping are implemented using Three.js's built-in post-processing addons. This avoids optional module aliases and preserves compatibility with the installed Three.js 0.188.0.

Step 2 adds procedural, aligned PBR height, roughness and normal maps, sunset image-based lighting, interactive 3D wanted posters and cinematic grading. Drei tries its sunset HDRI preset; if unavailable, a local procedural sunset environment provides reflections without network access. The DPR is capped at 2 and adapts to hardware performance.

To use the optional React postprocessing adapter instead, install a compatible pinned version set (postprocessing 6.39.6 excludes Three.js 0.188.0):

```sh
npm install --save-exact three@0.187.0 @react-three/postprocessing@3.2.2 postprocessing@6.39.6
```

Then switch the PortfolioEffects import in `src/components/SceneCanvas.fiber.jsx` from `./PortfolioEffects.native.jsx` to `./PortfolioEffects.fiber.jsx` and restart Vite. This optional adapter is not necessary for the current effects. Do not use --force or --legacy-peer-deps to bypass the incompatible peer range.

## Frontier upgrade

The frontier uses high-resolution noise-displaced terrain, sculpted sedimentary mesas, ribbed cacti, instanced rocks/foliage and oak boards, directional shadows, and physical sunset lighting. The revolver viewmodel uses sculpted procedural geometry and pooled smoke, light and game-style casing effects. In Overview, click the bottle, ammunition box or sheriff badge for glass, brass, or spark effects. The bottle respawns after five seconds, the box resets after six, and the badge naturally slows. Resume mode remains dedicated to the scroll.

The clarity-focused lighting preset keeps the sun off-screen, and fog starts beyond the clearing at 45 world units. Full-screen depth blur and bloom are disabled to prevent the sky from washing out the posters, gun and foreground. Local muzzle glow and smoke still animate on firing. The vignette only darkens edges, and ACES grading preserves highlights. Multisampling adapts to render resolution and DPR is kept in the 1-2 range. Casing ejection is a deliberate arcade visual effect, not a simulation of actual single-action revolver operation.

## Portfolio navigation

On the first visit, a CSS-textured swinging saloon-door overlay displays the six-chamber loading gauge. Drei's `useProgress` tracks the actual asset manager, including procedural scene preparation, asynchronous shader warm-up, and a successful rendered frame. The minimum showcase is 2.5 seconds; a five-second safety escape permits entry while unfinished assets continue loading. Each cartridge insertion has a timed metallic impact cue. Audio starts automatically where the browser permits it; on a restricted browser, tapping anywhere on the loading overlay or pressing Enter/Space while it is focused unlocks sound for subsequent drops. On the entry gesture, Web Audio is also unlocked, the camera moves forward and the revolver rises. The entry click plays the hammer/hinge cue and fades in synthesized wind; the existing sound toggle also controls the wind.

- **Overview:** hero and professional bio, LinkedIn and GitHub profile.
- **Bounties:** interactive 3D LogLogic and Poolguru wanted posters. Hover to highlight, click to move the camera and open a project dossier, or choose a project from the drawer.
- **Arsenal:** resume skills, roles, education, certifications and awards.
- **Resume:** shoot the wax-sealed parchment, with Deadeye Assist after two misses. The original PDF is downloaded and the win notification clears automatically after two seconds.
- **Telegraph:** contact form, copy-email control and email-app fallback.

The original resume in `src/doc/` powers the real data in `src/data/portfolio.js`. The download in `public/resume.pdf` is a byte-for-byte copy. The resume provides project live URLs and the author's GitHub profile, not individual repository URLs.

## Telegraph email setup

Telegraph submits directly to the portfolio email through FormSubmit by default. Visitors do not need to open an email client or create an account.

1. Run the portfolio and submit a test message from the Telegraph drawer.
2. Check the recipient inbox (including Spam) for the FormSubmit activation email and confirm the form.
3. Submit another test to verify inbox delivery. Activation is required once; the site does not claim delivery when a submission is rejected or times out.

No API key is necessary for the default service. To use the anonymous FormSubmit token after activation, copy `.env.example` to `.env.local` and set `VITE_FORMSUBMIT_ID`. Alternatively, configure **one** of:

- `VITE_FORMSPREE_ENDPOINT=https://formspree.io/f/YOUR_FORM_ID` (configure its recipient as the portfolio email).
- `VITE_WEB3FORMS_ACCESS_KEY=YOUR_PUBLIC_ACCESS_KEY` (obtain the public Web3Forms access key for that inbox).

Formspree takes priority over Web3Forms, then FormSubmit. Never put private server API secrets in Vite client environment variables. Restart the dev server after editing. Contact submissions are processed by the chosen external email delivery provider.

The webmail chooser opens Gmail or Outlook with the typed draft prefilled, or opens Rediffmail so visitors can paste the copied draft. Webmail users review and send their own message. Failed requests preserve the form contents and expose these alternatives.

## Verification

```sh
npm test
npm run lint
npm run build
```

Tests cover projectile physics and hit detection, automatic reload, assist unlock, success notification dismissal, navigation cancellation, portrait and landscape poster picking, exact resume PDF bytes, and shootable prop physics/respawns and bounded visual effects.

The assets are procedural and the scene has a performance-conscious architecture. Actual FPS and photorealism must be assessed in a live GPU-enabled browser; 60 FPS is a target, not a guaranteed outcome.

