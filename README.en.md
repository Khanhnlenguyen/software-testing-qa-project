<div align="center">

<img src="docs/images/quay-pha.webp" alt="The brew bar: a 3D glass that pours, ices and stirs to match the order" width="100%">

# Mộc Coffee House: a software testing project

**An online drinks shop with a 3D glass brewed to order, plus four rooms where you break things and see whether the tests notice**

### [Open the live site →](https://moc-coffee-house-qa.netlify.app)

Personal project by **Nguyễn Lê Nguyên Khánh**<br>
Software Quality Assurance and Testing, Industrial University of Ho Chi Minh City

[Tiếng Việt](README.md) · [Architecture](docs/architecture.md) · [Test strategy](docs/test-strategy.md) (in Vietnamese)

</div>

---

An order can look right on screen and still be wrong on the server. A customer can be charged twice because the network dropped at the wrong moment. This project builds a small shop where those things can happen, tests it at every level, and publishes the site together with its test data. The interface and documents are in Vietnamese.

| On the site | What it does |
|---|---|
| [Shop](https://moc-coffee-house-qa.netlify.app) | 3D brew bar, three promotions, order tracking and cancellation, light and dark themes, works offline |
| [Phòng đột biến (Mutation room)](https://moc-coffee-house-qa.netlify.app/dot-bien) | Plant bugs in the shop's real source and run its real unit tests in your browser |
| [Phòng mất mạng (Bad-network room)](https://moc-coffee-house-qa.netlify.app/mat-mang) | Send 1,000 customers through a lossy network and count duplicate orders |
| [Săn lỗi (Bug Hunt)](https://moc-coffee-house-qa.netlify.app/san-loi) | A 10-level game that teaches test design, with a shared bug of the day |
| [Chất lượng (Quality)](https://moc-coffee-house-qa.netlify.app/chat-luong) | Coverage, mutation, load, Lighthouse and traceability charts drawn from real measurements |
| [DevTools Lab](https://moc-coffee-house-qa.netlify.app/lab) | Practice area for Chrome DevTools |

## A quick tour

### The brew bar

<div align="center"><img src="docs/images/sau-mon.jpg" alt="Six drinks rendered in the browser: iced milk coffee, orange cold brew, espresso, matcha latte, peach tea, mint lemon tea" width="92%"></div>

These are not photos. The browser traces light through glass, liquid and ice in hand-written WebGL, with no 3D library. Cup size, sweetness and ice change the level, the color and the number of cubes.

### Mutation room

<div align="center"><img src="docs/images/dot-bien.webp" alt="Planting more than 500 mutants and watching the tests catch them" width="92%"></div>

### Bad-network room

<div align="center"><img src="docs/images/mat-mang.jpg" alt="The same dropped packets with and without an idempotency key: one order against three" width="92%"></div>

Both customers face the same dropped packets. The one who keeps the idempotency key (left) gets one order. The other (right) is charged three times.

The same experiment with 1,000 customers at each point, run through the shop's own code. Lines are the probability formula, dots are the simulation. Right: with 25% packet loss, 264 customers get two or more orders when every retry uses a new key (orange), and none do when the key is kept (blue).

<div align="center"><img src="docs/bieu-do/trung-don.png" alt="Share of customers with duplicate orders by packet loss, and orders recorded per customer with and without a stable key" width="100%"></div>

### Light, dark and small screens

<div align="center"><img src="docs/images/sang-toi.jpg" alt="Home page, half light theme and half dark theme" width="92%"></div>

<div align="center"><img src="docs/images/dien-thoai.jpg" alt="Four pages on a phone: brew bar, menu, bad-network room, Bug Hunt in the dark theme" width="92%"></div>

## Results

| Suite | Result |
|---|---|
| Unit and API | **340/340 pass** |
| End-to-end, 6 configurations on Chromium, Firefox and WebKit | **101 cases, 379/379 runs pass** |
| Accessibility | **0 violations** of WCAG 2.2 AA found by axe-core |
| Server code coverage | **99.7%** lines, 98.9% branches, 99.4% functions |
| Mutation testing | **99.5%** of mutants detected (1091/1096) |
| C# unit tests | **278/278 pass**, same data against the original library and a corrected one |

Measured on 24 December 2026. The live site is one version behind this repository and still shows the previous fonts and colors, because the hosting plan limits deployments per month; the pictures here come from the current version. The [Vietnamese README](README.md) has the full set of charts, drawn with Matplotlib in [this notebook](docs/bieu-do/bieu-do.ipynb).

## Worth a look

- **Mutation testing in the browser.** Stryker's own instrumenter plants 506 mutants in the shop's source. The page runs 150 real unit tests in a Web Worker and must match Stryker's Node results file by file.
- **The glass obeys physics.** The water level is solved from the volume of the glass, and an ice cube must float with 91.7% of its volume under water. Both are tested.
- **Model-based testing.** fast-check generates sequences of placing, resending, cancelling and waiting, and compares the real server with a small model.
- **A lost reply never creates a second order.** The order code is derived from the request's idempotency key, so a retry always reaches the same order, even across servers.
- **One API, two environments.** The local Node.js server and the Netlify function wrap the same `Request → Response` handler. A test sends 11 requests to both and compares every reply.
- **The game is tested too.** Each level's reference test set must catch every planted bug with no spare case.
- **11 defects in a course-supplied C# library** were found by data-driven tests, then fixed in a rewrite that passes all 135 cases.

## Run it

Requires [Node.js 22](https://nodejs.org) or later. The local server has no runtime dependencies.

```bash
cd moc-coffee-house
npm start            # http://127.0.0.1:4181

npm ci && npx playwright install
npm test             # unit and API
npm run test:e2e     # Chromium, Firefox and WebKit

dotnet test ../unit-tests/MethodLibrary.Tests   # needs .NET SDK 8
```
