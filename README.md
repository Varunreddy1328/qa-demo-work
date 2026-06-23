# QA Engineer DEMO-WORK Assignment

## Overview

This repository contains UI and API automation tests built using Playwright with TypeScript.

## Covered Scenarios

### UI Automation (SauceDemo)

* Standard user login validation
* Locked-out user error validation
* Add two products to cart and verify cart badge
* Complete checkout flow and verify order success
* Sort products by price (low to high)

### API Automation (Reqres)

* GET `/api/users?page=2`
* POST `/api/users`

## Tech Stack

* Playwright
* TypeScript
* Page Object Model (POM)

## Setup

```bash
npm install
npx playwright install
```

## Run Tests

```bash
npx playwright test --project=chromium
```

## Design Decisions

* Used Page Object Model for maintainability
* Preferred stable `data-test` locators
* Focused on clean assertions and independent tests

## Future Improvements

* Add reusable fixtures
* Add HTML reporting customization
* Add CI pipeline using GitHub Actions
