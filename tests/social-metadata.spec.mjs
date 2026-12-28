import { expect, test } from "@playwright/test";

const CANONICAL_SITE_URL = "https://manojmanivannan.github.io/";
const CANONICAL_OG_IMAGE_URL = "https://manojmanivannan.github.io/images/og-card.png";
const EXPECTED_TITLE = "Manoj Manivannan — Research & Innovation Lead Engineer, GenAI";
const EXPECTED_OG_DESCRIPTION =
   "Agentic systems for telecom networks, and the machine learning that watches them.";

test.describe("Open Graph and social card metadata", () => {
   test("exposes complete Open Graph and Twitter card metadata pointing to the canonical static social card", async ({
      page,
   }) => {
      await page.goto("/");

      await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
         "href",
         CANONICAL_SITE_URL
      );

      await expect(page.locator('head meta[property="og:type"]')).toHaveAttribute(
         "content",
         "website"
      );
      await expect(page.locator('head meta[property="og:site_name"]')).toHaveAttribute(
         "content",
         "Manoj Manivannan"
      );
      await expect(page.locator('head meta[property="og:url"]')).toHaveAttribute(
         "content",
         CANONICAL_SITE_URL
      );
      await expect(page.locator('head meta[property="og:title"]')).toHaveAttribute(
         "content",
         EXPECTED_TITLE
      );
      await expect(page.locator('head meta[property="og:description"]')).toHaveAttribute(
         "content",
         EXPECTED_OG_DESCRIPTION
      );
      await expect(page.locator('head meta[property="og:image"]')).toHaveAttribute(
         "content",
         CANONICAL_OG_IMAGE_URL
      );
      await expect(page.locator('head meta[property="og:image:type"]')).toHaveAttribute(
         "content",
         "image/png"
      );
      await expect(page.locator('head meta[property="og:image:width"]')).toHaveAttribute(
         "content",
         "1200"
      );
      await expect(page.locator('head meta[property="og:image:height"]')).toHaveAttribute(
         "content",
         "630"
      );

      const ogImageAlt = await page
         .locator('head meta[property="og:image:alt"]')
         .getAttribute("content");
      expect(ogImageAlt).toBeTruthy();
      expect(ogImageAlt).toContain("Manoj Manivannan");
      expect(ogImageAlt).toContain("Research & Innovation Lead Engineer");

      await expect(page.locator('head meta[name="twitter:card"]')).toHaveAttribute(
         "content",
         "summary_large_image"
      );
      await expect(page.locator('head meta[name="twitter:title"]')).toHaveAttribute(
         "content",
         EXPECTED_TITLE
      );
      await expect(page.locator('head meta[name="twitter:description"]')).toHaveAttribute(
         "content",
         EXPECTED_OG_DESCRIPTION
      );
      await expect(page.locator('head meta[name="twitter:image"]')).toHaveAttribute(
         "content",
         CANONICAL_OG_IMAGE_URL
      );

      const twitterImageAlt = await page
         .locator('head meta[name="twitter:image:alt"]')
         .getAttribute("content");
      expect(twitterImageAlt).toBe(ogImageAlt);
   });

   test("serves the static 1200x630 editorial social card PNG with light mineral-paper palette and scarce oxide-red signal", async ({
      page,
   }) => {
      await page.goto("/");

      const ogImageUrl = await page
         .locator('head meta[property="og:image"]')
         .getAttribute("content");
      const expectedWidth = Number(
         await page.locator('head meta[property="og:image:width"]').getAttribute("content")
      );
      const expectedHeight = Number(
         await page.locator('head meta[property="og:image:height"]').getAttribute("content")
      );

      expect(ogImageUrl).toBeTruthy();
      const assetPath = new URL(ogImageUrl).pathname;

      const response = await page.request.get(assetPath);
      expect(response.status(), `expected ${assetPath} to return HTTP 200`).toBe(200);
      expect(response.headers()["content-type"]).toMatch(/^image\/png\b/i);
      const bytes = await response.body();
      expect(bytes.byteLength).toBeGreaterThan(10_000);

      // Decode the PNG in the real browser and inspect its rendered dimensions and palette
      const imageMetrics = await page.evaluate(async (path) => {
         const img = new Image();
         img.src = path;
         await img.decode();

         const canvas = document.createElement("canvas");
         canvas.width = img.naturalWidth;
         canvas.height = img.naturalHeight;
         const ctx = canvas.getContext("2d");
         ctx.drawImage(img, 0, 0);

         const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
         const totalPixels = canvas.width * canvas.height;
         const cornerRgb = [data[0], data[1], data[2]];

         let paperPixels = 0;
         let inkPixels = 0;
         let signalPixels = 0;

         for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Light mineral paper #ECEEEB (236, 238, 235) within small antialiasing tolerance
            if (Math.abs(r - 236) <= 6 && Math.abs(g - 238) <= 6 && Math.abs(b - 235) <= 6) {
               paperPixels += 1;
            }
            // Primary editorial ink #14171C (20, 23, 28)
            if (r <= 55 && g <= 60 && b <= 68) {
               inkPixels += 1;
            }
            // Scarce oxide-red signal #B0311B (176, 49, 27)
            if (r >= 140 && g <= 85 && b <= 65 && r - g >= 75) {
               signalPixels += 1;
            }
         }

         return {
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            cornerRgb,
            paperRatio: paperPixels / totalPixels,
            inkPixels,
            signalPixels,
            signalRatio: signalPixels / totalPixels,
         };
      }, assetPath);

      expect(imageMetrics.naturalWidth).toBe(expectedWidth);
      expect(imageMetrics.naturalHeight).toBe(expectedHeight);
      expect(imageMetrics.naturalWidth).toBe(1200);
      expect(imageMetrics.naturalHeight).toBe(630);
      expect(imageMetrics.cornerRgb).toEqual([236, 238, 235]);
      expect(imageMetrics.paperRatio).toBeGreaterThan(0.65);
      expect(imageMetrics.inkPixels).toBeGreaterThan(5_000);
      expect(imageMetrics.signalPixels).toBeGreaterThan(150);
      expect(imageMetrics.signalRatio).toBeLessThan(0.02);
   });
});

