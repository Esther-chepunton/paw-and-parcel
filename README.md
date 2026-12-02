# Paw & Parcel

A storefront for a fictional neighbourhood pet shop in Westlands, Nairobi. Built with plain HTML, CSS and JavaScript, with no framework and no build step, to show front-end craft: layout, motion and accessibility.

**Live site:** https://paw-and-parcel.vercel.app

## Pages

| Page | Highlights |
| --- | --- |
| Home | Word-by-word headline reveal, cursor parallax on the hero image, staggered scroll reveals |
| Shop | Filter by aisle and pet, search, sort. Filters sync to the URL. Cards rearrange with FLIP animation |
| Product | Rendered from `?id=`. Quantity stepper, expandable details, review bars that fill on scroll, related items |
| Cart | Free-delivery progress bar, promo code (`PAW10`), recommendations |
| Checkout | Delivery or pickup, M-Pesa / card / pay on pickup, inline validation with a linked error summary, simulated M-Pesa prompt |
| About | Animated counters, staff-pet testers, a timeline whose line draws on scroll |
| Visit | Live open/closed badge in Nairobi time, validated contact form, illustrated map |
| FAQ | Search and topic filters over native `<details>` disclosures |
| 404 | Animated paw-print trail |

## Motion with a purpose

Every animation answers a question for the shopper:

- **Fly-to-cart + drawer:** where did my item go? The image arcs into the cart icon, then a drawer confirms what was added without leaving the page.
- **FLIP filtering:** what did that filter change? Cards that stay slide to their new spot, removed ones fade out where they were, and new ones fade in.
- **M-Pesa prompt:** what am I waiting for? Sending, then check your phone (with a buzz and a ticking expiry), then payment received, the same stages as a real STK push.
- **Scroll reveals** run once and never replay.

Everything respects `prefers-reduced-motion`.

## Accessibility

- Skip link and visible focus rings
- Focus trapped in dialogs, and returned to the trigger on close
- Validation on blur, with errors tied to their fields via `aria-describedby`, plus a focusable error summary
- Live regions for cart count, results and payment status
- Touch targets of 44px or more, with hover-only controls hidden on touch devices

## Run locally

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Structure

```
index.html … 404.html   pages
css/styles.css          design tokens (forest / clay / cream, Fraunces + Manrope) and all styles
js/products.js          catalogue data
js/app.js               cart, drawer, shop, product page, forms, checkout
js/motion.js            scroll reveals, headline splitting, counters
image/                  product and hero images
```

_Demo store: no payments are processed. Brand names on the product packaging belong to their owners._
