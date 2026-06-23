# Contributing

Thank you for improving this template. Contributions that help developers fork and integrate with Igniral faster are especially welcome.

## What to contribute

- Documentation improvements in `docs/` or tutorial comments in integration files
- Bug fixes in auth, proxy, or API client behavior
- Security hardening with clear documentation of tradeoffs
- CI and tooling that keeps the template healthy

## What to avoid

- Large UI redesigns unrelated to Igniral integration
- Adding heavy dependencies without strong justification
- Committing `.env`, credentials, tenant-specific URLs, or OpenAPI exports from the Igniral dashboard

## Development setup

```bash
cp .env.example .env
npm install
npm run dev
```

Ensure `npm run build` passes before opening a pull request.

## Pull request guidelines

1. Keep changes focused — one concern per PR when possible
2. Match existing code style and [commenting standards](docs/COMMENTING.md)
3. Update relevant docs if behavior or env vars change
4. Do not include breaking changes to the proxy path convention without discussion

## Commenting

Follow [docs/COMMENTING.md](docs/COMMENTING.md): JSDoc on exported integration functions, tutorial blocks in `api/` and `services/`, minimal comments in UI.

## Security

If you find a vulnerability, do not open a public issue. See [docs/SECURITY.md](docs/SECURITY.md) for reporting guidance.
