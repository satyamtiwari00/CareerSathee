# Free search visibility checks

The generated [XML sitemap](https://careersathee.vercel.app/sitemap.xml) lists only the intended public HTML pages. To publish a new indexable page, add its source to the public build file list, write a useful and unique title and description, add a canonical HTTPS URL matching its production path, and link to it from an existing public page. Do not add sign-in, private workspace, staging, or generated search variations. No ads, backlink purchase, or paid SEO tools are required.

Run `npm ci`, `node build-public.js`, and `npm run test:seo` before publishing. After deployment, open the sitemap and check that the new URL serves the intended public page. Keep the homepage verification tag unchanged.

In the verified Google Search Console property for `https://careersathee.vercel.app/`, see **Indexing → Sitemaps** for the latest read of `sitemap.xml`. If the same sitemap is already submitted, you do not need to add it again for every new page. For an important new page, use **URL Inspection → Test live URL**; request indexing if necessary. Check the **Pages** report for specific exclusions, and the **Performance** report for impressions and clicks when they become available. A working sitemap and a successful live test do not prove Google has indexed a page.
