# Home-tests.com

Static website. `node build.js` writes the finished site to `dist/`. No packages to install.

## Add an affiliate link
Open `data/affiliate-links.csv` in Excel or any editor and fill in the row for the test:

| Column | What to put |
| --- | --- |
| url | Your full affiliate link, starting with https:// |
| seller | The seller's name, shown under the button |
| price | Optional number, such as 29.99. Leave empty if it changes often |
| photo | Optional. File name of a product photo you put in `static/img/` |

Save and rebuild. The Buy now buttons for that test then open the seller in a new tab.
A test without a link sends Buy now to a "Seller coming soon" page.

## Change text
- Tests: `data/tests-health.js` and `data/tests-home.js`
- Departments: `data/categories.js`
- Guides and other pages: `data/guides.js`, `data/pages.js`
- Contact email: `data/site.js`

## Pictures
The pictures are illustrations made by `tools/render.js`. Replace them with the seller's photos through the `photo` column,
once the affiliate program gives you permission to use them.

## Put it live
Import the GitHub repository in Vercel. `vercel.json` holds the settings. Then add home-tests.com under Domains.
