# Reload Renewables: launch readiness (checked 23 December 2026)

Planned go-live: 27 January 2027, on reloadrenewables.com (without www), as recorded in the README. Until then the site stays **noindex, nofollow on every page** and **Disallow: /** in robots.txt. Nothing in this list has been switched on.

## Ready now

- 21 HTML pages, each with `noindex, nofollow`. robots.txt disallows all crawlers.
- `scripts/check-pages.py` and `scripts/check-sitemap.py` pass (21 pages, 18 sitemap URLs).
- Titles and descriptions: none missing, none duplicated. Every page has one H1. Canonicals, Open Graph and Twitter tags are present.
- Structured data: LocalBusiness on the home page with the office address, phone, hours and areas served; WebPage and FAQPage on the other pages. FAQ schema matches the visible questions, including the new local-page questions.
- `sitemap.xml` lists 18 URLs. The three local pages now carry lastmod 2026-12-23.
- `llms.txt` added: a plain summary for AI search tools, with key facts, services, areas and policies. It repeats only facts already on the site. It is harmless while the site is noindex.
- Wrexham, Chester and North Wales pages expanded with services, package from-prices, the process, paperwork, warranty and extra FAQs, all taken from facts already published elsewhere on the site.
- Quote path unchanged: the OpenSolar quotation form on `contact.html#quote`. No Jobber links.

## Needed from Stewart before launch

1. Real customer photos and permissioned reviews. Our Work and Projects stay as empty slots until then.
2. TrustMark licence number and profile URL (placeholders are in the footer comments).
3. Confirm whether company NICEIC and company F-gas can be shown. Both stay off until confirmed.
4. Reload's own MCS status, if it changes from "awaiting approval".
5. Confirm package prices and any stats beyond about 980 kWh/kWp.
6. Privacy wording, and a data-processing arrangement with OpenSolar, if an adviser is needed.
7. LG and Samsung AC lines, and Sonnen and Huawei on the services page: keep or remove (open since 17 November).

## Launch-day steps (only when Stewart says go)

1. Point reloadrenewables.com at GitHub Pages and add the CNAME. Do not do this before launch.
2. Swap canonicals, Open Graph URLs, sitemap, schema URLs and llms.txt links from `stewraw25.github.io/reload-renewables` to `https://reloadrenewables.com`.
3. Remove `noindex, nofollow` from pages that should be indexed. Keep 404 out of the index. Decide whether Our Work and Projects stay noindex while they are empty.
4. Change robots.txt to allow crawling, name Bingbot and the AI search crawlers (OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Google-Extended), and keep the sitemap line. The ready-made file is `robots.launch.txt`: copy everything below its COPY FROM HERE line into `robots.txt`. It names Googlebot, `ingbot, OAI-Search`ot, ChatGPT-User, GPT`ot, Perplexity`ot, Claude`ot, Claude-Search`ot, Applebot and Google-Extended, and points the sitemap at reloadrenewables.com.
5. Update `site.webmanifest` start_url and scope to `/`.
6. Add the site to Google Search Console and Bing Webmaster Tools, submit the sitemap, and set up Bing Places. Add IndexNow if wanted.
7. Add analytics only after the domain cutover, as agreed.
