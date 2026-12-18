# SnapDrop search discovery

The Search Console report identifies `http://sdrop.org/` as the excluded URL under **Page with redirect**. Keep the permanent HTTP-to-HTTPS redirect. The HTTPS homepage is the canonical URL and the one to inspect or request indexing for. The reported HTTP exclusion can remain after the HTTPS page is indexed.

## Verify the deployment

- Confirm `NEXT_PUBLIC_SITE_URL=https://sdrop.org` in the production build environment. Verify the canonical origin returns a public 200 and the HTTP and www variants redirect to it.
- Run `BASE_URL=https://sdrop.org node web/scripts/verify-live.mjs` after deployment. It checks redirects, canonical pages, the sitemap, bot responses, the favicon, and the SnapDrop website and software IDs.
- In Google Search Console, use **URL Inspection** on `https://sdrop.org/`. Run **Test live URL** and compare the declared and Google-selected canonicals when the indexed report is available. Confirm that `https://sdrop.org/sitemap.xml` shows **Success**, then request indexing once for the updated HTTPS homepage.

## Improve brand recognition

- Keep the product name, website link, screenshot and recording description, and purple logo consistent across the landing page, GitHub repository, and official extension listings. Set the production store URL variables to the official listings so the website can connect them to the app.
- Keep the product description and the distinction from the similarly named file-sharing app visible in the homepage FAQ. The `llms.txt` files repeat that public information for tools that choose to read them.
- Track impressions, clicks, and average position in Search Console for `snapdrop`, `snapdrop screenshot`, and `sdrop.org`. Check the search result for the branded icon after recrawling, and check that AI answers attribute the extension to `sdrop.org`. Google controls when it refreshes results and what it displays. [Google favicon guidance](https://developers.google.com/search/docs/appearance/favicon-in-search) · [Google AI features guidance](https://developers.google.com/search/docs/appearance/ai-features)

## Verify Google Analytics

- The production site sends page-view events to `G-92NERBPSC5` after visitors opt in to analytics cookies. Advertising storage remains denied. Search Console remains the source for Google Search queries, impressions, clicks, and CTR.
- In the GA4 web stream, disable page views based on browser history events and form interaction measurement under Enhanced Measurement. SnapDrop sends the page views itself, and the report form contains private feedback.
