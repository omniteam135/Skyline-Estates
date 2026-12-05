# Skyline Estates

A 3D, scroll-animated, dynamic real estate website (concept demo).

## Features

- **3D house model** (Three.js via React Three Fiber) that builds itself from a blueprint wireframe into a solid render as you scroll, while the camera orbits around it
- **Scroll animation**: GSAP ScrollTrigger (reveals, parallax, counters, wavy photo frames) with Lenis smooth scrolling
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
| 3D model, camera path, build order | `src/Scene.jsx` (`BLOCKS`, `TREES`, `KEYS`) |

## Notes

- All listings, names, prices and contact details are **placeholders**.
- The enquiry form is a front-end demo. To receive enquiries, connect `submit()` in `Contact` (`src/App.jsx`) to your backend or an email/form service.
- Photos are hotlinked from Unsplash (free licence); photographers are credited in the footer.
- Layout and visual direction are inspired by an architecture-studio design reference supplied by the client.
