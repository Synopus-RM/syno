# Micro-Interactions (Emil Kowalski Defaults)

Distilled from the UI engineering craft of `emilkowalski/skills`, `sonner`, and `vaul` (MIT). Heavy scroll choreography, WebGL, Rive, and Spline live in `motion-web`.

## Principles

- **Animate only compositor-friendly properties:** `transform`, `opacity`, and occasionally `clip-path`. Never animate `width`, `height`, `top`, `left`, `margin`, or `padding` on UI chrome.
- **Keep UI interactions fast:**
  - Press / hover / tooltip / toggle: `120–180 ms`
  - Popover / dropdown / toast / small modal: `180–260 ms`
  - Drawer / sheet / page transition: `250–380 ms`
- **Choose natural easing:**
  - Entering / popping onto screen: strong ease-out (e.g., `cubic-bezier(0.22, 1, 0.36, 1)`) so it feels snappy.
  - Exiting: slightly faster ease-in or subtle opacity+translate fade.
  - On-screen morphing / spring sheets (`vaul` drawers, `sonner` stacked toasts): tuned damped spring (`stiffness: 350–450, damping: 32–40`) — avoid rubbery bounce on business tools.
- **Origin-aware transitions:** dropdowns and popovers scale subtly (`0.96 -> 1`) from their trigger (`transform-origin`), never from `scale(0)`.
- **Respect interruption & frequency:** actions users trigger dozens of times per minute (keyboard shortcuts, hover highlights, tab switches) should feel instant or minimal, never sluggish.
- **Always respect `prefers-reduced-motion: reduce`:** replace spatial slides/scales with instant state changes or short opacity fades.