test.describe("Person JSON-LD structured data", () => {
   test("embeds valid Schema.org Person JSON-LD aligned with reconciled profile metadata and privacy boundaries", async ({
      page,
   }) => {
      await page.goto("/");

      const scripts = page.locator('script[type="application/ld+json"]');
      await expect(scripts).toHaveCount(1);

      const rawJson = await scripts.first().textContent();
      expect(rawJson).toBeTruthy();

      let data;
      expect(() => {
         data = JSON.parse(rawJson);
      }).not.toThrow();

      expect(data["@context"]).toBe("https://schema.org");
      expect(data["@type"]).toBe("Person");
      expect(data.name).toBe("Manoj Manivannan");
      expect(data.url).toBe(CANONICAL_SITE_URL);
      expect(data.image).toBe(CANONICAL_OG_IMAGE_URL);
      expect(data.jobTitle).toBe("Research & Innovation Lead Engineer");
      expect(data.description).toBeTruthy();
      expect(data.worksFor).toEqual({
         "@type": "Organization",
         name: "Infovista",
      });
      expect(data.homeLocation).toEqual({
         "@type": "Place",
         name: "United Kingdom",
         address: {
            "@type": "PostalAddress",
            addressCountry: "GB",
         },
      });
      expect(data.alumniOf).toEqual(
         expect.arrayContaining([
            { "@type": "CollegeOrUniversity", name: "Politecnico di Milano" },
            { "@type": "CollegeOrUniversity", name: "Anna University" },
         ])
      );
      expect(Array.isArray(data.knowsAbout)).toBe(true);
      expect(data.knowsAbout.length).toBeGreaterThanOrEqual(4);
      expect(data.sameAs).toEqual([
         "https://github.com/manojmanivannan",
         "https://www.linkedin.com/in/manojmanivannan/",
      ]);

      // Privacy contract: never expose personal telephone number in structured data
      expect(data.telephone).toBeUndefined();
      expect(rawJson).not.toMatch(/7341\s*230742|\+44\s*7341/);

      // Consistency with rendered page content
      const leadRoleTitle = await page
         .locator("#work-infovista-lead .role__title")
         .textContent();
      expect(data.jobTitle).toBe(leadRoleTitle?.trim());
   });
});

test.describe("Static crawler readiness (JavaScript disabled)", () => {
   test.use({ javaScriptEnabled: false });

   test("delivers Open Graph tags, Twitter tags, and Person JSON-LD in raw static HTML", async ({
      page,
   }) => {
      await page.goto("/");

      await expect(page.locator('head meta[property="og:image"]')).toHaveAttribute(
         "content",
         CANONICAL_OG_IMAGE_URL
      );
      await expect(page.locator('head meta[name="twitter:card"]')).toHaveAttribute(
         "content",
         "summary_large_image"
      );

      const scripts = page.locator('script[type="application/ld+json"]');
      await expect(scripts).toHaveCount(1);
      const rawJson = await scripts.first().textContent();
      const parsed = JSON.parse(rawJson || "");
      expect(parsed["@type"]).toBe("Person");
      expect(parsed.name).toBe("Manoj Manivannan");
   });
});
