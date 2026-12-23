<div align="center">

<img src="docs/images/home.jpg" alt="Mộc Coffee House home page" width="100%">

# Mộc Coffee House: a software testing project

**A drink-ordering site, a bug-hunting game and a quality dashboard, tested from the pricing formula to a dropped connection**

### [Open the live site →](https://moc-coffee-house-qa.netlify.app)

Personal project by **Nguyễn Lê Nguyên Khánh**<br>
Software Quality Assurance and Testing, Industrial University of Ho Chi Minh City

[Tiếng Việt](README.md) · [Architecture](docs/architecture.md) · [Test strategy](docs/test-strategy.md) (in Vietnamese)

</div>

---

An order can look right on screen and still be wrong on the server. A customer can be charged twice because the network dropped at the wrong moment. This project builds a small shop where those things can happen, tests it at every level, and publishes the site together with its test data. The interface and documents are in Vietnamese.

| On the site | What it does |
|---|---|
| [Shop](https://moc-coffee-house-qa.netlify.app) | Ordering, three promotions, order tracking and cancellation, installable, works offline |
| [Săn lỗi (Bug Hunt)](https://moc-coffee-house-qa.netlify.app/san-loi) | A 10-level game that teaches test design, with 33 bugs to collect |
| [Chất lượng (Quality)](https://moc-coffee-house-qa.netlify.app/chat-luong) | Coverage, mutation, load and traceability charts drawn from real measurements |
| [DevTools Lab](https://moc-coffee-house-qa.netlify.app/lab) | Practice area for Chrome DevTools |

<div align="center"><img src="docs/images/san-loi.gif" alt="Playing one level of the bug-hunting game" width="88%"></div>

## Results

| Suite | Result |
|---|---|
| Unit and API | **263/263 pass** |
| End-to-end, 6 configurations on Chromium, Firefox and WebKit | **66 cases, 242/242 runs pass** |
| Accessibility | **0 violations** of WCAG 2.2 AA found by axe-core |
| Server code coverage | **99.7%** lines, 98.8% branches, 99.3% functions |
| Mutation testing | **99.4%** of mutants detected (778/783) |
| C# unit tests | **278/278 pass**, same data against the original library and a corrected one |

Measured on 24 December 2026.

## Worth a look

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
