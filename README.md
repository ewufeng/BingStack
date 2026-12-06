## Import Binghamton courses

Run the scraper from the repository root. By default it reads Binghamton’s
Academic Guide and writes `binghamton_courses.csv` with the course code, name,
and any description found on the supplied pages.

```sh
python3 backend/scripts/scrape_binghamton_courses.py
```

If the catalog presents a browser challenge, open the course results in your
browser, save the results pages as HTML, and pass those files to the scraper.
Pass every page you want to include. You can also pass Binghamton's public
department course-listing pages. Descriptions are captured from course
accordions that include them in the HTML.

```sh
python3 backend/scripts/scrape_binghamton_courses.py page-1.html page-2.html -o courses.csv
```

Add `--import-db` to upsert the results into PostgreSQL using `backend/.env`.
Start the local database and install the backend dependencies first. Repeat
imports match courses by code and preserve existing descriptions when the source
only supplies names.
