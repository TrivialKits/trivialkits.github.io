# Analytics: what we measure and why

PostHog, EU cloud (project 392580, dashboard "TrivialKits: how the tools are used"). Cookieless (nothing stored on the visitor's device), no session replay, off for Do Not Track and on localhost. Code: `assets/analytics.js`. The public project key (`phc_...`, safe to publish) is set as `KEY` at the top of that file. Empty key means nothing is sent.

Never sent: file names, file contents, typed or pasted text, anything from the page body. Only the page, the tool, fixed button labels, size buckets and rough status messages with numbers removed.

## Questions the data answers, and the metric for each
| Question | Metric (event) |
|---|---|
| Which tools do people want? | Page views per tool, `tool_card_click` from the landing page |
| Do people finish? | Funnel: tool page view, `files_added`, `task_done` (per tool) |
| Where do they drop off? | Files added but no `task_done`; `status_shown` kind `bad` or `warn`, `problem_shown` (QR, Time Zone, Text Comparison) |
| What breaks or confuses? | `status_shown` with kind `bad`/`warn`, grouped by `message` |
| Which options matter? | `option_selected` (compression level, method, format, mode, size, view). Options nobody touches can be simplified. |
| How big are the jobs? | `task_done` `files` and `size` buckets: tune limits and speed for the real range |
| Do compressions actually help? | `task_done` `saved_pct` |
| Mobile or desktop? | Device, screen size, browser: PostHog adds these on every event |
| Where from? | Country, referrer, UTM (use `?utm_source=...` on shared links) |
| Do people redo or abandon? | `start_over` |
| Is the dark theme used? | `theme_toggle` |
| Do the fun bits land? | `fun_click` (`party`, `yeay`) |

Events: `problem_shown` (fixed key such as `qr_too_long`, `file_unreadable`, once per page load), `zone_action` (`city_added`, `city_removed`, `city_moved`), `task_done`, `files_added`, `option_selected`, `status_shown`, `start_over`, `tool_card_click`, `theme_toggle`, `fun_click`, plus automatic page views and leaves.

Limit: cookieless means every full page load counts as a new visitor. Returning visitors are not measured. That is the price of no consent banner.

## Dashboard to build in PostHog
1. Funnel per tool: `$pageview` (tool path), `files_added`, `task_done`.
2. Visitors per day, and the same filtered by `utm_source`.
3. Tool popularity: `$pageview` broken down by path.
4. Errors table: `status_shown` where kind is `bad` or `warn`, broken down by `message`.
5. Option usage: `option_selected` broken down by `option`.
6. Countries (world map), devices, browsers, screen sizes.
7. Job size: `task_done` broken down by `size` and by `files`.
