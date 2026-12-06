# Skyline Estates

A 3D, scroll-animated, dynamic real estate website (concept demo).

## Features

- **Cinematic layered photo bands** (sketch → model → build → result) with morphing wavy edges, a warm golden-hour grade and film grain
- **Depth and 3D feel**: multi-layer parallax, blurred olive-branch foreground that reacts to the mouse, floating golden dust, tilting property cards
- **Scroll animation**: GSAP ScrollTrigger (masked title reveals, parallax, counters) with Lenis smooth scrolling
- **Dynamic listings**: filter by type, sort by price, save favourites (kept in `localStorage`), and open a details modal
- **Working enquiry form** with validation (demo: it does not send anywhere yet, see below)
- Responsive layout, keyboard-accessible controls, and `prefers-reduced-motion` support

## Run locally

```bash
npm install
npm run dev      # development server
npm run build    # production build in dist/
npm run preview  # preview the production build
```

## Customise

| What | Where |
| --- | --- |
| Company name, copy, sections | `src/App.jsx` |
| Listings (name, price, photo) | `src/data.js` |
| Colours and fonts | CSS variables at the top of `src/styles.css` |
| Photos and photographer credits | `src/data.js` |

## Notes

- All listings, names, prices and contact details are **placeholders**.
- The enquiry form is a front-end demo. To receive enquiries, connect `submit()` in `Contact` (`src/App.jsx`) to your backend or an email/form service.
- Photos are hotlinked from Unsplash (free licence); photographers are credited in the footer.
- Layout and visual direction are inspired by an architecture-studio design reference supplied by the client.
