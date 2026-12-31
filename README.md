# UTM Roundtrip

Audit campaign destinations and fill missing UTM tags while preserving existing query strings and fragments.

**[Download the offline app](https://github.com/rhfardin/utm-roundtrip/releases/latest/download/utm-roundtrip.html)** · [Sample CSV](example.csv) · [Other email tools](https://github.com/rhfardin/open-source-projects)

Open the downloaded HTML file in a modern desktop browser and select **Load example**. You can also clone the repository and open `index.html` alongside its scripts. No account, server or package installation required.

## Try the example

```csv
placement,url
hero,https://example.org/shop?a=1#new
footer,https://example.org/unsubscribe?token=demo
logo,https://example.org/?utm_source=newsletter&utm_medium=email&utm_campaign=spring
```

The first result is **add_tags**. Only use public marketing destinations. Exclude signed, transactional and preference links. No links are fetched.

## Read the report

Supply a label and absolute HTTPS URL for each placement. The tool appends only missing source, medium and campaign parameters. Duplicate keys, mixed-case names, conflicting values and several sensitive paths or query names block suggestions. This heuristic cannot identify every signed or sensitive URL.

The original CSV is unchanged. Review suggested_url values before updating your template. For a campaign with spaces use `node cli.cjs links.csv "campaign=summer sale"`.

## Automate a run

Use Node.js 22 or later. The command reads a UTF-8 CSV file or `-` for standard input. Results go to standard output. Invalid input exits with code 2. Review decisions are data and exit successfully.

```sh
node cli.cjs example.csv > report.csv
node cli.cjs --demo --json
node --test
```

Options and defaults

- `source=newsletter` for source
- `medium=email` for medium
- `campaign=spring` for campaign

Use comma-separated UTF-8 text with unique headers. Surround cells containing commas or line breaks with double quotes and double any quotes within them. Outer whitespace is trimmed. Browser imports are limited to 12 MB and preview 100 results. CSV downloads prefix formula-like text with an apostrophe. Use JSON for unescaped values.

Data stays in memory in the browser. Keep exports private. Work on copies and review decisions before changing a live campaign. This initial release has been tested with synthetic examples.

## Development

Edit `engine.js` for the shared calculation and `app.js` for the browser controls. Run `node build.cjs` to generate the standalone HTML. See [contribution guidelines](CONTRIBUTING.md). MIT licensed.
