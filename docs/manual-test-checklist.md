# Manual test checklist

For checking the app by hand in a browser — e.g. after setup on a new machine, or before a demo.
The same behaviour is covered automatically by the unit, feature and end-to-end tests
(see [design/08-testing-strategy.md](design/08-testing-strategy.md)).

**Start:** `npm run dev` (from the repository root), then open <http://localhost:5173>.
Prices are the brief's; amounts in the database and API are dollars, calculated in whole cents.

| # | Do | Expect |
|---|----|--------|
| 1 | Load the page | Three widgets — Blue $7.95, Green $24.95, Red $32.95 — and "Delivery: $4.95 on orders under $50, $2.95 under $90, free from $90." The red widget shows "Second one half price" |
| 2 | Click the basket icon (top right) | The basket slides in: "Your basket is empty." plus the delivery rules. Nothing is charged |
| 3 | Close it with `Esc`, then add Blue and Green | The basket opens by itself on each add. Total **$37.85** (delivery $4.95) |
| 4 | Clear basket, add Red twice | Total **$54.37**; a line "Red Widget: buy one, get the second half price −$16.48"; delivery $4.95 |
| 5 | Clear basket, add Red and Green | Total **$60.85**; delivery $2.95 |
| 6 | Clear basket, add Blue ×2 and Red ×3 | Total **$98.27**; discount −$16.48; delivery **Free** |
| 7 | Add a 4th Red (Blue ×2, Red ×4) | Discount **−$32.95** (two pairs, rounded once — decision D8); total **$114.75** |
| 8 | Press − until a line reaches 0 | The line disappears; at zero items the basket says it is empty |
| 9 | Add a few widgets, then reload the page | The basket icon shows the same count; opening it shows the same total (saved in the browser for 7 days) |
| 10 | Stop the backend (`Ctrl+C` in its terminal), then press + in the basket | A message under the basket says the shop can't be reached; your items stay. Start the backend again and press + → prices come back |
| 11 | Narrow the window to phone width | The product cards stack; the basket opens full-screen |
| 12 | Use only the keyboard (`Tab`, `Enter`, `Esc`) | Every button is reachable with a visible focus ring; `Esc` closes the basket and focus returns to the button that opened it |
| 13 | In `backend/`, run `php artisan tinker --execute="App\Models\Offer::query()->update(['is_active' => false]);"`, then change the basket | The half-price line disappears — no restart, no code change. Turn it back on with `true` |
| 14 | Git Bash / macOS / Linux: `curl -s -X POST localhost:8000/api/basket/quote -H "Content-Type: application/json" -d '{"codes":["X99"]}'` (PowerShell: use `curl.exe` and escape the quotes) | HTTP 422 with `"message": "Unknown product code: X99."` |
| 15 | Open `backend/storage/logs/laravel.log` | One JSON line per quote (`basket.quoted`) with the codes, each amount and a `request_id` that matches the response's `X-Request-Id` header |
